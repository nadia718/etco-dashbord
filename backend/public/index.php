<?php
/*
|--------------------------------------------------------------------------
| index.php: the front door of the API (reception)
|--------------------------------------------------------------------------
| Every request from the React/Next.js app arrives here first. This file looks
| at the path and the method, and then runs the matching block below.
|
| API LIST (which API is used by which component):
|
|  1. GET    /api/health                   -> No component. Only a quick check
|  2. POST   /api/auth/login               -> frontend/app/login/page.js
|  3. GET    /api/auth/me                  -> AuthGuard.jsx
|  4. POST   /api/auth/logout              -> Sidebar.jsx (Logout button)
|  5. GET    /api/dashboard/summary        -> DashboardStats.jsx (the cards on top)
|  6. GET    /api/dashboard/recent-orders  -> RecentOrders.jsx
|  7. GET    /api/dashboard/top-products   -> TopProducts.jsx
|  8. GET    /api/dashboard/sales-overview -> SalesChart.jsx
|  9. GET    /api/products                 -> Products page (search, page, sort, filters)
| 10. GET    /api/categories               -> Categories page list and the Products form dropdown
| 11. POST   /api/products                 -> Products page "Add" form
| 12. PUT    /api/products/{id}            -> Products page "Edit" form
| 13. DELETE /api/products/{id}            -> Products page Delete button (admin only)
| 14. POST   /api/categories               -> Categories page "Add" form
| 15. PUT    /api/categories/{id}          -> Categories page "Edit" form
| 16. DELETE /api/categories/{id}          -> Categories page Delete button (admin only)
| 17. GET    /api/orders                   -> Orders page table (filters, search, pages)
| 18. GET    /api/orders/{id}              -> Orders page detail drawer (with items)
| 19. PATCH  /api/orders/{id}/status       -> Status buttons in the Orders detail drawer
| 20. GET    /api/users                    -> Users page table (admin only)
| 21. POST   /api/users                    -> Users page "Add" form (admin only)
| 22. PATCH  /api/users/{id}               -> Users page "Edit" form (admin only)
| 23. GET    /api/reports/sales            -> Reports page (sales by date range)
| 24. PATCH  /api/profile                  -> Profile page: change your own name
| 25. POST   /api/profile/password         -> Profile page: change your own password
| 26. GET    /api/orders/pending-count     -> Sidebar.jsx (the badge next to "Orders")
|
| NEW (added to match the PDF):
| 27. GET    /api/products/{id}            -> Products page: one product's detail
| 28. POST   /api/orders                   -> Orders page "New order" form (uses a transaction)
| 29. GET    /api/dashboard/recent-activity-> RecentActivity.jsx (latest 5 actions)
| 30. GET    /api/activity                 -> Activity page: full history (admin only)
| 31. GET    /api/settings                 -> Settings page (read the preferences)
| 32. PATCH  /api/settings                 -> Settings page (save the preferences, admin only)
| 33. GET    /api/reports/export           -> Reports page "Export CSV" button
| 34. GET    /api/search                   -> GlobalSearch.jsx (top bar search box)
| 35. GET    /api/notifications            -> NotificationBell.jsx (top bar bell)
*/

// If true, every POST/PUT/PATCH/DELETE must send the header  X-Requested-With: XMLHttpRequest
// (CSRF protection). Add that header in frontend/lib/api.js BEFORE turning this on.
require_once __DIR__ . '/../config/env.php';
define('CSRF_HEADER_REQUIRED', true);

// Settings for the cookie that remembers who is logged in.
// httponly: JavaScript in the browser cannot read this cookie (protection)
// secure: on HTTPS the cookie is only sent over HTTPS
$isHttps = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax', 'secure' => $isHttps]);
session_start();

// CORS: allow the Next.js app (port 3000) to talk to this API (port 8000)
// For production, set the FRONTEND_ORIGIN environment variable to your real website address
$allowedOrigin = getenv('FRONTEND_ORIGIN') ?: 'http://localhost:3000';
header('Access-Control-Allow-Origin: ' . $allowedOrigin);
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Headers: Content-Type, X-Requested-With');
header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');

// Before the real request, the browser sends an OPTIONS request asking "am I allowed?"
// We already allowed it with the headers above, so we just answer "OK" and stop
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// Bring in the code from other files
require __DIR__ . '/../config/database.php';   // getConnection(): connects to the database
require __DIR__ . '/../helpers/response.php';  // jsonResponse(): the standard shape of every answer

// $path = the address asked for (like /api/auth/login), $method = GET, POST, etc.
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$method = $_SERVER['REQUEST_METHOD'];

// CSRF guard: a request from another website cannot add a custom header without
// the browser first asking our permission (CORS), so this blocks forged requests
if (CSRF_HEADER_REQUIRED && in_array($method, ['POST', 'PUT', 'PATCH', 'DELETE'], true)) {
    if (($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'XMLHttpRequest') {
        jsonResponse(false, null, 'Invalid request', 403);
    }
}


// Security guard: if the user is not logged in, answer 401 and stop (nothing below runs)
// 401 = "you are not logged in"
// It also checks the database that the user is still active, so when a user is
// disabled, their old login stops working immediately
function requireLogin($pdo = null)
{
    if (empty($_SESSION['user_id'])) {
        jsonResponse(false, null, 'Login required', 401);
    }

    $pdo = $pdo ?? getConnection();
    $stmt = $pdo->prepare('SELECT id, role, status FROM users WHERE id = ?');
    $stmt->execute([$_SESSION['user_id']]);
    $user = $stmt->fetch();

    if (!$user || $user['status'] !== 'active') {
        $_SESSION = [];
        session_destroy();
        jsonResponse(false, null, 'Login required', 401);
    }

    return $user;
}

// Admin guard: checks the role as well as the login
// 403 = "you are logged in, but you are not allowed to do this"
// The role is read from the database every time, so a role change takes effect at once
function requireAdmin($pdo)
{
    $user = requireLogin($pdo);

    if ($user['role'] !== 'admin') {
        jsonResponse(false, null, 'Only an admin can do this', 403);
    }

    return $user;
}

// Activity log: writes one line in the activity_logs table ("who did what")
// If the log fails, the real action must not fail, so the error only goes to the server log
// NOTE: this function must live HERE (top level), not at the bottom of the file.
// The routes below stop with exit, so a function written after them would never exist.
function logActivity($pdo, $userId, $action, $entityType, $entityId = null)
{
    try {
        $stmt = $pdo->prepare('INSERT INTO activity_logs (user_id, action, entity_type, entity_id) VALUES (?, ?, ?, ?)');
        $stmt->execute([$userId, $action, $entityType, $entityId]);
    } catch (Throwable $e) {
        error_log('Activity log failed: ' . $e->getMessage());
    }
}

// Product validation: returns the cleaned values, or the errors if something is wrong
// $ignoreId: when editing, the product's own SKU must not count as a duplicate
function validateProduct($pdo, $input, $ignoreId = 0)
{
    $name = trim($input['name'] ?? '');
    $sku = trim($input['sku'] ?? '');
    $categoryId = (int) ($input['category_id'] ?? 0);
    $price = $input['price'] ?? '';
    $stock = $input['stock'] ?? '';
    $status = $input['status'] ?? 'active';

    $errors = [];
    if ($name === '') {
        $errors['name'] = 'Name is required';
    } elseif (mb_strlen($name) > 160) {
        $errors['name'] = 'Name cannot be longer than 160 characters';
    }
    if ($sku === '') {
        $errors['sku'] = 'SKU is required';
    } elseif (mb_strlen($sku) > 60) {
        $errors['sku'] = 'SKU cannot be longer than 60 characters';
    }
    if (!is_numeric($price) || $price < 0 || $price >= 100000000) {
        $errors['price'] = 'Price must be a valid number between 0 and 99,999,999';
    }

    // Stock: a whole number, not negative. (int) $stock != $stock catches values like 10.5
    if (!is_numeric($stock) || (int) $stock != $stock || $stock < 0 || $stock > 1000000) {
        $errors['stock'] = 'Stock must be a whole number between 0 and 1,000,000';
    }

    // Status can only be one of the values allowed by the database ENUM
    if (!in_array($status, ['active', 'inactive'], true)) {
        $errors['status'] = 'Status must be active or inactive';
    }

    $check = $pdo->prepare('SELECT id FROM categories WHERE id = ?');
    $check->execute([$categoryId]);
    if (!$check->fetch()) {
        $errors['category_id'] = 'Please choose a category';
    }

    if ($sku !== '') {
        $check = $pdo->prepare('SELECT id FROM products WHERE sku = ? AND id != ?');
        $check->execute([$sku, $ignoreId]);
        if ($check->fetch()) {
            $errors['sku'] = 'This SKU already exists';
        }
    }

    $clean = [
        'name' => $name,
        'sku' => $sku,
        'category_id' => $categoryId,
        'price' => $price,
        'stock' => (int) $stock,
        'status' => $status,
    ];

    return [$clean, $errors];
}

// Slug: a web-friendly version of a name. "Lights & Sound!" becomes "lights-sound"
function makeSlug($text)
{
    $slug = strtolower(trim($text));
    $slug = preg_replace('/[^a-z0-9]+/', '-', $slug);   // turn everything except letters and numbers into -
    return trim($slug, '-');                            // remove - from the start and the end
}

// Category validation: returns the cleaned values, or the errors if something is wrong
// $ignoreId: when editing, the category's own name must not count as a duplicate
function validateCategory($pdo, $input, $ignoreId = 0)
{
    $name = trim($input['name'] ?? '');
    $description = trim($input['description'] ?? '');
    $slug = makeSlug($name);

    $errors = [];
    if ($name === '') {
        $errors['name'] = 'Name is required';
    } elseif (mb_strlen($name) > 120) {
        $errors['name'] = 'Name cannot be longer than 120 characters';
    } elseif ($slug === '') {
        $errors['name'] = 'Name must contain at least one English letter or number';
    } else {
        // The slug must be unique, otherwise two categories would share one address
        $check = $pdo->prepare('SELECT id FROM categories WHERE slug = ? AND id != ?');
        $check->execute([$slug, $ignoreId]);
        if ($check->fetch()) {
            $errors['name'] = 'A category with this name already exists';
        }
    }
    if (mb_strlen($description) > 500) {
        $errors['description'] = 'Description cannot be longer than 500 characters';
    }

    $clean = [
        'name' => $name,
        'slug' => $slug,
        'description' => $description,
    ];

    return [$clean, $errors];
}

// User validation: when $isNew is true, the email and password are checked too
// When editing, only the name, role and status can change (not the email or password)
function validateUser($pdo, $input, $isNew)
{
    $name = trim($input['name'] ?? '');
    $email = trim($input['email'] ?? '');
    $password = $input['password'] ?? '';
    $role = $input['role'] ?? 'staff';
    $status = $input['status'] ?? 'active';

    $errors = [];

    if ($name === '') {
        $errors['name'] = 'Name is required';
    } elseif (mb_strlen($name) > 120) {
        $errors['name'] = 'Name cannot be longer than 120 characters';
    }

    if ($isNew) {
        if ($email === '') {
            $errors['email'] = 'Email is required';
        } elseif (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 160) {
            $errors['email'] = 'Enter a valid email address';
        } else {
            $check = $pdo->prepare('SELECT id FROM users WHERE email = ?');
            $check->execute([$email]);
            if ($check->fetch()) {
                $errors['email'] = 'This email already exists';
            }
        }

        if (!is_string($password) || mb_strlen($password) < 8) {
            $errors['password'] = 'Password must be at least 8 characters';
        } elseif (strlen($password) > 72) {
            $errors['password'] = 'Password cannot be longer than 72 characters';
        }
    }

    if (!in_array($role, ['admin', 'staff'], true)) {
        $errors['role'] = 'Role must be admin or staff';
    }
    if (!in_array($status, ['active', 'disabled'], true)) {
        $errors['status'] = 'Status must be active or disabled';
    }

    $clean = [
        'name' => $name,
        'email' => $email,
        'password' => $password,
        'role' => $role,
        'status' => $status,
    ];

    return [$clean, $errors];
}

// A date must look like 2026-12-31 and must be a real date (not 2026-02-31)
function isValidDate($text)
{
    if (!is_string($text) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $text)) {
        return false;
    }

    $date = DateTime::createFromFormat('Y-m-d', $text);

    // PHP quietly turns 2026-02-31 into 2026-03-03, so we format it back and compare
    return $date && $date->format('Y-m-d') === $text;
}

