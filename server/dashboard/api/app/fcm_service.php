<?php
@error_reporting(E_ALL & ~E_DEPRECATED);
/**
 * MTN Fresh — Firebase Cloud Messaging (FCM HTTP v1) Push Notification Service
 * Credentials loaded from DB (admin-uploaded) with file fallback.
 */

/**
 * Load Firebase credentials JSON: DB first, file fallback.
 * Returns decoded array or false.
 */
function loadFirebaseCredentials($credentialsPath = null) {
    // Try DB first (global $con injected by new_api.php bootstrap)
    global $con;
    if ($con) {
        @mysqli_query($con, "CREATE TABLE IF NOT EXISTS `firebase_config` (
            `id` INT AUTO_INCREMENT PRIMARY KEY,
            `credentials_json` LONGTEXT NOT NULL,
            `google_services_json` LONGTEXT NULL,
            `project_id` VARCHAR(100) NULL,
            `client_email` VARCHAR(255) NULL,
            `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

        $res = mysqli_query($con, "SELECT `credentials_json` FROM `firebase_config` ORDER BY `id` DESC LIMIT 1");
        if ($res && $row = mysqli_fetch_assoc($res)) {
            $data = json_decode($row['credentials_json'], true);
            if (!empty($data['client_email']) && !empty($data['private_key'])) {
                return $data;
            }
        }
    }

    // Fallback: read from file
    if (!$credentialsPath) {
        $credentialsPath = __DIR__ . '/firebase_credentials.json';
    }
    if (!file_exists($credentialsPath)) {
        error_log("[FCM Error] Credentials not in DB and file not found: " . $credentialsPath);
        return false;
    }
    return json_decode(file_get_contents($credentialsPath), true);
}

/**
 * Generate Google OAuth2 Access Token from Service Account credentials.
 */
function getFirebaseAccessToken($credentialsPath = null) {
    static $cachedToken = null;
    static $tokenExpiry = 0;

    if ($cachedToken && time() < ($tokenExpiry - 60)) {
        return $cachedToken;
    }

    $data = loadFirebaseCredentials($credentialsPath);
    if (!$data || empty($data['client_email']) || empty($data['private_key'])) {
        error_log("[FCM Error] Invalid or missing Firebase service account credentials.");
        return false;
    }

    $clientEmail = $data['client_email'];
    $privateKey  = $data['private_key'];
    $now = time();

    // 1. JWT Header
    $header = json_encode(['alg' => 'RS256', 'typ' => 'JWT']);
    $base64UrlHeader = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($header));

    // 2. JWT Claim Set (Scope: https://www.googleapis.com/auth/firebase.messaging)
    $claims = json_encode([
        'iss'   => $clientEmail,
        'scope' => 'https://www.googleapis.com/auth/firebase.messaging',
        'aud'   => 'https://oauth2.googleapis.com/token',
        'iat'   => $now,
        'exp'   => $now + 3600
    ]);
    $base64UrlClaims = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($claims));

    // 3. Signature
    $signature = '';
    $toSign = $base64UrlHeader . '.' . $base64UrlClaims;
    $keyRes = openssl_pkey_get_private($privateKey);
    if (!$keyRes) {
        error_log("[FCM Error] Unable to parse private key from service account JSON.");
        return false;
    }

    if (!openssl_sign($toSign, $signature, $keyRes, OPENSSL_ALGO_SHA256)) {
        error_log("[FCM Error] OpenSSL signing failed.");
        return false;
    }
    $base64UrlSignature = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($signature));
    $jwt = $toSign . '.' . $base64UrlSignature;

    // 4. Request OAuth2 Access Token from Google Token Endpoint
    $ch = curl_init('https://oauth2.googleapis.com/token');
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query([
        'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        'assertion'  => $jwt
    ]));
    curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/x-www-form-urlencoded']);
    curl_setopt($ch, CURLOPT_TIMEOUT, 10);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, true);

    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlErr  = curl_error($ch);
    if (PHP_VERSION_ID < 80500) {
        @curl_close($ch);
    }

    if ($httpCode !== 200 || empty($response)) {
        error_log("[FCM Error] OAuth2 token request failed (HTTP $httpCode): " . ($curlErr ?: $response));
        return false;
    }

    $resData = json_decode($response, true);
    if (!empty($resData['access_token'])) {
        $cachedToken = $resData['access_token'];
        $tokenExpiry = $now + ($resData['expires_in'] ?? 3600);
        return $cachedToken;
    }

    return false;
}

/**
 * Send FCM Push Notification to single or multiple device tokens
 *
 * @param string|array $deviceTokens Single token string or array of tokens
 * @param string $title Notification title
 * @param string $body Notification body message
 * @param array $data Additional custom data payload (e.g. ['order_id' => '123', 'type' => 'order'])
 * @param string|null $imageUrl Optional image URL to display in notification
 * @return array ['success' => bool, 'sent_count' => int, 'fail_count' => int, 'errors' => array]
 */
function sendFcmNotification($deviceTokens, $title, $body, $data = [], $imageUrl = null) {
    if (empty($deviceTokens)) {
        return ['success' => false, 'message' => 'No device tokens provided', 'sent_count' => 0, 'fail_count' => 0];
    }

    if (!is_array($deviceTokens)) {
        $deviceTokens = [$deviceTokens];
    }

    // Filter out invalid/empty tokens
    $tokens = array_values(array_unique(array_filter(array_map('trim', $deviceTokens))));
    if (empty($tokens)) {
        return ['success' => false, 'message' => 'Valid tokens list is empty', 'sent_count' => 0, 'fail_count' => 0];
    }

    $credJson = loadFirebaseCredentials();
    if (!$credJson) {
        return ['success' => false, 'message' => 'Firebase credentials not found. Upload via Admin → Push Notification → Firebase Setup.'];
    }
    $projectId = $credJson['project_id'] ?? null;
    if (empty($projectId)) {
        return ['success' => false, 'message' => 'project_id missing in Firebase credentials.'];
    }

    $accessToken = getFirebaseAccessToken(null);
    if (!$accessToken) {
        return ['success' => false, 'message' => 'Failed to obtain Google OAuth2 access token'];
    }

    $fcmUrl = "https://fcm.googleapis.com/v1/projects/{$projectId}/messages:send";
    $sentCount = 0;
    $failCount = 0;
    $errors = [];

    // Ensure all custom data values are strings (required by FCM HTTP v1)
    $stringData = [];
    foreach ($data as $k => $v) {
        $stringData[(string)$k] = is_string($v) ? $v : json_encode($v);
    }
    $stringData['click_action'] = 'FLUTTER_NOTIFICATION_CLICK';

    foreach ($tokens as $token) {
        // Build FCM v1 message structure
        $message = [
            'token' => $token,
            'notification' => [
                'title' => $title,
                'body'  => $body,
            ],
            'data' => $stringData,
            'android' => [
                'priority' => 'HIGH',
                'notification' => [
                    'sound' => 'default',
                    'default_sound' => true,
                    'default_vibrate_timings' => true,
                    'channel_id' => 'mtnfresh_orders_channel',
                    'click_action' => 'OPEN_APP',
                ]
            ]
        ];

        if (!empty($imageUrl)) {
            $message['notification']['image'] = $imageUrl;
            $message['android']['notification']['image'] = $imageUrl;
            $stringData['image'] = $imageUrl;
            $stringData['imageUrl'] = $imageUrl;
            $message['data'] = $stringData;
        }

        $payload = json_encode(['message' => $message]);

        $ch = curl_init($fcmUrl);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, $payload);
        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            'Authorization: Bearer ' . $accessToken,
            'Content-Type: application/json; UTF-8'
        ]);
        curl_setopt($ch, CURLOPT_TIMEOUT, 8);
        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, true);

        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $curlErr  = curl_error($ch);
        if (PHP_VERSION_ID < 80500) {
            @curl_close($ch);
        }

        if ($httpCode === 200) {
            $sentCount++;
        } else {
            $failCount++;
            $errBody = $curlErr ?: $response;
            $errors[] = [
                'token' => substr($token, 0, 15) . '...',
                'code'  => $httpCode,
                'error' => $errBody
            ];
            // Track unregistered tokens for cleanup
            if ($httpCode === 404) {
                $decoded = json_decode($errBody, true);
                $errCode = $decoded['error']['details'][0]['errorCode'] ?? '';
                if ($errCode === 'UNREGISTERED') {
                    $invalidTokens[] = $token;
                }
            }
            error_log("[FCM Send Error] HTTP $httpCode: $response");
        }
    }

    return [
        'success'        => ($sentCount > 0),
        'sent_count'     => $sentCount,
        'fail_count'     => $failCount,
        'errors'         => $errors,
        'invalid_tokens' => $invalidTokens ?? []
    ];
}

/**
 * Professional English order status push notification copy
 *
 * @param string $status Order status (e.g. 'Confirmed', 'Out for Delivery', 'Delivered')
 * @param string|int $orderId Order ID
 * @return array ['title' => string, 'body' => string]
 */
function getOrderNotificationEnglish($status, $orderId) {
    $cleanId = strip_tags($orderId);
    $norm = strtolower(trim($status));
    $storeName = function_exists('getAppEnv') ? getAppEnv('APP_NAME', 'MTN Fresh') : 'MTN Fresh';

    switch ($norm) {
        case 'confirmed':
        case 'accept':
        case 'accepted':
            return [
                'title' => 'Order Confirmed! 🛍️',
                'body'  => "Your order #$cleanId has been confirmed and is being processed."
            ];
        case 'processing':
        case 'preparing':
            return [
                'title' => 'Preparing Your Order 🥦',
                'body'  => "Your fresh groceries for order #$cleanId are being carefully packed."
            ];
        case 'packed':
        case 'ready':
            return [
                'title' => 'Order Packed & Ready 📦',
                'body'  => "Your order #$cleanId is packed and ready for delivery pickup."
            ];
        case 'out for delivery':
        case 'shipped':
        case 'ontheway':
        case 'on the way':
            return [
                'title' => 'Out for Delivery! 🛵',
                'body'  => "Your order #$cleanId is on the way! Our delivery partner will arrive shortly."
            ];
        case 'delivered':
        case 'completed':
            return [
                'title' => 'Order Delivered! 🎉',
                'body'  => "Your order #$cleanId has been delivered successfully. Thank you for shopping with $storeName!"
            ];
        case 'cancelled':
        case 'canceled':
            return [
                'title' => 'Order Cancelled ⚠️',
                'body'  => "Your order #$cleanId has been cancelled. Please contact customer support for any assistance."
            ];
        default:
            return [
                'title' => "Order Update: " . ucfirst($status) . " 📦",
                'body'  => "Your $storeName order #$cleanId status has been updated to " . ucfirst($status) . "."
            ];
    }
}

/**
 * Case 1: Send Order Status Push Notification to Customer
 *
 * @param string|int $orderId Order ID (e.g. 1042 or 'DBI1042')
 * @param string $statusTitle e.g. 'Order Confirmed! 🛍️', 'Out for Delivery! 🛵', 'Delivered! 🎉'
 * @param string $statusMessage e.g. 'Your MTN Fresh order #1042 is on its way.'
 * @param mysqli $con Database connection
 * @return array Result of sendFcmNotification
 */
function sendOrderPushNotification($orderId, $statusTitle, $statusMessage, $con) {
    if (empty($orderId) || !$con) {
        return ['success' => false, 'message' => 'Invalid order ID or DB connection'];
    }

    $escOrderId = mysqli_real_escape_string($con, strip_tags($orderId));
    
    // Find customer device_id linked to this order
    // Order table user_id matches user.user_id or user.mobile
    $query = "SELECT u.`device_id`, u.`full_name`, u.`mobile` 
              FROM `order` o 
              LEFT JOIN `user` u ON (o.`user_id` = u.`user_id` OR o.`user_id` = u.`mobile`) 
              WHERE o.`id` = '$escOrderId' OR o.`idfr` = '$escOrderId' 
              LIMIT 1";
    
    $res = mysqli_query($con, $query);
    if (!$res || mysqli_num_rows($res) === 0) {
        // Fallback: direct user table lookup if orderId is a user mobile or user_id
        $userQuery = "SELECT `device_id` FROM `user` WHERE `user_id` = '$escOrderId' OR `mobile` = '$escOrderId' LIMIT 1";
        $res = mysqli_query($con, $userQuery);
    }

    if ($res && $row = mysqli_fetch_assoc($res)) {
        $token = trim($row['device_id'] ?? '');
        if (!empty($token)) {
            return sendFcmNotification(
                $token,
                $statusTitle,
                $statusMessage,
                [
                    'type'     => 'order_update',
                    'order_id' => (string)$orderId
                ]
            );
        } else {
            return ['success' => false, 'message' => 'Customer device token not registered'];
        }
    }

    return ['success' => false, 'message' => 'Order not found'];
}

/**
 * Case 2: Send Broadcast Marketing Push Notification to All Active Users
 *
 * @param string $title Marketing Headline
 * @param string $message Marketing Offer Message
 * @param string|null $imageUrl Optional banner image URL
 * @param mysqli $con Database connection
 * @return array Result of sendFcmNotification
 */
function sendMarketingBroadcastPush($title, $body, $imageUrl = null, $con = null) {
    if (empty($title) || empty($body)) {
        return ['success' => false, 'message' => 'Title and body are required'];
    }

    if (!$con) {
        return ['success' => false, 'message' => 'Database connection required'];
    }

    // Helper to auto-create history table and log record
    $logHistory = function($sent, $failed, $total, $status) use ($con, $title, $body, $imageUrl) {
        if (!$con) return;
        @mysqli_query($con, "CREATE TABLE IF NOT EXISTS `push_notification_history` (
            `id` INT AUTO_INCREMENT PRIMARY KEY,
            `title` VARCHAR(255) NOT NULL,
            `message` TEXT NOT NULL,
            `image_url` TEXT NULL,
            `sent_count` INT NOT NULL DEFAULT 0,
            `fail_count` INT NOT NULL DEFAULT 0,
            `total_target` INT NOT NULL DEFAULT 0,
            `status` VARCHAR(50) NOT NULL DEFAULT 'completed',
            `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

        $safeTitle = mysqli_real_escape_string($con, $title);
        $safeBody  = mysqli_real_escape_string($con, $body);
        $safeImg   = (!empty($imageUrl)) ? ("'" . mysqli_real_escape_string($con, $imageUrl) . "'") : "NULL";

        @mysqli_query($con, "INSERT INTO `push_notification_history` 
            (`title`, `message`, `image_url`, `sent_count`, `fail_count`, `total_target`, `status`, `created_at`) 
            VALUES ('$safeTitle', '$safeBody', $safeImg, $sent, $failed, $total, '$status', NOW())");
    };

    // Fetch all unique device tokens from users
    $query = "SELECT DISTINCT `device_id` FROM `user` WHERE `device_id` IS NOT NULL AND TRIM(`device_id`) != '' AND (`status` != 'false' OR `status` IS NULL)";
    $res = mysqli_query($con, $query);
    if (!$res || mysqli_num_rows($res) === 0) {
        $logHistory(0, 0, 0, 'no_devices');
        return ['success' => false, 'message' => 'No active user device tokens found in database', 'sent_count' => 0, 'fail_count' => 0];
    }

    $tokens = [];
    while ($row = mysqli_fetch_assoc($res)) {
        $t = trim($row['device_id']);
        if (!empty($t) && strlen($t) > 20) {
            $tokens[] = $t;
        }
    }

    if (empty($tokens)) {
        $logHistory(0, 0, 0, 'no_valid_tokens');
        return ['success' => false, 'message' => 'No valid device tokens found', 'sent_count' => 0, 'fail_count' => 0];
    }

    $result = sendFcmNotification($tokens, $title, $body, ['type' => 'marketing_broadcast'], $imageUrl);

    // Auto-remove UNREGISTERED tokens from DB to keep token list clean
    if (!empty($result['invalid_tokens']) && $con) {
        foreach ($result['invalid_tokens'] as $badToken) {
            $safeToken = mysqli_real_escape_string($con, $badToken);
            mysqli_query($con, "UPDATE `user` SET `device_id` = NULL WHERE `device_id` = '$safeToken'");
        }
        error_log('[FCM Cleanup] Removed ' . count($result['invalid_tokens']) . ' unregistered device tokens from DB.');
    }

    $sent = isset($result['sent_count']) ? (int)$result['sent_count'] : 0;
    $failed = isset($result['fail_count']) ? (int)$result['fail_count'] : 0;
    $status = ($sent > 0) ? 'delivered' : 'failed';
    $logHistory($sent, $failed, count($tokens), $status);

    return $result;
}
