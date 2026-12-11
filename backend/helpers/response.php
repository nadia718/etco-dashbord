<?php
function jsonResponse($success, $data = null, $message = '', $code = 200)
{
    http_response_code($code);
    header('Content-Type: application/json');
    echo json_encode([
        'success' => $success,
        'data' => $data,
        'message' => $message,
    ]);
    exit;
}