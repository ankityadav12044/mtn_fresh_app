<?php
/**
 * Shared Fruit Mandi Wallet, Referral & Client-Isolation Helpers.
 * Used by both admin API (index.php) and mobile API (app/new_api.php).
 */

if (!function_exists('fm_resolve_client_slug')) {
    /** Resolve canonical client slug cleanly from .env, database name, or host. */
    function fm_resolve_client_slug(): string {
        $slug = '';
        if (function_exists('getAppEnv')) {
            $slug = strtolower(trim((string)getAppEnv('CLIENT_SLUG', '')));
        }
        if ($slug !== '') {
            return $slug;
        }

        $appName = function_exists('getAppEnv') ? (string)getAppEnv('APP_NAME', '') : '';
        $normalizedAppName = strtolower((string)preg_replace('/[^a-z0-9]/i', '', $appName));
        if ($normalizedAppName === 'fruitmandi') {
            return 'fruitmandi';
        }

        $dbName = strtolower((string)(function_exists('getAppEnv') ? getAppEnv('DB_NAME', '') : ''));
        $appUrl = strtolower((string)(function_exists('getAppEnv') ? getAppEnv('APP_URL', '') : ''));
        $httpHost = strtolower((string)($_SERVER['HTTP_HOST'] ?? ''));

        if (
            strpos($dbName, 'fruitmandi') !== false ||
            strpos($appUrl, 'fruitmandi') !== false ||
            strpos($httpHost, 'fruitmandi') !== false
        ) {
            return 'fruitmandi';
        }

        return 'mtnfresh';
    }
}

if (!function_exists('fm_is_fruitmandi_client')) {
    function fm_is_fruitmandi_client(): bool {
        return fm_resolve_client_slug() === 'fruitmandi';
    }
}

if (!function_exists('fm_ensure_user_wallet_column')) {
    function fm_ensure_user_wallet_column($con): void {
        if (!$con) return;
        $chk = @mysqli_query($con, "SHOW COLUMNS FROM `user` LIKE 'wallet_balance'");
        if ($chk && mysqli_num_rows($chk) === 0) {
            @mysqli_query($con, "ALTER TABLE `user` ADD COLUMN `wallet_balance` VARCHAR(20) NOT NULL DEFAULT '0'");
        }
    }
}

if (!function_exists('fm_ensure_order_wallet_column')) {
    function fm_ensure_order_wallet_column($con): void {
        if (!$con) return;
        $chk = @mysqli_query($con, "SHOW COLUMNS FROM `order` LIKE 'wallet_used'");
        if ($chk && mysqli_num_rows($chk) === 0) {
            @mysqli_query($con, "ALTER TABLE `order` ADD COLUMN `wallet_used` DECIMAL(10,2) NOT NULL DEFAULT 0.00");
        }
    }
}

