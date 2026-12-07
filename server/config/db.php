<?php
/**
 * MTech Nova — Fresh Platform
 * Centralized Database & Environment Bootstrap
 * Supports dynamic per-instance .env configuration with seamless local development fallback.
 */

if (!function_exists('loadEnvFile')) {
    function loadEnvFile($path) {
        if (!file_exists($path) || !is_readable($path)) {
            return false;
        }
        $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        foreach ($lines as $line) {
            $line = trim($line);
            if (empty($line) || strpos($line, '#') === 0) {
                continue;
            }
            if (strpos($line, '=') !== false) {
                list($key, $val) = explode('=', $line, 2);
                $key = trim($key);
                $val = trim($val);
                // Strip surrounding quotes if present
                $val = preg_replace('/^([\'"])(.*)\1$/', '$2', $val);
                if (!empty($key)) {
                    if (function_exists('putenv')) {
                        @putenv("{$key}={$val}");
                    }
                    $_ENV[$key] = $val;
                    $_SERVER[$key] = $val;
                }
            }
        }
        return true;
    }
}

if (!function_exists('getAppEnv')) {
    function getAppEnv($key, $default = null) {
        if (function_exists('getenv')) {
            $val = @getenv($key);
            if ($val !== false && $val !== '') {
                return $val;
            }
        }
        if (isset($_ENV[$key]) && $_ENV[$key] !== '') {
            return $_ENV[$key];
        }
        if (isset($_SERVER[$key]) && $_SERVER[$key] !== '') {
            return $_SERVER[$key];
        }
        return $default;
    }
}

// 1. Locate and load .env file (supports client-specific config directories)
$possibleEnvLocations = [
    __DIR__ . '/.env',
    __DIR__ . '/../.env',
    __DIR__ . '/../config/.env',
    __DIR__ . '/../../config/.env',
    __DIR__ . '/../../../config/.env',
    dirname(__DIR__, 1) . '/config/.env',
    dirname(__DIR__, 2) . '/config/.env',
    dirname(__DIR__, 3) . '/config/.env',
];

foreach ($possibleEnvLocations as $loc) {
    if (file_exists($loc)) {
        loadEnvFile($loc);
        break;
    }
}

// 2. Resolve Database Credentials with Fallbacks for Localhost XAMPP
$db_host = getAppEnv('DB_HOST', 'localhost');
$db_user = getAppEnv('DB_USER', 'root');
$db_pass = getAppEnv('DB_PASS', '');
$db_name = getAppEnv('DB_NAME', 'mtn-fresh');
$db_port = (int)getAppEnv('DB_PORT', 3306);

// 3. Establish Database Connection
$con = @mysqli_connect($db_host, $db_user, $db_pass, $db_name, $db_port);


if (!$con || mysqli_connect_errno()) {
    $err = mysqli_connect_error();
    error_log("[Database Connection Error] " . $err);
    if (isset($_SERVER['REQUEST_METHOD']) && !headers_sent()) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode([
            'success' => false,
            'message' => 'Database connection failed. Please verify configuration.',
            'error' => $err
        ]);
    } else {
        echo "Failed to connect to MySQL: " . $err;
    }
    exit();
}

// 4. Force utf8mb4 for Hindi, unicode fruit names, and emojis
mysqli_set_charset($con, 'utf8mb4');
mysqli_query($con, "SET NAMES 'utf8mb4'");
mysqli_query($con, "SET CHARACTER SET utf8mb4");

// 5. Global Timezone & App Configuration
date_default_timezone_set(getenv('APP_TIMEZONE') ?: 'Asia/Kolkata');

return $con;
