<?php
/*
|--------------------------------------------------------------------------
| env.php: loads backend/.env into environment variables
|--------------------------------------------------------------------------
| Secrets (database password, allowed website address) must not be written
| inside the code. They live in backend/.env, which is never uploaded to Git.
|
| Rules:
|  - A real server environment variable always wins over the .env file.
|  - Lines starting with # are comments.
|  - Format:  KEY=value   (quotes around the value are optional)
*/

$envFile = __DIR__ . '/../.env';

if (is_file($envFile)) {
    $lines = file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [];

    foreach ($lines as $line) {
        $line = trim($line);

        // Skip comments and lines that are not KEY=value
        if ($line === '' || $line[0] === '#' || strpos($line, '=') === false) {
            continue;
        }

        [$key, $value] = explode('=', $line, 2);
        $key = trim($key);
        $value = trim($value);

        // Remove quotes around the value, if there are any
        if (strlen($value) >= 2 && ($value[0] === '"' || $value[0] === "'") && substr($value, -1) === $value[0]) {
            $value = substr($value, 1, -1);
        }

        if ($key !== '' && getenv($key) === false) {
            putenv("$key=$value");
            $_ENV[$key] = $value;
        }
    }
}