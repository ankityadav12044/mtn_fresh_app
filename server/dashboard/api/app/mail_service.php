<?php
/**
 * MTN Fresh — PHPMailer SMTP Email Service
 * Handles transactional emails (OTP for password reset, order confirmations, etc.)
 */

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\SMTP;
use PHPMailer\PHPMailer\Exception;

require_once __DIR__ . '/PHPMailer/Exception.php';
require_once __DIR__ . '/PHPMailer/PHPMailer.php';
require_once __DIR__ . '/PHPMailer/SMTP.php';

/**
 * SMTP Configuration
 * ------------------
 * You can set your Gmail (smtp.gmail.com) or Domain Webmail (mail.yourdomain.com) details here.
 * For Gmail: Use a 16-character Google App Password (2-Step Verification required).
 */
if (!defined('SMTP_HOST'))     define('SMTP_HOST', 'smtp.gmail.com');
if (!defined('SMTP_PORT'))     define('SMTP_PORT', 587); // 587 for TLS / 465 for SSL
if (!defined('SMTP_SECURE'))   define('SMTP_SECURE', 'tls'); // 'tls' or 'ssl'
if (!defined('SMTP_USER'))     define('SMTP_USER', 'krishansahani1990@gmail.com'); // Put your sender email here
if (!defined('SMTP_PASS'))     define('SMTP_PASS', 'fmer hzxn lkyn yjtn'); // Put your 16-digit App Password or SMTP password here
if (!defined('SMTP_FROM_NAME'))define('SMTP_FROM_NAME', function_exists('getAppEnv') ? getAppEnv('APP_NAME', 'MTN Fresh') : 'MTN Fresh');
if (!defined('SMTP_FROM_MAIL'))define('SMTP_FROM_MAIL', 'krishansahani1990@gmail.com');

/**
 * Send Password Reset OTP Email
 *
 * @param string $toEmail Recipient email address
 * @param string $userName User's display name
 * @param string $otp 4-digit or 6-digit OTP code
 * @param mysqli|null $con Optional database connection to check for dynamic smtp_settings table
 * @return array ['success' => bool, 'message' => string, 'error' => string|null]
 */
