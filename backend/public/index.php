<?php
session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax']);
session_start();

// Next.js (port 3000) ko is API se baat karne ki ijazat
header('Access-Control-Allow-Origin: http://localhost:3000');
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

require __DIR__ . '/../config/database.php';
require __DIR__ . '/../helpers/response.php';

$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$method = $_SERVER['REQUEST_METHOD'];

try {
    $pdo = getConnection();

    if ($path === '/api/health') {
        jsonResponse(true, null, 'Database connected');
    }

    if ($path === '/api/auth/login' && $method === 'POST') {
        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        $email = trim($input['email'] ?? '');
        $password = $input['password'] ?? '';

        if ($email === '' || $password === '') {
            jsonResponse(false, null, 'Email aur password zaroori hain', 422);
        }

        $stmt = $pdo->prepare('SELECT id, name, email, password_hash, role, status FROM users WHERE email = ?');
        $stmt->execute([$email]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, $user['password_hash']) || $user['status'] !== 'active') {
            jsonResponse(false, null, 'Email ya password galat hai', 401);
        }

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

    if ($path === '/api/auth/me' && $method === 'GET') {
        if (empty($_SESSION['user_id'])) {
            jsonResponse(false, null, 'Login zaroori hai', 401);
        }

        $stmt = $pdo->prepare('SELECT id, name, email, role FROM users WHERE id = ? AND status = ?');
        $stmt->execute([$_SESSION['user_id'], 'active']);
        $user = $stmt->fetch();

        if (!$user) {
            jsonResponse(false, null, 'Login zaroori hai', 401);
        }

        jsonResponse(true, $user, 'OK');
    }

    if ($path === '/api/auth/logout' && $method === 'POST') {
        $_SESSION = [];
        session_destroy();
        jsonResponse(true, null, 'Logout kamyab');
    }

    jsonResponse(false, null, 'Route not found', 404);
} catch (Exception $e) {
    error_log($e->getMessage());
    jsonResponse(false, null, 'Server error', 500);
}