// Which status an order can move to from its current status (only these steps are allowed)
// After delivered or cancelled there is no next step: they are final statuses
function orderTransitions()
{
    return [
        'pending' => ['processing', 'cancelled'],
        'processing' => ['shipped', 'cancelled'],
        'shipped' => ['delivered'],
        'delivered' => [],
        'cancelled' => [],
    ];
}

// Growth percent: how much a number went up (+) or down (-) compared to the previous period
// Example: it was 10 before and 15 now -> (15 - 10) / 10 x 100 = 50 (%)
// If the previous value is 0 we cannot divide by 0, so we return null
function growthPercent($current, $previous)
{
    if ((float) $previous == 0.0) {
        return null;
    }

    return round(((float) $current - (float) $previous) / (float) $previous * 100, 1);
}

// Numbers for one time window: orders, revenue, customers, new products and new users
// $startDaysAgo = how many days ago the window starts, $endDaysAgo = how many days ago it ends
// Example: (30, 0) = the last 30 days.  (60, 30) = the 30 days before that
function periodStats($pdo, $startDaysAgo, $endDaysAgo)
{
    // (int): these numbers come from our own code, but we still force them to be integers (safety)
    $start = (int) $startDaysAgo;
    $end = (int) $endDaysAgo;

    // DATE_SUB(NOW(), INTERVAL 30 DAY) = "the date 30 days before now"
    $row = $pdo->query("SELECT COUNT(*) AS orders,
                               COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total END), 0) AS revenue,
                               COUNT(DISTINCT customer_name) AS customers
                        FROM orders
                        WHERE created_at >= DATE_SUB(NOW(), INTERVAL $start DAY)
                          AND created_at <= DATE_SUB(NOW(), INTERVAL $end DAY)")->fetch();

    $row['products'] = $pdo->query("SELECT COUNT(*) FROM products
                                    WHERE created_at >= DATE_SUB(NOW(), INTERVAL $start DAY)
                                      AND created_at <= DATE_SUB(NOW(), INTERVAL $end DAY)")->fetchColumn();

    $row['users'] = $pdo->query("SELECT COUNT(*) FROM users
                                 WHERE created_at >= DATE_SUB(NOW(), INTERVAL $start DAY)
                                   AND created_at <= DATE_SUB(NOW(), INTERVAL $end DAY)")->fetchColumn();

    return $row;
}

// Settings: the values the admin can change. These are the defaults if nothing is saved yet
function settingDefaults()
{
    return [
        'company_name' => 'ETCO Dashboard',
        'currency' => 'PKR',
        'default_period' => '30',
    ];
}

// Read all settings: saved values win, the defaults fill the gaps
function getSettings($pdo)
{
    $settings = settingDefaults();
    $saved = $pdo->query('SELECT setting_key, setting_value FROM settings')->fetchAll(PDO::FETCH_KEY_PAIR);

    foreach ($saved as $key => $value) {
        if (array_key_exists($key, $settings)) {
            $settings[$key] = $value;
        }
    }

    return $settings;
}

// Settings validation: only the keys that were sent are checked and saved
function validateSettings($input)
{
    $clean = [];
    $errors = [];

    if (array_key_exists('company_name', $input)) {
        $name = is_string($input['company_name']) ? trim($input['company_name']) : '';
        if ($name === '') {
            $errors['company_name'] = 'Company name is required';
        } elseif (mb_strlen($name) > 100) {
            $errors['company_name'] = 'Company name cannot be longer than 100 characters';
        } else {
            $clean['company_name'] = $name;
        }
    }

    if (array_key_exists('currency', $input)) {
        if (is_string($input['currency']) && in_array($input['currency'], ['PKR', 'USD', 'EUR', 'GBP', 'AED'], true)) {
            $clean['currency'] = $input['currency'];
        } else {
            $errors['currency'] = 'Currency must be PKR, USD, EUR, GBP or AED';
        }
    }

    if (array_key_exists('default_period', $input)) {
        $period = (string) $input['default_period'];
        if (in_array($period, ['7', '30', '90'], true)) {
            $clean['default_period'] = $period;
        } else {
            $errors['default_period'] = 'Default period must be 7, 30 or 90 days';
        }
    }

    return [$clean, $errors];
}

// Report filters (used by the sales report and the CSV export, so the rules are written once)
// Returns: from, to, group and the errors (empty if everything is fine)
function reportParams()
{
    $from = $_GET['from'] ?? date('Y-01-01');
    $to = $_GET['to'] ?? date('Y-m-d');
    $group = $_GET['group'] ?? 'month';

    // Check everything before it goes anywhere near a query
    $errors = [];
    if (!isValidDate($from)) {
        $errors['from'] = 'Enter a valid date (for example 2026-12-31)';
    }
    if (!isValidDate($to)) {
        $errors['to'] = 'Enter a valid date (for example 2026-12-31)';
    }
    if (!is_string($group) || !in_array($group, ['day', 'month'], true)) {
        $errors['group'] = 'Group must be day or month';
    }
    if (!$errors && $from > $to) {
        $errors['to'] = 'The "To" date cannot be before the "From" date';
    }
    if (!$errors) {
        $days = (new DateTime($from))->diff(new DateTime($to))->days;
        if ($days > 730) {
            $errors['to'] = 'Choose a period of at most 2 years';
        }
    }

    return [$from, $to, $group, $errors];
}

try {
    $pdo = getConnection();

    /*
    |----------------------------------------------------------------------
    | 1. HEALTH CHECK
    |----------------------------------------------------------------------
    | Used by: no component. Open it in the browser to see that PHP and the
    |          database are both running.
    | Login: not required
    | Returns: only the message "Database connected"
    */
    if ($path === '/api/health') {
        $pdo->query('SELECT 1');
        jsonResponse(true, null, 'Database connected');
    }

    /*
    |----------------------------------------------------------------------
    | 2. LOGIN
    |----------------------------------------------------------------------
    | Used by: frontend/app/login/page.js (the Sign in button)
    | Method: POST (React sends the email and password)
    | Does: checks the password and starts a session (the "memory" of the login)
    | Limit: 5 wrong tries in 15 minutes for the same email + IP, then 429
    | Returns: the user's id, name, email, role (never password_hash)
    */
    if ($path === '/api/auth/login' && $method === 'POST') {
        // Read the JSON text sent by React and turn it into a PHP array
        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        $email = is_string($input['email'] ?? null) ? trim($input['email']) : '';
        $password = is_string($input['password'] ?? null) ? $input['password'] : '';

        // Server-side check: if the email or password is empty, answer 422
        if ($email === '' || $password === '') {
            jsonResponse(false, null, 'Email and password are required', 422);
        }

        // Rate limit: count the failed tries of this email from this IP in the last 15 minutes
        $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
        $attemptEmail = mb_substr($email, 0, 160);

        $tries = $pdo->prepare('SELECT COUNT(*) FROM login_attempts
                                WHERE email = ? AND ip_address = ? AND created_at >= DATE_SUB(NOW(), INTERVAL 15 MINUTE)');
        $tries->execute([$attemptEmail, $ip]);
        if ((int) $tries->fetchColumn() >= 5) {
            jsonResponse(false, null, 'Too many failed attempts. Please try again after 15 minutes.', 429);
        }

        // Find the user with this email in the database (the ? is replaced by the email)
        $stmt = $pdo->prepare('SELECT id, name, email, password_hash, role, status FROM users WHERE email = ?');
        $stmt->execute([$email]);
        $user = $stmt->fetch();

        // If the user does not exist we still do a password check on a fake hash, so the
        // answer takes the same time and nobody can find out which emails exist
        $hashToCheck = $user['password_hash'] ?? password_hash('not-a-real-password', PASSWORD_DEFAULT);
        $passwordOk = password_verify($password, $hashToCheck);

        // User not found, wrong password, or disabled user: all get the same answer
        if (!$user || !$passwordOk || $user['status'] !== 'active') {
            $pdo->prepare('INSERT INTO login_attempts (email, ip_address) VALUES (?, ?)')->execute([$attemptEmail, $ip]);
            // Small cleanup: forget attempts older than one day
            $pdo->exec('DELETE FROM login_attempts WHERE created_at < DATE_SUB(NOW(), INTERVAL 1 DAY)');
            jsonResponse(false, null, 'Incorrect email or password', 401);
        }

        // Correct login: forget the earlier failed tries of this email + IP
        $pdo->prepare('DELETE FROM login_attempts WHERE email = ? AND ip_address = ?')->execute([$attemptEmail, $ip]);

        // Make a new session id and keep the user's identity in the session
        session_regenerate_id(true);
        $_SESSION['user_id'] = $user['id'];
        $_SESSION['role'] = $user['role'];

        logActivity($pdo, $user['id'], 'auth.login', 'user', (int) $user['id']);

        jsonResponse(true, [
            'id' => $user['id'],
            'name' => $user['name'],
            'email' => $user['email'],
            'role' => $user['role'],
        ], 'Login successful');
    }

    /*
    |----------------------------------------------------------------------
    | 3. ME (who is logged in right now?)
    |----------------------------------------------------------------------
    | Used by: AuthGuard.jsx (checks the login, sends to the login page on 401)
    | Method: GET
    | Login: required
    | Returns: the user's id, name, email, role
    */
    if ($path === '/api/auth/me' && $method === 'GET') {
        requireLogin($pdo);

        // Read the user again from the database, so a disabled user is kicked out at once
        $stmt = $pdo->prepare('SELECT id, name, email, role FROM users WHERE id = ? AND status = ?');
        $stmt->execute([$_SESSION['user_id'], 'active']);
        $user = $stmt->fetch();

        if (!$user) {
            jsonResponse(false, null, 'Login required', 401);
        }

        jsonResponse(true, $user, 'OK');
    }

    /*
    |----------------------------------------------------------------------
    | 4. LOGOUT
    |----------------------------------------------------------------------
    | Used by: Sidebar.jsx (Logout button)
    | Method: POST
    | Does: ends the session, so the login cookie is useless from now on
    | Returns: only the message "Logout successful"
    */
    if ($path === '/api/auth/logout' && $method === 'POST') {
        if (!empty($_SESSION['user_id'])) {
            logActivity($pdo, (int) $_SESSION['user_id'], 'auth.logout', 'user', (int) $_SESSION['user_id']);
        }
        $_SESSION = [];
        session_destroy();
        jsonResponse(true, null, 'Logout successful');
    }

    /*
    |----------------------------------------------------------------------
    | 5. DASHBOARD SUMMARY (the cards on top)
    |----------------------------------------------------------------------
    | Used by: DashboardStats.jsx
    | Method: GET
    | Login: required
    | React can send: ?days=30   (allowed values: 7, 30, 90. Default: the
    |                             "default_period" setting, normally 30)
    | Returns:
    |   orders, products, users, revenue, customers   (all-time totals)
    |   growth   (percent change of the last N days compared with the N days before;
    |             a value is null when the earlier period had nothing to compare with)
    | Note: revenue does not include cancelled orders
    */
    if ($path === '/api/dashboard/summary' && $method === 'GET') {
        requireLogin($pdo);

        // Only these periods are allowed. Anything else quietly becomes the default
        $settings = getSettings($pdo);
        $default = (int) $settings['default_period'];
        $days = (int) ($_GET['days'] ?? $default);
        if (!in_array($days, [7, 30, 90], true)) {
            $days = in_array($default, [7, 30, 90], true) ? $default : 30;
        }

        // fetchColumn(): takes just one single value from the query
        $orders = $pdo->query('SELECT COUNT(*) FROM orders')->fetchColumn();
        $products = $pdo->query('SELECT COUNT(*) FROM products')->fetchColumn();
        $users = $pdo->query("SELECT COUNT(*) FROM users WHERE status = 'active'")->fetchColumn();
        $revenue = $pdo->query("SELECT SUM(total) FROM orders WHERE status != 'cancelled'")->fetchColumn();
        $customers = $pdo->query('SELECT COUNT(DISTINCT customer_name) FROM orders')->fetchColumn();

        // Compare the last $days days with the $days days before them
        $now = periodStats($pdo, $days, 0);
        $before = periodStats($pdo, $days * 2, $days);

        // (int) and (float): turn MySQL's text numbers into real numbers
        jsonResponse(true, [
            'orders' => (int) $orders,
            'products' => (int) $products,
            'users' => (int) $users,
            'revenue' => (float) $revenue,
            'customers' => (int) $customers,
            'days' => $days,
            'currency' => $settings['currency'],
            'growth' => [
                'orders' => growthPercent($now['orders'], $before['orders']),
                'products' => growthPercent($now['products'], $before['products']),
                'users' => growthPercent($now['users'], $before['users']),
                'revenue' => growthPercent($now['revenue'], $before['revenue']),
                'customers' => growthPercent($now['customers'], $before['customers']),
            ],
        ], 'OK');
    }

    /*
    |----------------------------------------------------------------------
    | 6. RECENT ORDERS
    |----------------------------------------------------------------------
    | Used by: RecentOrders.jsx (the Recent Orders card)
    | Method: GET
    | Login: required
    | Returns: the 5 newest orders (order_number, customer_name,
    |          total, status, created_at)
    */
    if ($path === '/api/dashboard/recent-orders' && $method === 'GET') {
        requireLogin($pdo);

        // ORDER BY created_at DESC: newest first
        // id DESC: if two orders have the same time, the order stays the same every time
        // LIMIT 5: only five
        $stmt = $pdo->query('SELECT id, order_number, customer_name, total, status, created_at FROM orders ORDER BY created_at DESC, id DESC LIMIT 5');
        jsonResponse(true, $stmt->fetchAll(), 'OK');
    }

    /*
    |----------------------------------------------------------------------
    | 7. TOP PRODUCTS
    |----------------------------------------------------------------------
    | Used by: TopProducts.jsx (the Top Products card)
    | Method: GET
    | Login: required
    | Returns: the 4 best-selling products (name and sold)
    | Note: quantities from cancelled orders are not counted
    */
    if ($path === '/api/dashboard/top-products' && $method === 'GET') {
        requireLogin($pdo);

        // JOIN: connect each order item to its product to get the product name
        // In the LEFT JOIN on orders, a cancelled order gives o.id = NULL,
        // so the CASE only counts items whose order is not cancelled
        // GROUP BY: one group per product, SUM: add up the pieces sold
        // COALESCE: if there are no sales, show 0 instead of NULL
        // ORDER BY sold DESC, p.name ASC: most sold first, and by name if equal
        $sql = "SELECT p.id, p.name,
                       COALESCE(SUM(CASE WHEN o.id IS NOT NULL THEN oi.quantity END), 0) AS sold
                FROM products p
                LEFT JOIN order_items oi ON oi.product_id = p.id
                LEFT JOIN orders o ON o.id = oi.order_id AND o.status != 'cancelled'
                GROUP BY p.id, p.name
                ORDER BY sold DESC, p.name ASC
                LIMIT 4";

        jsonResponse(true, $pdo->query($sql)->fetchAll(), 'OK');
    }

    /*
    |----------------------------------------------------------------------
    | 8. SALES OVERVIEW (sales by month)
    |----------------------------------------------------------------------
    | Used by: SalesChart.jsx (the chart)
    | Method: GET
    | Login: required
    | React can send: ?year=2025   (allowed: this year and last year. Default: this year)
    | Returns: the 12 months of that year, with each month's sales (no cancelled orders)
    */
    if ($path === '/api/dashboard/sales-overview' && $method === 'GET') {
        requireLogin($pdo);

        // Only this year and last year are allowed. Anything else quietly becomes this year
        $thisYear = (int) date('Y');
        $year = (int) ($_GET['year'] ?? $thisYear);
        if (!in_array($year, [$thisYear, $thisYear - 1], true)) {
            $year = $thisYear;
        }

        // The total of each month, like [12 => 5550, 11 => 2400, ...]
        // The ? is replaced by the year (prepared statement, same as everywhere else)
        $stmt = $pdo->prepare("SELECT MONTH(created_at) AS month, SUM(total) AS total
                               FROM orders
                               WHERE status != 'cancelled' AND YEAR(created_at) = ?
                               GROUP BY MONTH(created_at)");
        $stmt->execute([$year]);
        $totals = $stmt->fetchAll(PDO::FETCH_KEY_PAIR);

        // Build a list of 12 months. A month without sales gets 0
        $names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        $data = [];
        foreach ($names as $index => $name) {
            $data[] = ['month' => $name, 'sales' => (float) ($totals[$index + 1] ?? 0)];
        }

        jsonResponse(true, $data, 'OK');
    }

    /*
    |----------------------------------------------------------------------
    | 29. RECENT ACTIVITY (latest system activity on the dashboard)
    |----------------------------------------------------------------------
    | Used by: RecentActivity.jsx (the "Latest activity" card)
    | Method: GET
    | Login: required (staff can see this short list; the full history is admin only)
    | Returns: the 5 newest log lines (action, entity_type, entity_id, user_name, created_at)
    */
    if ($path === '/api/dashboard/recent-activity' && $method === 'GET') {
        requireLogin($pdo);

        // LEFT JOIN: if the user was removed, the log line still appears (user_name is NULL)
        $stmt = $pdo->query('SELECT a.id, a.action, a.entity_type, a.entity_id, a.created_at, u.name AS user_name
                             FROM activity_logs a
                             LEFT JOIN users u ON u.id = a.user_id
                             ORDER BY a.created_at DESC, a.id DESC
                             LIMIT 5');
        jsonResponse(true, $stmt->fetchAll(), 'OK');
    }

    /*
    |----------------------------------------------------------------------
    | 9. PRODUCTS LIST
    |----------------------------------------------------------------------
    | Used by: Products page
    | Method: GET
    | Login: required
    | React can send: ?search=led&page=2&sort=price_low&category_id=3&status=active&limit=10
    |   sort values: newest, name, price_low, price_high, stock_low
    |   limit: 1 to 100 (default 10)
    | Returns: items, total, page, pages
    */
    if ($path === '/api/products' && $method === 'GET') {
        requireLogin($pdo);

        // The ?search=...&page=... parts of the address are in $_GET
        // is_string: if someone sends ?search[]=x, trim() must not crash
        $search = is_string($_GET['search'] ?? null) ? trim($_GET['search']) : '';
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $limit = min(100, max(1, (int) ($_GET['limit'] ?? 10)));
        $offset = ($page - 1) * $limit;
        $like = '%' . $search . '%';

        // The user can only pick from these names, the real SQL is always our own
        // (a ? cannot be used with ORDER BY, so we never put the user's text there)
        $sortable = [
            'newest' => 'p.id DESC',
            'name' => 'p.name ASC',
            'price_low' => 'p.price ASC',
            'price_high' => 'p.price DESC',
            'stock_low' => 'p.stock ASC',
        ];
        $sortKey = $_GET['sort'] ?? 'newest';
        if (!is_string($sortKey) || !isset($sortable[$sortKey])) {
            $sortKey = 'newest';   // an unknown name quietly falls back to the default
        }
        $orderBy = $sortable[$sortKey];

        // Conditions are added one by one: only the filters that were sent are used
        $where = ['(p.name LIKE ? OR p.sku LIKE ?)'];
        $params = [$like, $like];

        $categoryFilter = (int) ($_GET['category_id'] ?? 0);
        if ($categoryFilter > 0) {
            $where[] = 'p.category_id = ?';
            $params[] = $categoryFilter;
        }

        $statusFilter = $_GET['status'] ?? '';
        if (is_string($statusFilter) && in_array($statusFilter, ['active', 'inactive'], true)) {
            $where[] = 'p.status = ?';
            $params[] = $statusFilter;
        }

        $whereSql = 'WHERE ' . implode(' AND ', $where);

        // First count how many products match these filters
        $count = $pdo->prepare("SELECT COUNT(*) FROM products p $whereSql");
        $count->execute($params);
        $total = (int) $count->fetchColumn();

        // Then fetch only one page of products (limit and offset are numbers, so they are safe)
        // p.id DESC at the end: products with the same price always keep the same order
        $stmt = $pdo->prepare("SELECT p.id, p.category_id, p.name, p.sku, p.price, p.stock, p.status, c.name AS category
                               FROM products p
                               JOIN categories c ON c.id = p.category_id
                               $whereSql
                               ORDER BY $orderBy, p.id DESC
                               LIMIT $limit OFFSET $offset");
        $stmt->execute($params);

        jsonResponse(true, [
            'items' => $stmt->fetchAll(),
            'total' => $total,
            'page' => $page,
            'pages' => (int) ceil($total / $limit),
        ], 'OK');
    }

    /*
    |----------------------------------------------------------------------
    | 27. PRODUCT DETAIL
    |----------------------------------------------------------------------
    | Used by: Products page (opening one product)
    | Method: GET
    | Login: required
    | The id is in the address: /api/products/5
    */
    if (preg_match('#^/api/products/(\d+)$#', $path, $matches) && $method === 'GET') {
        requireLogin($pdo);

        $id = (int) $matches[1];

        $stmt = $pdo->prepare('SELECT p.id, p.category_id, p.name, p.sku, p.price, p.stock, p.status,
                                      p.created_at, c.name AS category
                               FROM products p
                               JOIN categories c ON c.id = p.category_id
                               WHERE p.id = ?');
        $stmt->execute([$id]);
        $product = $stmt->fetch();

        if (!$product) {
            jsonResponse(false, null, 'Product not found', 404);
        }

        jsonResponse(true, $product, 'OK');
    }

    /*
    |----------------------------------------------------------------------
    | 10. CATEGORIES LIST
    |----------------------------------------------------------------------
    | Used by: the Categories page table, and the category dropdown on the Products page
    | Method: GET
    | Login: required
    | Returns: all categories (id, name, slug, description, created_at)
    |          and products_count (how many products are in each category)
    */
    if ($path === '/api/categories' && $method === 'GET') {
        requireLogin($pdo);

        // LEFT JOIN: a category with no products still appears in the list (with count 0)
        // COUNT(p.id): counts only real products
        $stmt = $pdo->query('SELECT c.id, c.name, c.slug, c.description, c.created_at, COUNT(p.id) AS products_count
                             FROM categories c
                             LEFT JOIN products p ON p.category_id = c.id
                             GROUP BY c.id, c.name, c.slug, c.description, c.created_at
                             ORDER BY c.name ASC');

        // MySQL sends the count as text, so we turn it into a real number
        $rows = array_map(function ($row) {
            $row['products_count'] = (int) $row['products_count'];
            return $row;
        }, $stmt->fetchAll());

        jsonResponse(true, $rows, 'OK');
    }

    /*
    |----------------------------------------------------------------------
    | 11. CREATE A PRODUCT
    |----------------------------------------------------------------------
    | Used by: the "Add Product" form on the Products page
    | Method: POST
    | Login: required
    | React sends: name, sku, category_id, price, stock, status
    | Returns: the id of the new product. If something is wrong, the error of each field
    */
    if ($path === '/api/products' && $method === 'POST') {
        $me = requireLogin($pdo);

        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        [$clean, $errors] = validateProduct($pdo, $input);

        if ($errors) {
            jsonResponse(false, $errors, 'Please correct the errors below', 422);
        }

        $stmt = $pdo->prepare('INSERT INTO products (category_id, name, sku, price, stock, status) VALUES (?, ?, ?, ?, ?, ?)');
        $stmt->execute([$clean['category_id'], $clean['name'], $clean['sku'], $clean['price'], $clean['stock'], $clean['status']]);

        $newId = (int) $pdo->lastInsertId();
        logActivity($pdo, $me['id'], 'product.create', 'product', $newId);

        jsonResponse(true, ['id' => $newId], 'Product created', 201);
    }

    /*
    |----------------------------------------------------------------------
    | 12. EDIT A PRODUCT
    |----------------------------------------------------------------------
    | Used by: the Edit form on the Products page
    | Method: PUT
    | Login: required
    | The id is in the address: /api/products/5
    */
    if (preg_match('#^/api/products/(\d+)$#', $path, $matches) && $method === 'PUT') {
        $me = requireLogin($pdo);

        $id = (int) $matches[1];

        $exists = $pdo->prepare('SELECT id FROM products WHERE id = ?');
        $exists->execute([$id]);
        if (!$exists->fetch()) {
            jsonResponse(false, null, 'Product not found', 404);
        }

        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        [$clean, $errors] = validateProduct($pdo, $input, $id);

        if ($errors) {
            jsonResponse(false, $errors, 'Please correct the errors below', 422);
        }

        $stmt = $pdo->prepare('UPDATE products SET category_id = ?, name = ?, sku = ?, price = ?, stock = ?, status = ? WHERE id = ?');
        $stmt->execute([$clean['category_id'], $clean['name'], $clean['sku'], $clean['price'], $clean['stock'], $clean['status'], $id]);

        logActivity($pdo, $me['id'], 'product.update', 'product', $id);

        jsonResponse(true, null, 'Product updated');
    }

    /*
    |----------------------------------------------------------------------
    | 13. DELETE A PRODUCT
    |----------------------------------------------------------------------
    | Used by: the Delete button on the Products page
    | Method: DELETE
    | Login: required, and the role must be admin (staff get 403)
    | A product that already has orders cannot be deleted
    */
    if (preg_match('#^/api/products/(\d+)$#', $path, $matches) && $method === 'DELETE') {
        $admin = requireAdmin($pdo);

        $id = (int) $matches[1];

        $exists = $pdo->prepare('SELECT id FROM products WHERE id = ?');
        $exists->execute([$id]);
        if (!$exists->fetch()) {
            jsonResponse(false, null, 'Product not found', 404);
        }

        $used = $pdo->prepare('SELECT COUNT(*) FROM order_items WHERE product_id = ?');
        $used->execute([$id]);
        if ((int) $used->fetchColumn() > 0) {
            jsonResponse(false, null, 'This product has orders, so it cannot be deleted. Mark it as inactive instead.', 409);
        }

        $pdo->prepare('DELETE FROM products WHERE id = ?')->execute([$id]);

        logActivity($pdo, $admin['id'], 'product.delete', 'product', $id);

        jsonResponse(true, null, 'Product deleted');
    }

    /*
    |----------------------------------------------------------------------
    | 14. CREATE A CATEGORY
    |----------------------------------------------------------------------
    | Used by: the "Add Category" form on the Categories page
    | Method: POST
    | Login: required
    | React sends: name, description
    | Returns: the id of the new category. If something is wrong, the error of each field
    */
    if ($path === '/api/categories' && $method === 'POST') {
        $me = requireLogin($pdo);

        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        [$clean, $errors] = validateCategory($pdo, $input);

        if ($errors) {
            jsonResponse(false, $errors, 'Please correct the errors below', 422);
        }

        $stmt = $pdo->prepare('INSERT INTO categories (name, slug, description) VALUES (?, ?, ?)');
        $stmt->execute([$clean['name'], $clean['slug'], $clean['description']]);

        $newId = (int) $pdo->lastInsertId();
        logActivity($pdo, $me['id'], 'category.create', 'category', $newId);

        jsonResponse(true, ['id' => $newId], 'Category created', 201);
    }

    /*
    |----------------------------------------------------------------------
    | 15. EDIT A CATEGORY
    |----------------------------------------------------------------------
    | Used by: the Edit form on the Categories page
    | Method: PUT
    | Login: required
    | The id is in the address: /api/categories/3
    */
    if (preg_match('#^/api/categories/(\d+)$#', $path, $matches) && $method === 'PUT') {
        $me = requireLogin($pdo);

        $id = (int) $matches[1];

        $exists = $pdo->prepare('SELECT id FROM categories WHERE id = ?');
        $exists->execute([$id]);
        if (!$exists->fetch()) {
            jsonResponse(false, null, 'Category not found', 404);
        }

        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        [$clean, $errors] = validateCategory($pdo, $input, $id);

        if ($errors) {
            jsonResponse(false, $errors, 'Please correct the errors below', 422);
        }

        $stmt = $pdo->prepare('UPDATE categories SET name = ?, slug = ?, description = ? WHERE id = ?');
        $stmt->execute([$clean['name'], $clean['slug'], $clean['description'], $id]);

        logActivity($pdo, $me['id'], 'category.update', 'category', $id);

        jsonResponse(true, null, 'Category updated');
    }

    /*
    |----------------------------------------------------------------------
    | 16. DELETE A CATEGORY
    |----------------------------------------------------------------------
    | Used by: the Delete button on the Categories page
    | Method: DELETE
    | Login: required, and the role must be admin (staff get 403)
    | A category that still has products cannot be deleted
    */
    if (preg_match('#^/api/categories/(\d+)$#', $path, $matches) && $method === 'DELETE') {
        $admin = requireAdmin($pdo);

        $id = (int) $matches[1];

        $exists = $pdo->prepare('SELECT id FROM categories WHERE id = ?');
        $exists->execute([$id]);
        if (!$exists->fetch()) {
            jsonResponse(false, null, 'Category not found', 404);
        }

        $used = $pdo->prepare('SELECT COUNT(*) FROM products WHERE category_id = ?');
        $used->execute([$id]);
        $count = (int) $used->fetchColumn();
        if ($count > 0) {
            jsonResponse(false, null, "This category has $count product(s). Move them to another category first, then delete it.", 409);
        }

        $pdo->prepare('DELETE FROM categories WHERE id = ?')->execute([$id]);

        logActivity($pdo, $admin['id'], 'category.delete', 'category', $id);

        jsonResponse(true, null, 'Category deleted');
    }

    /*
    |----------------------------------------------------------------------
    | 17. ORDERS LIST
    |----------------------------------------------------------------------
    | Used by: the table on the Orders page
    | Method: GET
    | Login: required
    | React can send (all optional):
    |   ?status=pending        only orders with this status
    |   ?search=ahmed          search the customer name or the order number
    |   ?date_from=2026-12-01  from this date
    |   ?date_to=2026-12-31    up to this date
    |   ?page=2                the second page
    | Returns: items (10 orders), total, page, pages
    */
    if ($path === '/api/orders' && $method === 'GET') {
        requireLogin($pdo);

        $search = is_string($_GET['search'] ?? null) ? trim($_GET['search']) : '';
        $status = $_GET['status'] ?? '';
        $from = $_GET['date_from'] ?? '';
        $to = $_GET['date_to'] ?? '';
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $limit = 10;
        $offset = ($page - 1) * $limit;

        $validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

        // We add the WHERE conditions one by one: only the filters that were sent are used
        // $params keeps the values for the ? marks (protection against SQL injection)
        $where = [];
        $params = [];

        if ($search !== '') {
            $where[] = '(customer_name LIKE ? OR order_number LIKE ?)';
            $params[] = '%' . $search . '%';
            $params[] = '%' . $search . '%';
        }
        if (is_string($status) && in_array($status, $validStatuses, true)) {
            $where[] = 'status = ?';
            $params[] = $status;
        }
        // A date is used only if it is a real date (2026-02-31 is ignored)
        if (isValidDate($from)) {
            $where[] = 'created_at >= ?';
            $params[] = $from . ' 00:00:00';
        }
        if (isValidDate($to)) {
            $where[] = 'created_at <= ?';
            $params[] = $to . ' 23:59:59';
        }

        // If there is no condition, WHERE is not written at all
        $whereSql = $where ? 'WHERE ' . implode(' AND ', $where) : '';

        // First count how many orders match these filters
        $count = $pdo->prepare("SELECT COUNT(*) FROM orders $whereSql");
        $count->execute($params);
        $total = (int) $count->fetchColumn();

        // Then fetch only one page of orders, newest first
        $stmt = $pdo->prepare("SELECT id, order_number, customer_name, status, total, created_at
                               FROM orders
                               $whereSql
                               ORDER BY created_at DESC, id DESC
                               LIMIT $limit OFFSET $offset");
        $stmt->execute($params);

        jsonResponse(true, [
            'items' => $stmt->fetchAll(),
            'total' => $total,
            'page' => $page,
            'pages' => (int) ceil($total / $limit),
        ], 'OK');
    }

    /*
    |----------------------------------------------------------------------
    | 28. CREATE AN ORDER (uses a database transaction)
    |----------------------------------------------------------------------
    | Used by: the "New order" form on the Orders page
    | Method: POST
    | Login: required
    | React sends: customer_name, items = [{ product_id, quantity }, ...]
    | A transaction means "all steps succeed, or none of them": the order, its
    | items and the stock reduction are saved together. If any step fails,
    | everything is undone, so stock and orders can never go out of sync.
    | Returns: the id and order_number of the new order
    */
    if ($path === '/api/orders' && $method === 'POST') {
        $me = requireLogin($pdo);

        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        $customer = is_string($input['customer_name'] ?? null) ? trim($input['customer_name']) : '';
        $rawItems = $input['items'] ?? [];

        $errors = [];
        if ($customer === '') {
            $errors['customer_name'] = 'Customer name is required';
        } elseif (mb_strlen($customer) > 120) {
            $errors['customer_name'] = 'Customer name cannot be longer than 120 characters';
        }

        // $items becomes [product_id => quantity]. The same product twice is added together
        $items = [];
        if (!is_array($rawItems) || count($rawItems) === 0) {
            $errors['items'] = 'Add at least one product';
        } elseif (count($rawItems) > 50) {
            $errors['items'] = 'An order can have at most 50 products';
        } else {
            foreach ($rawItems as $row) {
                $pid = is_array($row) ? (int) ($row['product_id'] ?? 0) : 0;
                $qty = is_array($row) ? ($row['quantity'] ?? 0) : 0;

                if ($pid <= 0 || !is_numeric($qty) || (int) $qty != $qty || $qty < 1 || $qty > 10000) {
                    $errors['items'] = 'Each item needs a product and a whole quantity between 1 and 10,000';
                    break;
                }
                $items[$pid] = ($items[$pid] ?? 0) + (int) $qty;
            }
        }

        if ($errors) {
            jsonResponse(false, $errors, 'Please correct the errors below', 422);
        }

        // Always lock the products in the same order (by id), so two orders at the same
        // time cannot block each other forever (deadlock)
        ksort($items);

        $orderId = 0;
        $orderNumber = '';

        $pdo->beginTransaction();
        try {
            $lines = [];
            $subtotal = 0.0;

            foreach ($items as $pid => $qty) {
                // FOR UPDATE: locks this product row until the transaction ends,
                // so the stock we read cannot change under us
                $stmt = $pdo->prepare('SELECT id, name, price, stock, status FROM products WHERE id = ? FOR UPDATE');
                $stmt->execute([$pid]);
                $product = $stmt->fetch();

                if (!$product) {
                    $errors['items'] = "Product #$pid was not found";
                    break;
                }
                if ($product['status'] !== 'active') {
                    $errors['items'] = $product['name'] . ' is inactive and cannot be ordered';
                    break;
                }
                if ((int) $product['stock'] < $qty) {
                    $errors['items'] = 'Not enough stock for ' . $product['name'] . ' (available: ' . (int) $product['stock'] . ')';
                    break;
                }

                $unitPrice = (float) $product['price'];
                $lineTotal = round($unitPrice * $qty, 2);
                $subtotal += $lineTotal;
                $lines[] = ['product_id' => $pid, 'quantity' => $qty, 'unit_price' => $unitPrice, 'line_total' => $lineTotal];
            }

            if ($errors) {
                $pdo->rollBack();
                jsonResponse(false, $errors, 'Please correct the errors below', 422);
            }

            $subtotal = round($subtotal, 2);
            // A random part makes the number hard to guess and practically never repeats
            $orderNumber = 'ORD-' . date('ymd') . '-' . strtoupper(bin2hex(random_bytes(3)));

            $stmt = $pdo->prepare("INSERT INTO orders (user_id, order_number, customer_name, status, subtotal, total)
                                   VALUES (?, ?, ?, 'pending', ?, ?)");
            $stmt->execute([$me['id'], $orderNumber, $customer, $subtotal, $subtotal]);
            $orderId = (int) $pdo->lastInsertId();

            $itemStmt = $pdo->prepare('INSERT INTO order_items (order_id, product_id, quantity, unit_price, line_total) VALUES (?, ?, ?, ?, ?)');
            $stockStmt = $pdo->prepare('UPDATE products SET stock = stock - ? WHERE id = ?');
            foreach ($lines as $line) {
                $itemStmt->execute([$orderId, $line['product_id'], $line['quantity'], $line['unit_price'], $line['line_total']]);
                $stockStmt->execute([$line['quantity'], $line['product_id']]);
            }

            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;   // the main catch at the bottom logs it and answers "Server error"
        }

        logActivity($pdo, $me['id'], 'order.create', 'order', $orderId);

        jsonResponse(true, ['id' => $orderId, 'order_number' => $orderNumber], 'Order created', 201);
    }

    /*
    |----------------------------------------------------------------------
    | 18. ORDER DETAIL
    |----------------------------------------------------------------------
    | Used by: the detail drawer on the Orders page (when you press the View button)
    | Method: GET
    | Login: required
    | The id is in the address: /api/orders/3
    | Returns: the order's information and its items (product name, quantity, price)
    */
    if (preg_match('#^/api/orders/(\d+)$#', $path, $matches) && $method === 'GET') {
        requireLogin($pdo);

        $id = (int) $matches[1];

        $stmt = $pdo->prepare('SELECT id, order_number, customer_name, status, subtotal, total, created_at, updated_at
                               FROM orders WHERE id = ?');
        $stmt->execute([$id]);
        $order = $stmt->fetch();

        if (!$order) {
            jsonResponse(false, null, 'Order not found', 404);
        }

        // JOIN: connect each order item to its product to get the product name and SKU
        $stmt = $pdo->prepare('SELECT oi.id, oi.product_id, p.name AS product_name, p.sku,
                                      oi.quantity, oi.unit_price, oi.line_total
                               FROM order_items oi
                               JOIN products p ON p.id = oi.product_id
                               WHERE oi.order_id = ?
                               ORDER BY oi.id');
        $stmt->execute([$id]);

        // Put a list called "items" inside the order
        $order['items'] = $stmt->fetchAll();

        // Tell the frontend which statuses are allowed next, so the rules are not written in two places
        $order['next_statuses'] = orderTransitions()[$order['status']];

        jsonResponse(true, $order, 'OK');
    }

    /*
    |----------------------------------------------------------------------
    | 19. CHANGE AN ORDER'S STATUS
    |----------------------------------------------------------------------
    | Used by: the status buttons in the Orders detail drawer
    | Method: PATCH (not the whole order, only one thing changes)
    | Login: required
    | Address: /api/orders/3/status
    | React sends: status (for example "processing")
    | Only allowed steps work (see orderTransitions)
    | When an order is cancelled, its items go back into the product stock
    | (done in a transaction together with the status change)
    */
    if (preg_match('#^/api/orders/(\d+)/status$#', $path, $matches) && $method === 'PATCH') {
        $me = requireLogin($pdo);

        $id = (int) $matches[1];

        $stmt = $pdo->prepare('SELECT id, status FROM orders WHERE id = ?');
        $stmt->execute([$id]);
        $order = $stmt->fetch();

        if (!$order) {
            jsonResponse(false, null, 'Order not found', 404);
        }

        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        $newStatus = $input['status'] ?? '';

        // The new status must be in this order's list of allowed next statuses
        $allowed = orderTransitions()[$order['status']];
        if (!is_string($newStatus) || !in_array($newStatus, $allowed, true)) {
            jsonResponse(false, null, 'This order cannot be moved to that status', 422);
        }

        $pdo->beginTransaction();
        try {
            // "AND status = ?": if someone else changed it a moment ago, nothing is updated
            $update = $pdo->prepare('UPDATE orders SET status = ? WHERE id = ? AND status = ?');
            $update->execute([$newStatus, $id, $order['status']]);

            if ($update->rowCount() === 0) {
                $pdo->rollBack();
                jsonResponse(false, null, 'This order was just changed by someone else. Please refresh.', 409);
            }

            // Cancelled: put the pieces back into stock
            if ($newStatus === 'cancelled') {
                $items = $pdo->prepare('SELECT product_id, quantity FROM order_items WHERE order_id = ?');
                $items->execute([$id]);
                $restore = $pdo->prepare('UPDATE products SET stock = stock + ? WHERE id = ?');
                foreach ($items->fetchAll() as $item) {
                    $restore->execute([(int) $item['quantity'], (int) $item['product_id']]);
                }
            }

            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        logActivity($pdo, $me['id'], 'order.status_' . $newStatus, 'order', $id);

        jsonResponse(true, ['status' => $newStatus], 'Status updated');
    }

    /*
    |----------------------------------------------------------------------
    | 20. USERS LIST (admin only)
    |----------------------------------------------------------------------
    | Used by: the table on the Users page
    | Method: GET
    | Login: required, and the role must be admin (otherwise 403)
    | React can send: ?search=ali&page=2
    | Returns: items (10 users), total, page, pages
    | password_hash is never returned
    */
    if ($path === '/api/users' && $method === 'GET') {
        requireAdmin($pdo);

        $search = is_string($_GET['search'] ?? null) ? trim($_GET['search']) : '';
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $limit = 10;
        $offset = ($page - 1) * $limit;
        $like = '%' . $search . '%';

        $count = $pdo->prepare('SELECT COUNT(*) FROM users WHERE name LIKE ? OR email LIKE ?');
        $count->execute([$like, $like]);
        $total = (int) $count->fetchColumn();

        // The columns are written one by one (not SELECT *), so password_hash can never leak by mistake
        $stmt = $pdo->prepare("SELECT id, name, email, role, status, created_at
                               FROM users
                               WHERE name LIKE ? OR email LIKE ?
                               ORDER BY id ASC
                               LIMIT $limit OFFSET $offset");
        $stmt->execute([$like, $like]);

        jsonResponse(true, [
            'items' => $stmt->fetchAll(),
            'total' => $total,
            'page' => $page,
            'pages' => (int) ceil($total / $limit),
        ], 'OK');
    }

    /*
    |----------------------------------------------------------------------
    | 21. CREATE A USER (admin only)
    |----------------------------------------------------------------------
    | Used by: the "Add User" form on the Users page
    | Method: POST
    | React sends: name, email, password, role, status
    | The password is scrambled with password_hash before it is saved
    */
    if ($path === '/api/users' && $method === 'POST') {
        $admin = requireAdmin($pdo);

        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        [$clean, $errors] = validateUser($pdo, $input, true);

        if ($errors) {
            jsonResponse(false, $errors, 'Please correct the errors below', 422);
        }

        $hash = password_hash($clean['password'], PASSWORD_DEFAULT);

        $stmt = $pdo->prepare('INSERT INTO users (name, email, password_hash, role, status) VALUES (?, ?, ?, ?, ?)');
        $stmt->execute([$clean['name'], $clean['email'], $hash, $clean['role'], $clean['status']]);

        $newId = (int) $pdo->lastInsertId();
        logActivity($pdo, $admin['id'], 'user.create', 'user', $newId);

        jsonResponse(true, ['id' => $newId], 'User created', 201);
    }

    /*
    |----------------------------------------------------------------------
    | 22. EDIT A USER (admin only)
    |----------------------------------------------------------------------
    | Used by: the Edit form on the Users page
    | Method: PATCH
    | Address: /api/users/3
    | Only the name, role and status can change. We never delete a user, we disable them
    | (because the record of their orders and activity must be kept)
    */
    if (preg_match('#^/api/users/(\d+)$#', $path, $matches) && $method === 'PATCH') {
        $admin = requireAdmin($pdo);

        $id = (int) $matches[1];

        $exists = $pdo->prepare('SELECT name, role, status FROM users WHERE id = ?');
        $exists->execute([$id]);
        $current = $exists->fetch();
        if (!$current) {
            jsonResponse(false, null, 'User not found', 404);
        }

        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        // Whatever React did not send keeps its current value
        $input = array_merge($current, is_array($input) ? $input : []);

        [$clean, $errors] = validateUser($pdo, $input, false);
        if ($errors) {
            jsonResponse(false, $errors, 'Please correct the errors below', 422);
        }

        // An admin must not demote or disable themselves, otherwise they would lock themselves out
        if ($id === (int) $admin['id'] && ($clean['role'] !== 'admin' || $clean['status'] !== 'active')) {
            jsonResponse(false, null, 'You cannot change your own role or status', 422);
        }

        $stmt = $pdo->prepare('UPDATE users SET name = ?, role = ?, status = ? WHERE id = ?');
        $stmt->execute([$clean['name'], $clean['role'], $clean['status'], $id]);

        // A status change (disable / enable) is worth its own line in the log
        $action = $clean['status'] !== $current['status'] ? 'user.status_' . $clean['status'] : 'user.update';
        logActivity($pdo, $admin['id'], $action, 'user', $id);

        jsonResponse(true, null, 'User updated');
    }

    /*
    |----------------------------------------------------------------------
    | 23. SALES REPORT
    |----------------------------------------------------------------------
    | Used by: the Reports page
    | Method: GET
    | Login: required
    | React can send (all optional):
    |   ?from=2026-01-01   from which date (default: 1 January of this year)
    |   ?to=2026-12-31     up to which date (default: today)
    |   ?group=month       add up by month or day (default: month)
    | Returns:
    |   summary   (orders, revenue, average order, number of cancelled orders)
    |   series    (sales of each month or day, for the chart)
    |   by_status (how many orders and how much money for each status)
    | Note: revenue and series do not include cancelled orders
    */
    if ($path === '/api/reports/sales' && $method === 'GET') {
        requireLogin($pdo);

        [$from, $to, $group, $errors] = reportParams();
        if ($errors) {
            jsonResponse(false, $errors, 'Please correct the errors below', 422);
        }

        $start = $from . ' 00:00:00';
        $end = $to . ' 23:59:59';

        // 1) Summary: four numbers in one query
        $stmt = $pdo->prepare("SELECT COUNT(*) AS orders_count,
                                      COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total END), 0) AS revenue,
                                      COALESCE(SUM(CASE WHEN status != 'cancelled' THEN 1 ELSE 0 END), 0) AS valid_count,
                                      COALESCE(SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END), 0) AS cancelled_count
                               FROM orders
                               WHERE created_at >= ? AND created_at <= ?");
        $stmt->execute([$start, $end]);
        $row = $stmt->fetch();

        $revenue = (float) $row['revenue'];
        $validCount = (int) $row['valid_count'];

        // 2) Series: sales of each month or day. $format comes from our own whitelist, not from the user
        $format = $group === 'day' ? '%Y-%m-%d' : '%Y-%m';
        $stmt = $pdo->prepare("SELECT DATE_FORMAT(created_at, '$format') AS period,
                                      COUNT(*) AS orders,
                                      SUM(total) AS sales
                               FROM orders
                               WHERE status != 'cancelled' AND created_at >= ? AND created_at <= ?
                               GROUP BY period
                               ORDER BY period ASC");
        $stmt->execute([$start, $end]);
        $series = array_map(function ($r) {
            return ['period' => $r['period'], 'orders' => (int) $r['orders'], 'sales' => (float) $r['sales']];
        }, $stmt->fetchAll());

        // 3) How many orders and how much money for each status
        // GROUP BY status: one row per status
        // ORDER BY orders DESC, status ASC: most orders first, and A to Z if the counts are equal
        $stmt = $pdo->prepare('SELECT status, COUNT(*) AS orders, COALESCE(SUM(total), 0) AS total
                               FROM orders
                               WHERE created_at >= ? AND created_at <= ?
                               GROUP BY status
                               ORDER BY orders DESC, status ASC');
        $stmt->execute([$start, $end]);
        $byStatus = array_map(function ($r) {
            return ['status' => $r['status'], 'orders' => (int) $r['orders'], 'total' => (float) $r['total']];
        }, $stmt->fetchAll());

        jsonResponse(true, [
            'from' => $from,
            'to' => $to,
            'group' => $group,
            'summary' => [
                'orders' => (int) $row['orders_count'],
                'revenue' => $revenue,
                'average_order' => $validCount > 0 ? round($revenue / $validCount, 2) : 0,
                'cancelled' => (int) $row['cancelled_count'],
            ],
            'series' => $series,
            'by_status' => $byStatus,
        ], 'OK');
    }

    /*
    |----------------------------------------------------------------------
    | 33. EXPORT THE SALES REPORT AS CSV
    |----------------------------------------------------------------------
    | Used by: the "Export CSV" button on the Reports page
    | Method: GET
    | Login: required
    | Same filters as the sales report: ?from=...&to=...&group=month
    | Returns: a CSV file (period, orders, sales) that opens in Excel
    | Note: this answers with a file, not with JSON. The frontend can open this
    |       address in a new tab, or fetch it with credentials and save the blob
    */
    if ($path === '/api/reports/export' && $method === 'GET') {
        requireLogin($pdo);

        [$from, $to, $group, $errors] = reportParams();
        if ($errors) {
            jsonResponse(false, $errors, 'Please correct the errors below', 422);
        }

        $format = $group === 'day' ? '%Y-%m-%d' : '%Y-%m';
        $stmt = $pdo->prepare("SELECT DATE_FORMAT(created_at, '$format') AS period,
                                      COUNT(*) AS orders,
                                      SUM(total) AS sales
                               FROM orders
                               WHERE status != 'cancelled' AND created_at >= ? AND created_at <= ?
                               GROUP BY period
                               ORDER BY period ASC");
        $stmt->execute([$from . ' 00:00:00', $to . ' 23:59:59']);

        header('Content-Type: text/csv; charset=utf-8');
        header('Content-Disposition: attachment; filename="sales-report-' . $from . '-to-' . $to . '.csv"');

        $out = fopen('php://output', 'w');
        fwrite($out, "\xEF\xBB\xBF");   // a small marker so Excel reads the file as UTF-8
        fputcsv($out, ['Period', 'Orders', 'Sales']);
        foreach ($stmt->fetchAll() as $r) {
            fputcsv($out, [$r['period'], (int) $r['orders'], (float) $r['sales']]);
        }
        fclose($out);
        exit;
    }

    /*
    |----------------------------------------------------------------------
    | 24. PROFILE: CHANGE YOUR OWN NAME
    |----------------------------------------------------------------------
    | Used by: the "Name" form on the Profile page
    | Method: PATCH
    | Login: required (admin or staff, anyone)
    | React sends: name
    | Note: the id is not in the address, it comes from the session, so a user
    | can only change their own profile, never someone else's
    */
    if ($path === '/api/profile' && $method === 'PATCH') {
        $me = requireLogin($pdo);

        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        $name = is_string($input['name'] ?? null) ? trim($input['name']) : '';

        if ($name === '') {
            jsonResponse(false, ['name' => 'Name is required'], 'Please correct the errors below', 422);
        }
        if (mb_strlen($name) > 120) {
            jsonResponse(false, ['name' => 'Name cannot be longer than 120 characters'], 'Please correct the errors below', 422);
        }

        $pdo->prepare('UPDATE users SET name = ? WHERE id = ?')->execute([$name, $me['id']]);

        logActivity($pdo, $me['id'], 'profile.update', 'user', (int) $me['id']);

        jsonResponse(true, ['name' => $name], 'Name updated');
    }

    /*
    |----------------------------------------------------------------------
    | 25. PROFILE: CHANGE YOUR PASSWORD
    |----------------------------------------------------------------------
    | Used by: the "Password" form on the Profile page
    | Method: POST
    | Login: required
    | React sends: current_password, new_password, confirm_password
    | The current password must be correct first, otherwise anyone sitting at
    | an unlocked screen could change the password
    */
    if ($path === '/api/profile/password' && $method === 'POST') {
        $me = requireLogin($pdo);

        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        $current = $input['current_password'] ?? '';
        $new = $input['new_password'] ?? '';
        $confirm = $input['confirm_password'] ?? '';

        // Get the scrambled form of the current password from the database
        $stmt = $pdo->prepare('SELECT password_hash FROM users WHERE id = ?');
        $stmt->execute([$me['id']]);
        $hash = $stmt->fetchColumn();

        $errors = [];

        if (!is_string($current) || !password_verify($current, $hash)) {
            $errors['current_password'] = 'Current password is incorrect';
        }

        if (!is_string($new) || mb_strlen($new) < 8) {
            $errors['new_password'] = 'New password must be at least 8 characters';
        } elseif (strlen($new) > 72) {
            $errors['new_password'] = 'Password cannot be longer than 72 characters';
        } elseif ($new === $current) {
            $errors['new_password'] = 'New password must be different from the current one';
        }

        if (!is_string($confirm) || $confirm !== $new) {
            $errors['confirm_password'] = 'The two passwords do not match';
        }

        if ($errors) {
            jsonResponse(false, $errors, 'Please correct the errors below', 422);
        }

        $pdo->prepare('UPDATE users SET password_hash = ? WHERE id = ?')
            ->execute([password_hash($new, PASSWORD_DEFAULT), $me['id']]);

        // A new session id: the old login ticket stops working, but this user stays logged in
        session_regenerate_id(true);

        logActivity($pdo, $me['id'], 'profile.password_change', 'user', (int) $me['id']);

        jsonResponse(true, null, 'Password changed');
    }

    /*
    |----------------------------------------------------------------------
    | 26. PENDING ORDERS COUNT
    |----------------------------------------------------------------------
    | Used by: Sidebar.jsx (the red badge next to "Orders")
    | Method: GET
    | Login: required
    | Returns: pending (how many orders are still waiting to be handled)
    */
    if ($path === '/api/orders/pending-count' && $method === 'GET') {
        requireLogin($pdo);

        // COUNT(*) with a WHERE: counts only the orders whose status is 'pending'
        $pending = $pdo->query("SELECT COUNT(*) FROM orders WHERE status = 'pending'")->fetchColumn();

        jsonResponse(true, ['pending' => (int) $pending], 'OK');
    }

    /*
    |----------------------------------------------------------------------
    | 30. ACTIVITY LOG: FULL HISTORY (admin only)
    |----------------------------------------------------------------------
    | Used by: the Activity page
    | Method: GET
    | Login: required, and the role must be admin (staff get 403)
    | React can send (all optional):
    |   ?entity_type=product   only this kind of record (product, order, user, category)
    |   ?user_id=3             only the actions of this user
    |   ?page=2
    | Returns: items (20 log lines), total, page, pages
    */
    if ($path === '/api/activity' && $method === 'GET') {
        requireAdmin($pdo);

        $page = max(1, (int) ($_GET['page'] ?? 1));
        $limit = 20;
        $offset = ($page - 1) * $limit;

        $where = [];
        $params = [];

        // Only plain lowercase words are accepted (like "product"), anything else is ignored
        $entityType = $_GET['entity_type'] ?? '';
        if (is_string($entityType) && preg_match('/^[a-z_]{1,40}$/', $entityType)) {
            $where[] = 'a.entity_type = ?';
            $params[] = $entityType;
        }

        $userFilter = (int) ($_GET['user_id'] ?? 0);
        if ($userFilter > 0) {
            $where[] = 'a.user_id = ?';
            $params[] = $userFilter;
        }

        $whereSql = $where ? 'WHERE ' . implode(' AND ', $where) : '';

        $count = $pdo->prepare("SELECT COUNT(*) FROM activity_logs a $whereSql");
        $count->execute($params);
        $total = (int) $count->fetchColumn();

        $stmt = $pdo->prepare("SELECT a.id, a.user_id, u.name AS user_name, a.action, a.entity_type, a.entity_id, a.created_at
                               FROM activity_logs a
                               LEFT JOIN users u ON u.id = a.user_id
                               $whereSql
                               ORDER BY a.created_at DESC, a.id DESC
                               LIMIT $limit OFFSET $offset");
        $stmt->execute($params);

        jsonResponse(true, [
            'items' => $stmt->fetchAll(),
            'total' => $total,
            'page' => $page,
            'pages' => (int) ceil($total / $limit),
        ], 'OK');
    }

    /*
    |----------------------------------------------------------------------
    | 31. SETTINGS: READ
    |----------------------------------------------------------------------
    | Used by: the Settings page (and anywhere that shows the company name or currency)
    | Method: GET
    | Login: required (admin or staff)
    | Returns: company_name, currency, default_period
    */
    if ($path === '/api/settings' && $method === 'GET') {
        requireLogin($pdo);

        jsonResponse(true, getSettings($pdo), 'OK');
    }

    /*
    |----------------------------------------------------------------------
    | 32. SETTINGS: SAVE (admin only)
    |----------------------------------------------------------------------
    | Used by: the Settings page "Save" button
    | Method: PATCH
    | Login: required, and the role must be admin (staff get 403)
    | React sends: any of company_name, currency, default_period
    */
    if ($path === '/api/settings' && $method === 'PATCH') {
        $admin = requireAdmin($pdo);

        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        [$clean, $errors] = validateSettings(is_array($input) ? $input : []);

        if ($errors) {
            jsonResponse(false, $errors, 'Please correct the errors below', 422);
        }
        if (!$clean) {
            jsonResponse(false, null, 'Nothing to update', 422);
        }

        // ON DUPLICATE KEY UPDATE: if the setting exists, change it, otherwise add it
        $stmt = $pdo->prepare('INSERT INTO settings (setting_key, setting_value) VALUES (?, ?)
                               ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)');
        foreach ($clean as $key => $value) {
            $stmt->execute([$key, $value]);
        }

        logActivity($pdo, $admin['id'], 'settings.update', 'settings', null);

        jsonResponse(true, getSettings($pdo), 'Settings saved');
    }

    /*
|----------------------------------------------------------------------
| 34. GLOBAL SEARCH (top bar search box)
|----------------------------------------------------------------------
| Used by: GlobalSearch.jsx
| Method: GET   Login: required
| React sends: ?q=led   (at least 2 characters)
| Returns: products, orders, categories (and users, admin only), 5 each
*/
    if ($path === '/api/search' && $method === 'GET') {
        $me = requireLogin($pdo);

        $q = is_string($_GET['q'] ?? null) ? trim($_GET['q']) : '';
        $result = ['products' => [], 'orders' => [], 'categories' => [], 'users' => []];

        if (mb_strlen($q) >= 2 && mb_strlen($q) <= 60) {
            $like = '%' . $q . '%';

            $stmt = $pdo->prepare('SELECT id, name, sku FROM products WHERE name LIKE ? OR sku LIKE ? ORDER BY name ASC LIMIT 5');
            $stmt->execute([$like, $like]);
            $result['products'] = $stmt->fetchAll();

            $stmt = $pdo->prepare('SELECT id, order_number, customer_name FROM orders
                                   WHERE order_number LIKE ? OR customer_name LIKE ?
                                   ORDER BY created_at DESC, id DESC LIMIT 5');
            $stmt->execute([$like, $like]);
            $result['orders'] = $stmt->fetchAll();

            $stmt = $pdo->prepare('SELECT id, name FROM categories WHERE name LIKE ? ORDER BY name ASC LIMIT 5');
            $stmt->execute([$like]);
            $result['categories'] = $stmt->fetchAll();

            // Users are private: only an admin can find them
            if ($me['role'] === 'admin') {
                $stmt = $pdo->prepare('SELECT id, name, email FROM users WHERE name LIKE ? OR email LIKE ? ORDER BY name ASC LIMIT 5');
                $stmt->execute([$like, $like]);
                $result['users'] = $stmt->fetchAll();
            }
        }

        jsonResponse(true, $result, 'OK');
    }

    /*
    |----------------------------------------------------------------------
    | 35. NOTIFICATIONS (the bell in the top bar)
    |----------------------------------------------------------------------
    | Used by: NotificationBell.jsx
    | Method: GET   Login: required
    | Returns: count (badge number), pending_orders (latest 5), low_stock (5 lowest)
    */
    if ($path === '/api/notifications' && $method === 'GET') {
        requireLogin($pdo);

        $lowLimit = 5;   // a product with this much stock or less is "low"

        $pendingCount = (int) $pdo->query("SELECT COUNT(*) FROM orders WHERE status = 'pending'")->fetchColumn();
        $pending = $pdo->query("SELECT id, order_number, customer_name, total, created_at
                                FROM orders WHERE status = 'pending'
                                ORDER BY created_at DESC, id DESC LIMIT 5")->fetchAll();

        $lowCount = (int) $pdo->query("SELECT COUNT(*) FROM products WHERE status = 'active' AND stock <= $lowLimit")->fetchColumn();
        $low = $pdo->query("SELECT id, name, sku, stock FROM products
                            WHERE status = 'active' AND stock <= $lowLimit
                            ORDER BY stock ASC, id ASC LIMIT 5")->fetchAll();

        jsonResponse(true, [
            'count' => $pendingCount + $lowCount,
            'pending_count' => $pendingCount,
            'low_stock_count' => $lowCount,
            'pending_orders' => $pending,
            'low_stock' => $low,
        ], 'OK');
    }

    // If none of the routes above matched, we end up here
    jsonResponse(false, null, 'Route not found', 404);
} catch (Throwable $e) {
    // The real error goes only to the server log, React only gets "Server error"
    error_log($e->getMessage());
    jsonResponse(false, null, 'Server error', 500);
}