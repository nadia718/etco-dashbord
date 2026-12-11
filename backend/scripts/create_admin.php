<?php
require __DIR__ . '/../config/database.php';

$name = 'Admin';
$email = 'admin@etco.com';
$password = 'Admin@12345';   // sirf local testing ke liye, baad mein badal denge

$pdo = getConnection();

// pehle dekho ke ye email pehle se maujood to nahi
$check = $pdo->prepare('SELECT id FROM users WHERE email = ?');
$check->execute([$email]);

if ($check->fetch()) {
    echo "Admin pehle se maujood hai\n";
    exit;
}

$hash = password_hash($password, PASSWORD_DEFAULT);

$stmt = $pdo->prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)');
$stmt->execute([$name, $email, $hash, 'admin']);

echo "Admin ban gaya\n";