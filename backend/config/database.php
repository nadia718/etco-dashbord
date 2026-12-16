<?php
/*
|--------------------------------------------------------------------------
| database.php: opens the connection to the database
|--------------------------------------------------------------------------
| The values come from environment variables (see backend/.env.example).
| If a variable is missing, the default below is used. The defaults match a
| fresh XAMPP installation, so local development works without any setup.
| On a live server, always set real values and use a dedicated database user,
| never "root" with an empty password.
*/

require_once __DIR__ . '/env.php';

function getConnection()
{
    $host = getenv('DB_HOST') ?: '127.0.0.1';
    $port = getenv('DB_PORT') ?: '3306';
    $name = getenv('DB_NAME') ?: 'etco_dashboard';
    $user = getenv('DB_USER') ?: 'root';
    $pass = getenv('DB_PASS') !== false ? getenv('DB_PASS') : '';

    return new PDO("mysql:host=$host;port=$port;dbname=$name;charset=utf8mb4", $user, $pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,        // when something goes wrong, throw an error
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,   // give rows with column names
    ]);
}