if (!function_exists('fm_ensure_wallet_and_referral_tables')) {
    function fm_ensure_wallet_and_referral_tables($con): void {
        if (!$con) return;
        fm_ensure_user_wallet_column($con);

        mysqli_query($con, "CREATE TABLE IF NOT EXISTS `wallet_transactions` (
            `id` INT(11) NOT NULL AUTO_INCREMENT,
            `user_id` VARCHAR(100) NOT NULL,
            `tx_type` VARCHAR(20) NOT NULL DEFAULT 'credit',
            `source` VARCHAR(50) NOT NULL DEFAULT 'admin_fund',
            `amount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
            `title` VARCHAR(255) NOT NULL DEFAULT '',
            `description` VARCHAR(500) DEFAULT '',
            `reference_id` VARCHAR(120) DEFAULT '',
            `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            KEY `idx_wallet_user` (`user_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

        mysqli_query($con, "CREATE TABLE IF NOT EXISTS `referral_settings` (
            `id` INT(11) NOT NULL AUTO_INCREMENT,
            `referrer_reward` DECIMAL(10,2) NOT NULL DEFAULT 150.00,
            `referee_discount` DECIMAL(10,2) NOT NULL DEFAULT 100.00,
            `invite_title` VARCHAR(255) DEFAULT '',
            `invite_subtitle` VARCHAR(500) DEFAULT '',
            `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

        $c1 = @mysqli_query($con, "SHOW COLUMNS FROM `referral_settings` LIKE 'invite_title'");
        if ($c1 && mysqli_num_rows($c1) === 0) {
            @mysqli_query($con, "ALTER TABLE `referral_settings` ADD COLUMN `invite_title` VARCHAR(255) DEFAULT '', ADD COLUMN `invite_subtitle` VARCHAR(500) DEFAULT ''");
        }
        mysqli_query($con, "INSERT IGNORE INTO `referral_settings`(`id`, `referrer_reward`, `referee_discount`, `invite_title`, `invite_subtitle`) VALUES (1, 150.00, 100.00, '', '')");

        mysqli_query($con, "CREATE TABLE IF NOT EXISTS `referral_logs` (
            `id` INT(11) NOT NULL AUTO_INCREMENT,
            `referrer_user_id` VARCHAR(100) NOT NULL,
            `referred_user_id` VARCHAR(100) NOT NULL,
            `referral_code` VARCHAR(100) NOT NULL,
            `referrer_reward` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
            `referee_discount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
            `status` VARCHAR(30) NOT NULL DEFAULT 'credited',
            `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            KEY `idx_referrer_user` (`referrer_user_id`),
            KEY `idx_referred_user` (`referred_user_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    }
}

if (!function_exists('fm_find_user_row')) {
    function fm_find_user_row($con, $identifier) {
        $raw = trim((string)$identifier);
        if ($raw === '' || !$con) return null;

        $esc = mysqli_real_escape_string($con, $raw);
        $cleanDigits = preg_replace('/[^0-9]/', '', $raw);
        $last10 = strlen($cleanDigits) >= 10 ? substr($cleanDigits, -10) : $cleanDigits;

        $conds = [
            "CAST(`user_id` AS CHAR) = '$esc'",
            "`mobile` = '$esc'",
            "LOWER(TRIM(`email`)) = LOWER('$esc')",
        ];
        if (stripos($raw, 'usr_') !== 0 && !empty($last10) && strlen($last10) >= 7) {
            $esc10 = mysqli_real_escape_string($con, $last10);
            $conds[] = "`mobile` = '$esc10'";
            $conds[] = "RIGHT(REPLACE(REPLACE(REPLACE(`mobile`, '+', ''), ' ', ''), '-', ''), 10) = '$esc10'";
        }

        $sql = "SELECT * FROM `user` WHERE (" . implode(' OR ', $conds) . ") LIMIT 1";
        $res = mysqli_query($con, $sql);
        return ($res && mysqli_num_rows($res) > 0) ? mysqli_fetch_assoc($res) : null;
    }
}

if (!function_exists('fm_resolve_request_user')) {
    /** Try userid/user_id first, then fall back to phone/mobile and email so legacy sessions also resolve. */
    function fm_resolve_request_user($con, ?array $source = null) {
        $input = $source ?? $_POST;
        $candidates = [
            $input['userid'] ?? null,
            $input['user_id'] ?? null,
            $input['userId'] ?? null,
            $input['phone'] ?? null,
            $input['mobile'] ?? null,
            $input['mobileNumber'] ?? null,
            $input['email'] ?? null,
        ];
        foreach ($candidates as $cand) {
            if ($cand !== null && trim((string)$cand) !== '') {
                $row = fm_find_user_row($con, $cand);
                if ($row) return $row;
            }
        }
        return null;
    }
}

if (!function_exists('fm_record_wallet_tx')) {
    function fm_record_wallet_tx(
        $con,
        string $userId,
        string $txType,
        string $source,
        float $amount,
        string $title,
        string $description = '',
        string $referenceId = ''
    ): bool {
        if (!$con || $amount <= 0 || trim($userId) === '') return false;
        fm_ensure_wallet_and_referral_tables($con);

        $uidEsc = mysqli_real_escape_string($con, trim($userId));
        $typeEsc = mysqli_real_escape_string($con, $txType === 'debit' ? 'debit' : 'credit');
        $srcEsc = mysqli_real_escape_string($con, $source);
        $amtVal = round($amount, 2);
        $titleEsc = mysqli_real_escape_string($con, $title);
        $descEsc = mysqli_real_escape_string($con, $description);
        $refEsc = mysqli_real_escape_string($con, $referenceId);
        $nowEsc = date('Y-m-d H:i:s');

        $sql = "INSERT INTO `wallet_transactions`(`user_id`, `tx_type`, `source`, `amount`, `title`, `description`, `reference_id`, `created_at`)
                VALUES ('$uidEsc', '$typeEsc', '$srcEsc', '$amtVal', '$titleEsc', '$descEsc', '$refEsc', '$nowEsc')";
        return (bool)mysqli_query($con, $sql);
    }
}

if (!function_exists('fm_credit_user_wallet')) {
    function fm_credit_user_wallet(
        $con,
        string $userId,
        float $amount,
        string $source,
        string $title,
        string $description = '',
        string $referenceId = ''
    ): ?float {
        if (!$con || $amount <= 0 || trim($userId) === '') return null;
        fm_ensure_user_wallet_column($con);

        $uidEsc = mysqli_real_escape_string($con, trim($userId));
        $amtVal = round($amount, 2);
        $updSql = "UPDATE `user`
                   SET `wallet_balance` = ROUND(CAST(COALESCE(NULLIF(TRIM(`wallet_balance`), ''), '0') AS DECIMAL(10,2)) + $amtVal, 2)
                   WHERE `user_id` = '$uidEsc'";
        $run = mysqli_query($con, $updSql);
        if (!$run || mysqli_affected_rows($con) === 0) {
            return null;
        }
        fm_record_wallet_tx($con, $userId, 'credit', $source, $amtVal, $title, $description, $referenceId);

        $balRes = mysqli_query($con, "SELECT `wallet_balance` FROM `user` WHERE `user_id` = '$uidEsc' LIMIT 1");
        if ($balRes && $row = mysqli_fetch_assoc($balRes)) {
            return (float)$row['wallet_balance'];
        }
        return null;
    }
}

if (!function_exists('fm_refund_order_wallet_if_needed')) {
    function fm_refund_order_wallet_if_needed($con, array $orderRow): void {
        if (!fm_is_fruitmandi_client() || !$con) return;
        $walletUsed = round((float)($orderRow['wallet_used'] ?? 0), 2);
        if ($walletUsed <= 0) return;

        $idfr = trim((string)($orderRow['idfr'] ?? $orderRow['id'] ?? ''));
        $rawUid = trim((string)($orderRow['user_id'] ?? ''));
        if ($idfr === '' || $rawUid === '') return;

        $userRow = fm_find_user_row($con, $rawUid);
        if (!$userRow) return;
        $canonicalUid = (string)$userRow['user_id'];

        fm_ensure_wallet_and_referral_tables($con);
        $refEsc = mysqli_real_escape_string($con, $idfr);
        $chk = mysqli_query($con, "SELECT `id` FROM `wallet_transactions` WHERE `source` = 'order_refund' AND `reference_id` = '$refEsc' LIMIT 1");
        if ($chk && mysqli_num_rows($chk) > 0) {
            return; // already refunded
        }

        fm_credit_user_wallet(
            $con,
            $canonicalUid,
            $walletUsed,
            'order_refund',
            "Refund for Order #$idfr",
            'Order cancelled — wallet amount refunded',
            $idfr
        );
    }
}
