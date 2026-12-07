<?php
/**
 * MTech Nova — Fresh Platform Auto-Deployment Webhook
 * Listens for GitHub push events on the 'dev' branch and triggers freshctl update-code dev.
 */

// Webhook Secret (Matches GitHub Webhook secret)
$secret = 'mtn_fresh_staging_webhook_secret_2026';

// Read raw payload
$payload = file_get_contents('php://input');
$signatureHeader = $_SERVER['HTTP_X_HUB_SIGNATURE_256'] ?? '';

// Verify GitHub HMAC signature
if (!empty($secret)) {
    if (empty($signatureHeader)) {
        http_response_code(403);
        header('Content-Type: application/json');
        die(json_encode(['error' => 'Missing GitHub signature header']));
    }
    $expectedHash = 'sha256=' . hash_hmac('sha256', $payload, $secret);
    if (!hash_equals($expectedHash, $signatureHeader)) {
        http_response_code(403);
        header('Content-Type: application/json');
        die(json_encode(['error' => 'Invalid signature verification']));
    }
}

$data = json_decode($payload, true);
$ref = $data['ref'] ?? '';

// Ping event from GitHub Webhook setup
if (isset($data['hook_id']) || empty($ref)) {
    header('Content-Type: application/json');
    echo json_encode(['status' => 'pong', 'message' => 'GitHub Webhook endpoint active and verified']);
    exit;
}

// Trigger auto-deployment when code is pushed to 'dev' branch
if ($ref === 'refs/heads/dev') {
    $logFile = '/www/wwwroot/fresh-clients/dev/storage/logs/webhook_deploy.log';
    $cmd = "sudo /usr/local/bin/freshctl update-code dev dev > " . escapeshellarg($logFile) . " 2>&1 &";
    exec($cmd);

    header('Content-Type: application/json');
    echo json_encode([
        'status' => 'success',
        'message' => 'Deployment triggered successfully for dev branch',
        'pusher' => $data['pusher']['name'] ?? 'developer',
        'commit' => substr($data['after'] ?? '', 0, 7)
    ]);
    exit;
}

// Trigger auto-deployment when code is pushed to 'master' branch
if ($ref === 'refs/heads/master') {
    $logFile = '/www/wwwroot/fresh-clients/dev/storage/logs/webhook_deploy.log';
    $cmd = "sudo /usr/local/bin/freshctl update-code all master > " . escapeshellarg($logFile) . " 2>&1 &";
    exec($cmd);

    header('Content-Type: application/json');
    echo json_encode([
        'status' => 'success',
        'message' => 'Deployment triggered successfully for master branch (all clients)',
        'pusher' => $data['pusher']['name'] ?? 'developer',
        'commit' => substr($data['after'] ?? '', 0, 7)
    ]);
    exit;
}

header('Content-Type: application/json');
echo json_encode([
    'status' => 'ignored',
    'message' => "Push event on branch '{$ref}' ignored (Webhook only triggers for refs/heads/dev)"
]);
