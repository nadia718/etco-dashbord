<?php
function getConnection()
{
    $host = '127.0.0.1';
    $db = 'etco_dashboard';
    $user = 'root';
    $pass = 'yahan_apna_password';   // asli password sirf database.php mein rahega

    return new PDO("mysql:host=$host;dbname=$db;charset=utf8mb4", $user, $pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
}