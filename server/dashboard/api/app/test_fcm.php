<?php
/**
 * MTN Fresh — FCM Notification Test & Diagnostics Tool
 *
 * Usage:
 *   Browser: https://yourdomain.com/dashboard/api/app/test_fcm.php?secret=mtnfresh_test_2026
 *   With token: ...?secret=mtnfresh_test_2026&token=YOUR_FCM_TOKEN
 *
 * Access restricted by secret key — do NOT leave this file on production without it.
 */

// ─── Security ────────────────────────────────────────────────────────────────
define('TEST_SECRET', 'mtnfresh_test_2026');
$provided = $_GET['secret'] ?? $_POST['secret'] ?? '';
if ($provided !== TEST_SECRET) {
    http_response_code(403);
    die(json_encode(['error' => 'Forbidden. Provide ?secret=mtnfresh_test_2026']));
}

header('Content-Type: application/json; charset=utf-8');

// Bootstrap DB so loadFirebaseCredentials() can read from it
$bootstrap_paths = [
    __DIR__ . '/../../../config/db.php',
    __DIR__ . '/../../../../config/db.php',
    dirname(__DIR__, 3) . '/config/db.php',
];
foreach ($bootstrap_paths as $bp) {
    if (file_exists($bp)) { require_once $bp; break; }
}

require_once __DIR__ . '/fcm_service.php';

$checks = [];

// ─── Step 1: Credentials Source Check (DB first, then file) ──────────────────
$credPath = __DIR__ . '/firebase_credentials.json';
$cred = loadFirebaseCredentials($credPath);
$credSource = 'none';

if ($cred) {
    // Determine source
    global $con;
    if ($con) {
        $dbRes = @mysqli_query($con, "SELECT id FROM `firebase_config` LIMIT 1");
        $credSource = ($dbRes && mysqli_num_rows($dbRes) > 0) ? 'database' : 'file';
    } else {
        $credSource = 'file';
    }
    $checks['credentials_source'] = ['status' => 'OK', 'source' => $credSource];
} else {
    $checks['credentials_source'] = [
        'status' => 'FAIL',
        'message' => 'No credentials found in DB or file.',
        'fix' => 'Admin Dashboard → Push Notification → Firebase Configuration → Upload Service Account JSON'
    ];
    echo json_encode(['overall' => 'FAIL', 'checks' => $checks], JSON_PRETTY_PRINT);
    exit;
}

$projectId   = $cred['project_id']   ?? null;
$clientEmail = $cred['client_email'] ?? null;
$privateKey  = $cred['private_key']  ?? null;

$checks['project_id'] = $projectId
    ? ['status' => 'OK', 'value' => $projectId]
    : ['status' => 'FAIL', 'message' => 'project_id missing in credentials'];

$checks['client_email'] = $clientEmail
    ? ['status' => 'OK', 'value' => $clientEmail]
    : ['status' => 'FAIL', 'message' => 'client_email missing in credentials'];

$checks['private_key'] = $privateKey
    ? ['status' => 'OK', 'length' => strlen($privateKey) . ' chars']
    : ['status' => 'FAIL', 'message' => 'private_key missing in credentials'];

// ─── Step 2: OAuth2 Token Test ────────────────────────────────────────────────
$accessToken = getFirebaseAccessToken($credPath);
$checks['oauth2_token'] = $accessToken
    ? ['status' => 'OK', 'preview' => substr($accessToken, 0, 20) . '...']
    : [
        'status'  => 'FAIL',
        'message' => 'Could not get OAuth2 token from Google. Check private_key and client_email.',
        'fix'     => 'Download a fresh Service Account JSON from Firebase Console → mtn-fresh-48b67 → Service Accounts'
    ];

// ─── Step 3: Send Test Notification (if token provided) ──────────────────────
$testToken = trim($_GET['token'] ?? $_POST['token'] ?? '');
if (!empty($testToken) && $accessToken) {
    $result = sendFcmNotification(
        $testToken,
        'MTN Fresh Test 🔔',
        'Firebase notification is working correctly!',
        ['type' => 'test', 'timestamp' => (string)time()]
    );
    $checks['send_test'] = $result;
} elseif (empty($testToken)) {
    $checks['send_test'] = [
        'status'  => 'SKIPPED',
        'message' => 'No FCM token provided. Add &token=YOUR_FCM_TOKEN to URL to test actual send.',
        'how_to_get_token' => 'Login to MTN Fresh app → token auto-registers → check user.device_id in DB'
    ];
}

// ─── Step 4: google-services.json Check (DB first, then file) ────────────────
$gsData = null;
$gsSource = 'none';
if (isset($con) && $con) {
    $gsRes = @mysqli_query($con, "SELECT `google_services_json` FROM `firebase_config` WHERE `google_services_json` IS NOT NULL AND `google_services_json` != '' LIMIT 1");
    if ($gsRes && $gsRow = mysqli_fetch_assoc($gsRes)) {
        $gsData = json_decode($gsRow['google_services_json'], true);
        $gsSource = 'database';
    }
}
if (!$gsData) {
    $gsPath = dirname(__DIR__, 3) . '/apps/mobile-app/google-services.json';
    if (file_exists($gsPath)) {
        $gsData = json_decode(file_get_contents($gsPath), true);
        $gsSource = 'file';
    }
}
if ($gsData) {
    $gsProject = $gsData['project_info']['project_id'] ?? 'unknown';
    $packages  = array_column(array_column($gsData['client'] ?? [], 'client_info'), 'android_client_info');
    $pkgList   = array_column($packages, 'package_name');
    $mismatch  = ($gsProject !== $projectId);
    $checks['google_services_json'] = [
        'status'   => $mismatch ? 'MISMATCH ⚠️' : 'OK',
        'source'   => $gsSource,
        'gs_project_id' => $gsProject,
        'credentials_project_id' => $projectId,
        'registered_packages' => $pkgList,
        'fix' => $mismatch ? "Both files must use the SAME Firebase project. Upload google-services.json from project '$projectId' via Admin → Push Notification → Firebase Configuration." : null
    ];
} else {
    $checks['google_services_json'] = ['status' => 'NOT UPLOADED', 'message' => 'Upload via Admin → Push Notification → Firebase Configuration (optional for notifications to work)'];
}

// ─── Overall Result ───────────────────────────────────────────────────────────
$allOk = !in_array('FAIL', array_column($checks, 'status'));
echo json_encode([
    'overall'    => $allOk ? '✅ ALL CHECKS PASSED' : '❌ ISSUES FOUND — see checks below',
    'timestamp'  => date('Y-m-d H:i:s'),
    'checks'     => $checks,
], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