function sendPasswordResetOtpEmail($toEmail, $userName, $otp, $con = null) {
    if (empty($toEmail) || !filter_var($toEmail, FILTER_VALIDATE_EMAIL)) {
        return ['success' => false, 'message' => 'Invalid recipient email address.', 'error' => 'invalid_email'];
    }

    $smtpHost     = SMTP_HOST;
    $smtpPort     = SMTP_PORT;
    $smtpSecure   = SMTP_SECURE;
    $smtpUser     = SMTP_USER;
    $smtpPass     = SMTP_PASS;
    $smtpFromName = SMTP_FROM_NAME;
    $smtpFromMail = SMTP_FROM_MAIL;

    // Check if dynamic smtp_settings table exists in database
    if ($con) {
        try {
            $checkTable = mysqli_query($con, "SHOW TABLES LIKE 'smtp_settings'");
            if ($checkTable && mysqli_num_rows($checkTable) > 0) {
                $getSettings = mysqli_query($con, "SELECT * FROM `smtp_settings` WHERE `status` = 'active' LIMIT 1");
                if ($getSettings && $sRow = mysqli_fetch_assoc($getSettings)) {
                    if (!empty($sRow['host']))      $smtpHost     = $sRow['host'];
                    if (!empty($sRow['port']))      $smtpPort     = (int)$sRow['port'];
                    if (!empty($sRow['secure']))    $smtpSecure   = $sRow['secure'];
                    if (!empty($sRow['username']))  $smtpUser     = $sRow['username'];
                    if (!empty($sRow['password']))  $smtpPass     = $sRow['password'];
                    if (!empty($sRow['from_name'])) $smtpFromName = $sRow['from_name'];
                    if (!empty($sRow['from_email']))$smtpFromMail = $sRow['from_email'];
                }
            }
        } catch (\Throwable $e) {
            // Ignore dynamic table error, fallback to defined constants
        }
    }

    $displayName = !empty($userName) ? htmlspecialchars(trim($userName)) : 'Customer';
    $displayOtp  = htmlspecialchars(trim($otp));
    $currentYear = date('Y');

    // High-conversion, clean, responsive HTML Email Template
    $htmlContent = <<<HTML
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Password Reset OTP - {$smtpFromName}</title>
  <style>
    body { margin: 0; padding: 0; background-color: #F1F5F9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
    .container { max-width: 540px; margin: 24px auto; background: #FFFFFF; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 14px rgba(0,0,0,0.06); border: 1px solid #E2E8F0; }
    .header { background: linear-gradient(135deg, #042114 0%, #064E3B 100%); padding: 32px 24px; text-align: center; }
    .header h1 { margin: 0; color: #FFFFFF; font-size: 24px; font-weight: 800; letter-spacing: -0.5px; }
    .header p { margin: 6px 0 0; color: #86EFAC; font-size: 13px; font-weight: 500; }
    .content { padding: 32px 28px; color: #1E293B; line-height: 1.6; }
    .greeting { font-size: 17px; font-weight: 700; color: #0F172A; margin-bottom: 12px; }
    .otp-box { background: #F0FDF4; border: 2px dashed #059669; border-radius: 14px; padding: 22px; text-align: center; margin: 24px 0; }
    .otp-label { font-size: 12px; font-weight: 700; color: #065F46; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 8px; }
    .otp-code { font-size: 38px; font-weight: 900; letter-spacing: 8px; color: #047857; font-family: monospace, Courier, sans-serif; margin: 4px 0; }
    .otp-expiry { font-size: 12px; color: #059669; margin-top: 6px; font-weight: 600; }
    .warning { background: #FEF3C7; border-left: 4px solid #F59E0B; padding: 12px 14px; border-radius: 6px; font-size: 12px; color: #92400E; margin: 20px 0; }
    .footer { background: #F8FAFC; padding: 20px 24px; text-align: center; border-top: 1px solid #E2E8F0; font-size: 11px; color: #64748B; }
    .footer p { margin: 4px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>{$smtpFromName}</h1>
      <p>Farm Fresh Groceries & Daily Essentials</p>
    </div>
    <div class="content">
      <div class="greeting">Hello {$displayName},</div>
      <p>We received a request to reset the password for your <strong>{$smtpFromName}</strong> account. Use the verification code below to complete your password reset:</p>

      <div class="otp-box">
        <div class="otp-label">Verification Code (OTP)</div>
        <div class="otp-code">{$displayOtp}</div>
        <div class="otp-expiry">⏱️ Valid for 10 minutes only</div>
      </div>

      <div class="warning">
        <strong>🔒 Security Notice:</strong> Never share this OTP with anyone, including delivery partners or customer support. Our team will never ask for your OTP.
      </div>

      <p style="font-size: 13px; color: #64748B; margin-top: 20px;">
        If you did not request this password reset, you can safely ignore this email. Your password will remain unchanged and your account is completely safe.
      </p>
    </div>
    <div class="footer">
      <p><strong>{$smtpFromName}</strong> — Delivering Freshness to Your Doorstep</p>
      <p>© {$currentYear} {$smtpFromName}. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
HTML;

    // Plain text alternative for email clients without HTML support
    $plainText = "Hello {$displayName},\n\nYour OTP for password reset on {$smtpFromName} is: {$displayOtp}\n\nThis verification code is valid for 10 minutes only.\n\nSecurity Notice: Do not share this OTP with anyone.\n\n— {$smtpFromName} Team";

    $mail = new PHPMailer(true);

    try {
        // Server settings
        // $mail->SMTPDebug = SMTP::DEBUG_OFF;
        $mail->isSMTP();
        $mail->Host       = $smtpHost;
        $mail->SMTPAuth   = true;
        $mail->Username   = $smtpUser;
        $mail->Password   = $smtpPass;

        if (strtolower($smtpSecure) === 'ssl') {
            $mail->SMTPSecure = PHPMailer::ENCRYPTION_SMTPS;
        } else {
            $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
        }
        $mail->Port       = $smtpPort;
        $mail->Timeout    = 10; // 10 second timeout

        // Recipients
        $mail->setFrom($smtpFromMail, $smtpFromName);
        $mail->addAddress($toEmail, $displayName);
        $mail->addReplyTo($smtpFromMail, $smtpFromName);

        // Content
        $mail->isHTML(true);
        $mail->Subject = "Password Reset Verification Code - {$smtpFromName}";
        $mail->Body    = $htmlContent;
        $mail->AltBody = $plainText;

        $mail->send();
        return [
            'success' => true,
            'message' => 'OTP sent successfully to ' . $toEmail,
            'error'   => null,
        ];
    } catch (Exception $e) {
        $errorMsg = $mail->ErrorInfo;
        error_log("PHPMailer Error to {$toEmail}: " . $errorMsg);

        // Fallback: Try native PHP mail() if SMTP server connection fails or is misconfigured
        $headers  = "MIME-Version: 1.0\r\n";
        $headers .= "Content-type: text/html; charset=UTF-8\r\n";
        $headers .= "From: {$smtpFromName} <{$smtpFromMail}>\r\n";
        $headers .= "Reply-To: {$smtpFromMail}\r\n";

        $fallbackSent = @mail($toEmail, "Password Reset Verification Code - {$smtpFromName}", $htmlContent, $headers);
        if ($fallbackSent) {
            return [
                'success' => true,
                'message' => 'OTP sent to ' . $toEmail . ' (via mail fallback)',
                'error'   => null,
            ];
        }

        return [
            'success' => false,
            'message' => 'Could not send OTP email. Please verify SMTP settings.',
            'error'   => $errorMsg,
        ];
    }
}
