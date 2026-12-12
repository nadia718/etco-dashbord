<?php
/*
|--------------------------------------------------------------------------
| index.php: API ka darwaza (reception)
|--------------------------------------------------------------------------
| React ki har request pehle yahin aati hai. Yeh dekhti hai ke raasta (path)
| aur tareeqa (method) kya hai, phir neeche wale sahi blok ko chalati hai.
|
| API LIST (kaunsi API kis component ke liye hai):
|
|  1. GET    /api/health                   -> Koi component nahi. Sirf jaanch ke liye
|  2. POST   /api/auth/login               -> frontend/app/login/page.js
|  3. GET    /api/auth/me                  -> AuthGuard.jsx aur Topbar.jsx
|  4. POST   /api/auth/logout              -> Sidebar.jsx (Logout button)
|  5. GET    /api/dashboard/summary        -> DashboardStats.jsx (upar ke 4 cards)
|  6. GET    /api/dashboard/recent-orders  -> RecentOrders.jsx
|  7. GET    /api/dashboard/top-products   -> TopProducts.jsx
|  8. GET    /api/dashboard/sales-overview -> SalesChart.jsx
|  9. GET    /api/products                 -> Products page (search, page, sort)
| 10. GET    /api/categories               -> Categories page ki list aur Products form ka dropdown
| 11. POST   /api/products                 -> Products page ka Add form
| 12. PUT    /api/products/{id}            -> Products page ka Edit form
| 13. DELETE /api/products/{id}            -> Products page ka Delete button
| 14. POST   /api/categories               -> Categories page ka Add form
| 15. PUT    /api/categories/{id}          -> Categories page ka Edit form
| 16. DELETE /api/categories/{id}          -> Categories page ka Delete button
*/

// Login yaad rakhne wali cookie ki settings.
// httponly: browser ka JavaScript is cookie ko parh nahi sakta (hifazat)
session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax']);
session_start();

// CORS: Next.js (port 3000) ko is API (port 8000) se baat karne ki ijazat
header('Access-Control-Allow-Origin: http://localhost:3000');
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');

// Browser asal request se pehle OPTIONS bhej kar poochta hai "kya main aa sakta hoon?"
// Hum header se ijazat de chuke hain, is liye bas "theek hai" keh kar ruk jate hain
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// Doosri files ka code yahan le aao
require __DIR__ . '/../config/database.php';   // getConnection(): database se rabta
require __DIR__ . '/../helpers/response.php';  // jsonResponse(): jawab ki standard shakal

// $path = raasta (jaise /api/auth/login), $method = tareeqa (GET, POST wagera)
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$method = $_SERVER['REQUEST_METHOD'];


// Chowkidar: login na ho to wahin 401 de kar ruk jata hai (neeche ka code nahi chalta)
// Pehle yeh 3 lines har route mein likhi thin, ab sirf requireLogin(); likhna kaafi hai
function requireLogin()
{
    if (empty($_SESSION['user_id'])) {
        jsonResponse(false, null, 'Login zaroori hai', 401);
    }
}

