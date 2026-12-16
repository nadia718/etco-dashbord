<?php
/*
|--------------------------------------------------------------------------
| create_admin.php: creates the FIRST admin user (command line only)
|--------------------------------------------------------------------------
| Run it from the backend folder:
|
|   php scripts/create_admin.php "Full Name" admin@example.com
|
| The password is asked for on the screen (or read from the ADMIN_PASSWORD
| environment variable), so it is never written inside a file that goes to Git.
| After the first login, change the password on the Profile page.
*/

// This script must never run from a web browser
if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require __DIR__ . '/../config/database.php';

$name = trim($argv[1] ?? '');
$email = trim($argv[2] ?? '');

if ($name === '' || mb_strlen($name) > 120 || !filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 160) {
    fwrite(STDERR, "Usage: php scripts/create_admin.php \"Full Name\" admin@example.com\n");
    exit(1);
}

$password = getenv('ADMIN_PASSWORD');
if ($password === false || $password === '') {
    echo "Password (at least 8 characters; what you type is visible): ";
    $password = trim((string) fgets(STDIN));
}

if (mb_strlen($password) < 8 || strlen($password) > 72) {
    fwrite(STDERR, "The password must be between 8 and 72 characters.\n");
    exit(1);
}

$pdo = getConnection();

// Do not create the same email twice
$check = $pdo->prepare('SELECT id FROM users WHERE email = ?');
$check->execute([$email]);
if ($check->fetch()) {
    echo "A user with this email already exists. Nothing was changed.\n";
    exit(0);
}

$stmt = $pdo->prepare("INSERT INTO users (name, email, password_hash, role, status) VALUES (?, ?, ?, 'admin', 'active')");
$stmt->execute([$name, $email, password_hash($password, PASSWORD_DEFAULT)]);

echo "Admin created: $email\n";