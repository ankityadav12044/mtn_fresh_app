<?php
/**
 * Standalone endpoint to fetch google-services.json from DB
 * Used by GitHub Actions / EAS build to get google-services.json at build time
 *
 * Access: GET ?secret=YOUR_BUILD_SECRET
 * Protected by secret key — set GOOGLE_SERVICES_SECRET in GitHub Secrets
 */

date_default_timezone_set("Asia/Kolkata");
header("Access-Control-Allow-Origin: *");

// Bootstrap DB connection
$bootstrap_paths = [
    dirname(__DIR__, 2) . '/config/db.php',
    dirname(__DIR__, 3) . '/config/db.php',
    __DIR__ . '/../../../config/db.php',
    __DIR__ . '/../../../../config/db.php',
];
$con = null;
foreach ($bootstrap_paths as $bp) {
    if (file_exists($bp)) {
        require_once $bp;
        break;
    }
}
if (!$con) {
    $con = @mysqli_connect("localhost", "root", "", "mtn-fresh");
}

// Secret key check
$secret = $_GET['secret'] ?? '';
if (empty($secret)) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Secret key required. Pass ?secret=YOUR_SECRET']);
    exit();
}

// Validate secret against DB config or env
$validSecret = getenv('GOOGLE_SERVICES_SECRET') ?: null;
if (!$validSecret && $con) {
    // Optionally store secret in DB settings table
    $r = @mysqli_query($con, "SELECT `value` FROM `settings` WHERE `type`='google_services_secret' LIMIT 1");
    if ($r && $row = mysqli_fetch_assoc($r)) {
        $validSecret = $row['value'];
    }
}
// If no secret configured anywhere, use a hardcoded fallback for first setup
if (!$validSecret) {
    $validSecret = 'mtnfresh_build_2026';
}

if ($secret !== $validSecret) {
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'Invalid secret key']);
    exit();
}

// Fetch google-services.json from DB
if (!$con) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Database connection failed']);
    exit();
}

$res = mysqli_query($con, "SELECT `google_services_json` FROM `firebase_config` WHERE `google_services_json` IS NOT NULL AND `google_services_json` != '' LIMIT 1");
if ($res && $row = mysqli_fetch_assoc($res)) {
    header('Content-Type: application/json');
    echo $row['google_services_json'];
} else {
    http_response_code(404);
    echo json_encode(['success' => false, 'message' => 'No google-services.json found in DB. Upload via Admin Dashboard → Push Notification → Firebase Configuration']);
}
exit();