// Product ki jaanch: sahi hai to saaf maloomat, warna ghaltiyan wapas deta hai
// $ignoreId: edit mein is product ka apna SKU "dohra" na samjha jaye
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
        $errors['name'] = 'Name zaroori hai';
    } elseif (mb_strlen($name) > 160) {
        $errors['name'] = 'Name 160 harf se zyada nahi ho sakta';
    }
    if ($sku === '') {
        $errors['sku'] = 'SKU zaroori hai';
    } elseif (mb_strlen($sku) > 60) {
        $errors['sku'] = 'SKU 60 harf se zyada nahi ho sakta';
    }
    if (!is_numeric($price) || $price < 0 || $price >= 100000000) {
        $errors['price'] = 'Price 0 se 99,999,999 ke darmiyan sahi number hona chahiye';
    }

    // Stock: poora number, minus nahi. (int) $stock != $stock se 10.5 jaisa number pakra jata hai
    if (!is_numeric($stock) || (int) $stock != $stock || $stock < 0 || $stock > 1000000) {
        $errors['stock'] = 'Stock 0 se 1,000,000 ke darmiyan poora number hona chahiye';
    }

    // Status sirf wahi ho sakta hai jo database ke ENUM mein likha hai
    if (!in_array($status, ['active', 'inactive'], true)) {
        $errors['status'] = 'Status active ya inactive hona chahiye';
    }

    $check = $pdo->prepare('SELECT id FROM categories WHERE id = ?');
    $check->execute([$categoryId]);
    if (!$check->fetch()) {
        $errors['category_id'] = 'Category chunein';
    }

    if ($sku !== '') {
        $check = $pdo->prepare('SELECT id FROM products WHERE sku = ? AND id != ?');
        $check->execute([$sku, $ignoreId]);
        if ($check->fetch()) {
            $errors['sku'] = 'Yeh SKU pehle se maujood hai';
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

// Slug: naam ka web ke liye saaf roop. "Lights & Sound!" se "lights-sound" banta hai
function makeSlug($text)
{
    $slug = strtolower(trim($text));
    $slug = preg_replace('/[^a-z0-9]+/', '-', $slug);   // harf/number ke ilawa sab cheez ko - bana do
    return trim($slug, '-');                            // shuru aur aakhir ke - hata do
}

// Category ki jaanch: sahi hai to saaf maloomat, warna ghaltiyan wapas deta hai
// $ignoreId: edit mein is category ka apna naam "dohra" na samjha jaye
function validateCategory($pdo, $input, $ignoreId = 0)
{
    $name = trim($input['name'] ?? '');
    $description = trim($input['description'] ?? '');
    $slug = makeSlug($name);

    $errors = [];
    if ($name === '') {
        $errors['name'] = 'Name zaroori hai';
    } elseif (mb_strlen($name) > 120) {
        $errors['name'] = 'Name 120 harf se zyada nahi ho sakta';
    } elseif ($slug === '') {
        $errors['name'] = 'Name mein kam az kam ek english harf ya number hona chahiye';
    } else {
        // Slug unique hona chahiye, warna do categories ka ek hi address ban jayega
        $check = $pdo->prepare('SELECT id FROM categories WHERE slug = ? AND id != ?');
        $check->execute([$slug, $ignoreId]);
        if ($check->fetch()) {
            $errors['name'] = 'Is naam ki category pehle se maujood hai';
        }
    }
    if (mb_strlen($description) > 500) {
        $errors['description'] = 'Description 500 harf se zyada nahi ho sakti';
    }

    $clean = [
        'name' => $name,
        'slug' => $slug,
        'description' => $description,
    ];

    return [$clean, $errors];
}

try {
    $pdo = getConnection();

    /*
    |----------------------------------------------------------------------
    | 1. HEALTH CHECK
    |----------------------------------------------------------------------
    | Kis ke liye: koi component nahi. Browser mein kholein aur dekhein ke
    |              PHP aur database dono chal rahe hain.
    | Login: nahi chahiye
    | Wapas deta hai: sirf message "Database connected"
    */
    if ($path === '/api/health') {
        jsonResponse(true, null, 'Database connected');
    }

    /*
    |----------------------------------------------------------------------
    | 2. LOGIN
    |----------------------------------------------------------------------
    | Kis ke liye: frontend/app/login/page.js (Sign in ka button)
    | Method: POST (React email aur password bhejta hai)
    | Kaam: password check kar ke session (login ki yaaddasht) shuru karta hai
    | Wapas deta hai: user ki id, name, email, role (password_hash nahi)
    */
    if ($path === '/api/auth/login' && $method === 'POST') {
        // React ka bheja hua JSON text parh kar PHP ki array bana lo
        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        $email = trim($input['email'] ?? '');
        $password = $input['password'] ?? '';

        // Server ki taraf ki jaanch: email ya password khali ho to 422
        if ($email === '' || $password === '') {
            jsonResponse(false, null, 'Email aur password zaroori hain', 422);
        }

        // Is email wala user database se dhoondo (? ki jagah email aati hai)
        $stmt = $pdo->prepare('SELECT id, name, email, password_hash, role, status FROM users WHERE email = ?');
        $stmt->execute([$email]);
        $user = $stmt->fetch();

        // User na mile, password galat ho, ya user disabled ho: sab ka ek hi jawab
        if (!$user || !password_verify($password, $user['password_hash']) || $user['status'] !== 'active') {
            jsonResponse(false, null, 'Email ya password galat hai', 401);
        }

        // Naya session number bana kar user ki pehchaan session mein rakh do
        session_regenerate_id(true);
        $_SESSION['user_id'] = $user['id'];
        $_SESSION['role'] = $user['role'];

        jsonResponse(true, [
            'id' => $user['id'],
            'name' => $user['name'],
            'email' => $user['email'],
            'role' => $user['role'],
        ], 'Login kamyab');
    }

    /*
    |----------------------------------------------------------------------
    | 3. ME (abhi kaun login hai?)
    |----------------------------------------------------------------------
    | Kis ke liye: AuthGuard.jsx (login hai ya nahi, 401 par login page bhejta hai)
    |              Topbar.jsx (admin ka naam aur role dikhane ke liye)
    | Method: GET
    | Login: chahiye
    | Wapas deta hai: user ki id, name, email, role
    */
    if ($path === '/api/auth/me' && $method === 'GET') {
        requireLogin();

        // Database se dobara nikalte hain, taake disabled user foran bahar ho jaye
        $stmt = $pdo->prepare('SELECT id, name, email, role FROM users WHERE id = ? AND status = ?');
        $stmt->execute([$_SESSION['user_id'], 'active']);
        $user = $stmt->fetch();

        if (!$user) {
            jsonResponse(false, null, 'Login zaroori hai', 401);
        }

        jsonResponse(true, $user, 'OK');
    }

    /*
    |----------------------------------------------------------------------
    | 4. LOGOUT
    |----------------------------------------------------------------------
    | Kis ke liye: Sidebar.jsx (Logout button)
    | Method: POST
    | Kaam: session khatam kar deta hai, ab login ki parchi bekaar hai
    | Wapas deta hai: sirf message "Logout kamyab"
    */
    if ($path === '/api/auth/logout' && $method === 'POST') {
        $_SESSION = [];
        session_destroy();
        jsonResponse(true, null, 'Logout kamyab');
    }

    /*
    |----------------------------------------------------------------------
    | 5. DASHBOARD SUMMARY (upar ke 4 cards)
    |----------------------------------------------------------------------
    | Kis ke liye: DashboardStats.jsx
    | Method: GET
    | Login: chahiye
    | Wapas deta hai: orders, products, revenue, customers (chaar number)
    | Note: revenue mein cancelled orders shamil nahi
    */
    if ($path === '/api/dashboard/summary' && $method === 'GET') {
        requireLogin();

        // fetchColumn(): query ka sirf ek akela number nikalta hai
        $orders = $pdo->query('SELECT COUNT(*) FROM orders')->fetchColumn();
        $products = $pdo->query('SELECT COUNT(*) FROM products')->fetchColumn();
        $revenue = $pdo->query("SELECT SUM(total) FROM orders WHERE status != 'cancelled'")->fetchColumn();
        $customers = $pdo->query('SELECT COUNT(DISTINCT customer_name) FROM orders')->fetchColumn();

        // (int) aur (float): MySQL ke text number ko asli number bana do
        jsonResponse(true, [
            'orders' => (int) $orders,
            'products' => (int) $products,
            'revenue' => (float) $revenue,
            'customers' => (int) $customers,
        ], 'OK');
    }

    /*
    |----------------------------------------------------------------------
    | 6. RECENT ORDERS
    |----------------------------------------------------------------------
    | Kis ke liye: RecentOrders.jsx (Recent Orders wala card)
    | Method: GET
    | Login: chahiye
    | Wapas deta hai: sab se naye 5 orders (order_number, customer_name,
    |                 total, status, created_at)
    */
    if ($path === '/api/dashboard/recent-orders' && $method === 'GET') {
        requireLogin();

        // ORDER BY created_at DESC: naye pehle
        // id DESC: agar do orders ka waqt ek ho to bhi tarteeb hamesha ek jaisi rahe
        // LIMIT 5: sirf paanch
        $stmt = $pdo->query('SELECT id, order_number, customer_name, total, status, created_at FROM orders ORDER BY created_at DESC, id DESC LIMIT 5');
        jsonResponse(true, $stmt->fetchAll(), 'OK');
    }

    /*
    |----------------------------------------------------------------------
    | 7. TOP PRODUCTS
    |----------------------------------------------------------------------
    | Kis ke liye: TopProducts.jsx (Top Products wala card)
    | Method: GET
    | Login: chahiye
    | Wapas deta hai: sab se zyada bikne wale 4 products (name aur sold)
    | Note: cancelled orders ki quantity shamil nahi
    */
    if ($path === '/api/dashboard/top-products' && $method === 'GET') {
        requireLogin();

        // JOIN: order_items ke product_id se products ka naam jor lete hain
        // LEFT JOIN orders ki shart mein cancelled order ka o.id NULL ban jata hai,
        // is liye CASE sirf unhi items ko ginta hai jin ka order cancelled nahi
        // GROUP BY: har product ka ek group, SUM: us ke bike hue pieces jod do
        // COALESCE: sale na ho to NULL ki jagah 0
        // ORDER BY sold DESC, p.name ASC: zyada sale pehle, barabar ho to naam ke hisaab se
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
    | 8. SALES OVERVIEW (mahine ke hisaab se sale)
    |----------------------------------------------------------------------
    | Kis ke liye: SalesChart.jsx (chart)
    | Method: GET
    | Login: chahiye
    | Wapas deta hai: is saal ke 12 mahine, har mahine ki sale (cancelled ke baghair)
    */
    if ($path === '/api/dashboard/sales-overview' && $method === 'GET') {
        requireLogin();

        // Har mahine ka total: jaise [12 => 5550, 11 => 2400, ...]
        $sql = "SELECT MONTH(created_at) AS month, SUM(total) AS total
                FROM orders
                WHERE status != 'cancelled' AND YEAR(created_at) = YEAR(CURDATE())
                GROUP BY MONTH(created_at)";
        $totals = $pdo->query($sql)->fetchAll(PDO::FETCH_KEY_PAIR);

        // 12 mahine ki list banao. Jis mahine mein sale nahi, wahan 0
        $names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        $data = [];
        foreach ($names as $index => $name) {
            $data[] = ['month' => $name, 'sales' => (float) ($totals[$index + 1] ?? 0)];
        }

        jsonResponse(true, $data, 'OK');
    }

    /*
    |----------------------------------------------------------------------
    | 9. PRODUCTS LIST
    |----------------------------------------------------------------------
    | Kis ke liye: Products page
    | Method: GET
    | Login: chahiye
    | React bhej sakta hai: ?search=led&page=2&sort=price_low
    |   sort ki qeematein: newest, name, price_low, price_high, stock_low
    | Wapas deta hai: items (10 products), total, page, pages
    */
    if ($path === '/api/products' && $method === 'GET') {
        requireLogin();

        // Address ke ?search=...&page=... wali cheezein $_GET mein hoti hain
        // is_string: koi ?search[]=x bhej de to trim() error na de
        $search = is_string($_GET['search'] ?? null) ? trim($_GET['search']) : '';
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $limit = 10;
        $offset = ($page - 1) * $limit;
        $like = '%' . $search . '%';

        // User sirf in naamon mein se chun sakta hai, asal SQL hamari apni hai
        // (ORDER BY ke saath ? istemal nahi ho sakta, is liye seedha user ka text kabhi nahi lete)
        $sortable = [
            'newest' => 'p.id DESC',
            'name' => 'p.name ASC',
            'price_low' => 'p.price ASC',
            'price_high' => 'p.price DESC',
            'stock_low' => 'p.stock ASC',
        ];
        $sortKey = $_GET['sort'] ?? 'newest';
        if (!is_string($sortKey) || !isset($sortable[$sortKey])) {
            $sortKey = 'newest';   // ulta seedha naam aaye to chup chaap default
        }
        $orderBy = $sortable[$sortKey];

        // Pehle gino ke is search par kul kitne products hain
        $count = $pdo->prepare('SELECT COUNT(*) FROM products WHERE name LIKE ? OR sku LIKE ?');
        $count->execute([$like, $like]);
        $total = (int) $count->fetchColumn();

        // Phir sirf ek page jitne products lao (limit aur offset number hain, safe)
        // p.id DESC aakhir mein: barabar qeemat wale products ki tarteeb hamesha ek jaisi rahe
        $stmt = $pdo->prepare("SELECT p.id, p.category_id, p.name, p.sku, p.price, p.stock, p.status, c.name AS category
                               FROM products p
                               JOIN categories c ON c.id = p.category_id
                               WHERE p.name LIKE ? OR p.sku LIKE ?
                               ORDER BY $orderBy, p.id DESC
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
    | 10. CATEGORIES LIST
    |----------------------------------------------------------------------
    | Kis ke liye: Categories page ki table, aur Products page ka category dropdown
    | Method: GET
    | Login: chahiye
    | Wapas deta hai: sab categories (id, name, slug, description, created_at)
    |                 aur products_count (is category mein kitne products hain)
    */
    if ($path === '/api/categories' && $method === 'GET') {
        requireLogin();

        // LEFT JOIN: jis category mein koi product nahi, wo bhi list mein aaye (count 0 ke saath)
        // COUNT(p.id): sirf asli products ginta hai
        $stmt = $pdo->query('SELECT c.id, c.name, c.slug, c.description, c.created_at, COUNT(p.id) AS products_count
                             FROM categories c
                             LEFT JOIN products p ON p.category_id = c.id
                             GROUP BY c.id, c.name, c.slug, c.description, c.created_at
                             ORDER BY c.name ASC');

        // MySQL count ko text bhejta hai, hum usay asli number bana dete hain
        $rows = array_map(function ($row) {
            $row['products_count'] = (int) $row['products_count'];
            return $row;
        }, $stmt->fetchAll());

        jsonResponse(true, $rows, 'OK');
    }

    /*
    |----------------------------------------------------------------------
    | 11. NAYA PRODUCT BANANA
    |----------------------------------------------------------------------
    | Kis ke liye: Products page ka "Add Product" form
    | Method: POST
    | Login: chahiye
    | React bhejta hai: name, sku, category_id, price, stock, status
    | Wapas deta hai: naye product ki id. Ghalti ho to har field ki ghalti
    */
    if ($path === '/api/products' && $method === 'POST') {
        requireLogin();

        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        [$clean, $errors] = validateProduct($pdo, $input);

        if ($errors) {
            jsonResponse(false, $errors, 'Maloomat theek nahi hain', 422);
        }

        $stmt = $pdo->prepare('INSERT INTO products (category_id, name, sku, price, stock, status) VALUES (?, ?, ?, ?, ?, ?)');
        $stmt->execute([$clean['category_id'], $clean['name'], $clean['sku'], $clean['price'], $clean['stock'], $clean['status']]);

        jsonResponse(true, ['id' => (int) $pdo->lastInsertId()], 'Product ban gaya', 201);
    }

    /*
    |----------------------------------------------------------------------
    | 12. PRODUCT EDIT KARNA
    |----------------------------------------------------------------------
    | Kis ke liye: Products page ka Edit form
    | Method: PUT
    | Login: chahiye
    | Address mein id hoti hai: /api/products/5
    */
    if (preg_match('#^/api/products/(\d+)$#', $path, $matches) && $method === 'PUT') {
        requireLogin();

        $id = (int) $matches[1];

        $exists = $pdo->prepare('SELECT id FROM products WHERE id = ?');
        $exists->execute([$id]);
        if (!$exists->fetch()) {
            jsonResponse(false, null, 'Product nahi mila', 404);
        }

        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        [$clean, $errors] = validateProduct($pdo, $input, $id);

        if ($errors) {
            jsonResponse(false, $errors, 'Maloomat theek nahi hain', 422);
        }

        $stmt = $pdo->prepare('UPDATE products SET category_id = ?, name = ?, sku = ?, price = ?, stock = ?, status = ? WHERE id = ?');
        $stmt->execute([$clean['category_id'], $clean['name'], $clean['sku'], $clean['price'], $clean['stock'], $clean['status'], $id]);

        jsonResponse(true, null, 'Product update ho gaya');
    }

    /*
    |----------------------------------------------------------------------
    | 13. PRODUCT DELETE KARNA
    |----------------------------------------------------------------------
    | Kis ke liye: Products page ka Delete button
    | Method: DELETE
    | Login: chahiye
    | Jis product ke orders ban chuke hon, woh delete nahi hota
    */
    if (preg_match('#^/api/products/(\d+)$#', $path, $matches) && $method === 'DELETE') {
        requireLogin();

        $id = (int) $matches[1];

        $exists = $pdo->prepare('SELECT id FROM products WHERE id = ?');
        $exists->execute([$id]);
        if (!$exists->fetch()) {
            jsonResponse(false, null, 'Product nahi mila', 404);
        }

        $used = $pdo->prepare('SELECT COUNT(*) FROM order_items WHERE product_id = ?');
        $used->execute([$id]);
        if ((int) $used->fetchColumn() > 0) {
            jsonResponse(false, null, 'Is product ke orders maujood hain, isay delete nahi kar sakte. Isay Inactive kar dein.', 409);
        }

        $pdo->prepare('DELETE FROM products WHERE id = ?')->execute([$id]);
        jsonResponse(true, null, 'Product delete ho gaya');
    }

    /*
    |----------------------------------------------------------------------
    | 14. NAYI CATEGORY BANANA
    |----------------------------------------------------------------------
    | Kis ke liye: Categories page ka "Add Category" form
    | Method: POST
    | Login: chahiye
    | React bhejta hai: name, description
    | Wapas deta hai: nayi category ki id. Ghalti ho to har field ki ghalti
    */
    if ($path === '/api/categories' && $method === 'POST') {
        requireLogin();

        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        [$clean, $errors] = validateCategory($pdo, $input);

        if ($errors) {
            jsonResponse(false, $errors, 'Maloomat theek nahi hain', 422);
        }

        $stmt = $pdo->prepare('INSERT INTO categories (name, slug, description) VALUES (?, ?, ?)');
        $stmt->execute([$clean['name'], $clean['slug'], $clean['description']]);

        jsonResponse(true, ['id' => (int) $pdo->lastInsertId()], 'Category ban gayi', 201);
    }

    /*
    |----------------------------------------------------------------------
    | 15. CATEGORY EDIT KARNA
    |----------------------------------------------------------------------
    | Kis ke liye: Categories page ka Edit form
    | Method: PUT
    | Login: chahiye
    | Address mein id hoti hai: /api/categories/3
    */
    if (preg_match('#^/api/categories/(\d+)$#', $path, $matches) && $method === 'PUT') {
        requireLogin();

        $id = (int) $matches[1];

        $exists = $pdo->prepare('SELECT id FROM categories WHERE id = ?');
        $exists->execute([$id]);
        if (!$exists->fetch()) {
            jsonResponse(false, null, 'Category nahi mili', 404);
        }

        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        [$clean, $errors] = validateCategory($pdo, $input, $id);

        if ($errors) {
            jsonResponse(false, $errors, 'Maloomat theek nahi hain', 422);
        }

        $stmt = $pdo->prepare('UPDATE categories SET name = ?, slug = ?, description = ? WHERE id = ?');
        $stmt->execute([$clean['name'], $clean['slug'], $clean['description'], $id]);

        jsonResponse(true, null, 'Category update ho gayi');
    }

    /*
    |----------------------------------------------------------------------
    | 16. CATEGORY DELETE KARNA
    |----------------------------------------------------------------------
    | Kis ke liye: Categories page ka Delete button
    | Method: DELETE
    | Login: chahiye
    | Jis category mein products hon, woh delete nahi hoti
    */
    if (preg_match('#^/api/categories/(\d+)$#', $path, $matches) && $method === 'DELETE') {
        requireLogin();

        $id = (int) $matches[1];

        $exists = $pdo->prepare('SELECT id FROM categories WHERE id = ?');
        $exists->execute([$id]);
        if (!$exists->fetch()) {
            jsonResponse(false, null, 'Category nahi mili', 404);
        }

        $used = $pdo->prepare('SELECT COUNT(*) FROM products WHERE category_id = ?');
        $used->execute([$id]);
        $count = (int) $used->fetchColumn();
        if ($count > 0) {
            jsonResponse(false, null, "Is category mein $count products hain. Pehle unhein doosri category mein bhejein, phir delete karein.", 409);
        }

        $pdo->prepare('DELETE FROM categories WHERE id = ?')->execute([$id]);
        jsonResponse(true, null, 'Category delete ho gayi');
    }

    // Upar ka koi bhi raasta match na hua to yahan pohnchte hain
    jsonResponse(false, null, 'Route not found', 404);
} catch (Throwable $e) {
    // Asal ghalti sirf server ki diary (log) mein, React ko sirf "Server error"
    error_log($e->getMessage());
    jsonResponse(false, null, 'Server error', 500);
}