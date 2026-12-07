<?php
date_default_timezone_set("Asia/Kolkata");
header("Access-Control-Allow-Origin: *"); 
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
if (isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}
// Centralized Database Bootstrap
$bootstrap_paths = [
    __DIR__ . '/../../../config/db.php',
    __DIR__ . '/../../../../config/db.php',
    dirname(__DIR__, 3) . '/config/db.php',
];
$db_loaded = false;
foreach ($bootstrap_paths as $bp) {
    if (file_exists($bp)) {
        require_once $bp;
        $db_loaded = true;
        break;
    }
}
if (!$db_loaded) {
    $con = @mysqli_connect("localhost", "root", "", "mtn-fresh");
    if (!$con || mysqli_connect_errno()) {
        echo "Failed to connect to MySQL: " . mysqli_connect_error();
        exit();
    }
    mysqli_set_charset($con, 'utf8mb4');
}


   $raw_input = file_get_contents('php://input');
   $json_input = json_decode($raw_input, true);
   if (empty($_POST) && is_array($json_input)) {
       $_POST = $json_input;
   }
   $type = $_POST['type'] ?? $_GET['type'] ?? '';

   function base64_to_jpeg($base64_string, $output_file) {
    $ifp = fopen( $output_file, 'wb' ); 
    $data = explode( ',', $base64_string );
    fwrite( $ifp, base64_decode( $data[ 1 ] ) );
    fclose( $ifp ); 
    return $output_file; 
    }




    require_once dirname(__DIR__) . '/fm_wallet_helpers.php';
    $isFruitMandiClient = fm_is_fruitmandi_client();

        function fm_generate_unique_referral_code($con, $userIdSeed = null, $preferredDigits = null) {
            $prefix = 'OFFER-';
            $cleanPref = $preferredDigits ? preg_replace('/[^0-9A-Za-z]/', '', (string)$preferredDigits) : '';
            for ($attempt = 0; $attempt < 15; $attempt++) {
                if ($attempt === 0 && strlen($cleanPref) >= 3) {
                    $num = strtoupper(substr($cleanPref, -4));
                } elseif ($attempt === 0 && $userIdSeed && is_numeric($userIdSeed)) {
                    $num = str_pad(strval((int)$userIdSeed + 1000), 4, '0', STR_PAD_LEFT);
                } else {
                    $num = str_pad(strval(rand(1000, 9999)), 4, '0', STR_PAD_LEFT);
                }
                $candidate = $prefix . $num;
                $esc = mysqli_real_escape_string($con, $candidate);
                $chk = mysqli_query($con, "SELECT `user_id` FROM `user` WHERE `refrel_code` = '$esc' LIMIT 1");
                if (!$chk || mysqli_num_rows($chk) === 0) {
                    return $candidate;
                }
            }
            return $prefix . strtoupper(substr(uniqid(), -4));
        }

        function fm_apply_signup_referral($con, $newUserId, $newUserName, $enteredCode) {
        $cleanCode = strtoupper(trim((string)$enteredCode));
        if ($cleanCode === '') return;
        fm_ensure_wallet_and_referral_tables($con);
        $escCode = mysqli_real_escape_string($con, $cleanCode);
        $refRes = mysqli_query($con, "SELECT `user_id`, `full_name` FROM `user` WHERE UPPER(`refrel_code`) = '$escCode' LIMIT 1");
        if ((!$refRes || mysqli_num_rows($refRes) === 0) && strpos($cleanCode, 'OFFER-') === 0) {
            $trailing = preg_replace('/[^A-Za-z0-9]/', '', substr($cleanCode, 6));
            if (strlen($trailing) >= 3) {
                $dbiAlt = mysqli_real_escape_string($con, 'DBI' . $trailing);
                $mtnAlt = mysqli_real_escape_string($con, 'MTN' . $trailing);
                $altRes = mysqli_query($con, "SELECT `user_id`, `full_name` FROM `user` WHERE UPPER(`refrel_code`) IN ('$dbiAlt', '$mtnAlt')");
                if ($altRes && mysqli_num_rows($altRes) === 1) {
                    $refRes = $altRes;
                }
            }
        }
        if (!$refRes || mysqli_num_rows($refRes) === 0) return;
        $referrer = mysqli_fetch_assoc($refRes);
        $referrerId = (string)$referrer['user_id'];
        if ($referrerId === (string)$newUserId) return;

        $setRes = mysqli_query($con, "SELECT `referrer_reward`, `referee_discount` FROM `referral_settings` WHERE `id` = 1 LIMIT 1");
        $settings = ($setRes && mysqli_num_rows($setRes) > 0) ? mysqli_fetch_assoc($setRes) : ['referrer_reward' => 150, 'referee_discount' => 100];
        $referrerReward = (float)$settings['referrer_reward'];
        $refereeDiscount = (float)$settings['referee_discount'];
        $now = date('Y-m-d H:i:s');

        $escNewId = mysqli_real_escape_string($con, (string)$newUserId);
        $escRefId = mysqli_real_escape_string($con, $referrerId);
        $escNewName = mysqli_real_escape_string($con, $newUserName ?: 'Friend');

        mysqli_query($con, "INSERT INTO `referral_logs`(`referrer_user_id`, `referred_user_id`, `referral_code`, `referrer_reward`, `referee_discount`, `status`, `created_at`)
                            VALUES ('$escRefId', '$escNewId', '$escCode', '$referrerReward', '$refereeDiscount', 'credited', '$now')");

        if ($referrerReward > 0) {
            mysqli_query($con, "UPDATE `user` SET `wallet_balance` = COALESCE(`wallet_balance`, 0) + $referrerReward WHERE `user_id` = '$escRefId'");
            $tDesc = mysqli_real_escape_string($con, "Referral bonus from $escNewName joining");
            mysqli_query($con, "INSERT INTO `wallet_transactions`(`user_id`, `tx_type`, `source`, `amount`, `title`, `description`, `reference_id`, `created_at`)
                                VALUES ('$escRefId', 'credit', 'referral_bonus', '$referrerReward', 'Referral Bonus Received', '$tDesc', '$escCode', '$now')");
        }
        if ($refereeDiscount > 0) {
            mysqli_query($con, "UPDATE `user` SET `wallet_balance` = COALESCE(`wallet_balance`, 0) + $refereeDiscount WHERE `user_id` = '$escNewId'");
            mysqli_query($con, "INSERT INTO `wallet_transactions`(`user_id`, `tx_type`, `source`, `amount`, `title`, `description`, `reference_id`, `created_at`)
                                VALUES ('$escNewId', 'credit', 'referral_bonus', '$refereeDiscount', 'Welcome Referral Bonus', 'Credited on signup using referral code $escCode', '$escCode', '$now')");
        }
    }

    if($type == 'signup') {
        // Sanitize and validate inputs to prevent SQL Injection and Script Injection
        $fullName = mysqli_real_escape_string($con, strip_tags($_POST['fullName']));
        $email = mysqli_real_escape_string($con, strip_tags($_POST['email']));
        $mobileNumber = mysqli_real_escape_string($con, strip_tags($_POST['mobileNumber']));
        $password = mysqli_real_escape_string($con, strip_tags($_POST['password']));
        $deviceID = mysqli_real_escape_string($con, strip_tags($_POST['DeviceToken'] ?? '')); 
        $byRefrelCode = mysqli_real_escape_string($con, strip_tags($_POST['refrelCode'] ?? '')); 

        // Server-side Validation
        if (!preg_match('/^[0-9]{10}$/', $mobileNumber)) {
            echo "Invalid mobile number. Must be 10 digits.";
            exit();
        }

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            echo "Invalid email format.";
            exit();
        }

        if (empty($fullName) || strlen($fullName) < 2) {
            echo "Full name is too short.";
            exit();
        }

        $walletBalance = 0; 
        $status = 'true'; 
        $date = date('Y-m-d H:i:s'); 
        $prefix = strtoupper(substr(function_exists('getAppEnv') ? getAppEnv('APP_NAME', 'MTN') : 'MTN', 0, 3)); 
    //  $hashedPassword = password_hash($password, PASSWORD_BCRYPT);
        $checkMobileQuery = "SELECT * FROM `user` WHERE `mobile` = '$mobileNumber'";
        $mobileCheckResult = mysqli_query($con, $checkMobileQuery);
        
        // if($byRefrelCode){
        //     echo 'yes';
        // }else{
        //      echo 'no';
        // }
        // exit; 
        
        if(mysqli_num_rows($mobileCheckResult) > 0) {
            echo "Mobile number already exists.";
            exit();
        }
    
        // Generate a unique referral code
        if ($isFruitMandiClient) {
            $referralCode = fm_generate_unique_referral_code($con);
        } else {
            do {
                $uniqueNumber = str_pad(rand(0, 9999), 4, '0', STR_PAD_LEFT); // Random 4-digit number
                $referralCode = $prefix . $uniqueNumber;
        
                $checkReferralQuery = "SELECT * FROM `user` WHERE `refrel_code` = '$referralCode'";
                $referralCheckResult = mysqli_query($con, $checkReferralQuery);
            } while(mysqli_num_rows($referralCheckResult) > 0);
        }
    
        // Insert the user data
        $query = "INSERT INTO `user`(`full_name`, `mobile`, `email`, `password`, `refrel_code`, `wallet_balance`, `device_id`, `user_mode`, `status`, `date`) 
                  VALUES ('$fullName', '$mobileNumber', '$email', '$password', '$referralCode', '$walletBalance', '$deviceID', '', '$status', '$date')";
        $run = mysqli_query($con, $query);
    
        if($run) {
            if ($isFruitMandiClient && !empty($byRefrelCode)) {
                fm_apply_signup_referral($con, mysqli_insert_id($con), $fullName, $byRefrelCode);
            }
            echo "success";
            
            
            
        } else {
            echo "error";
        }
    }
    


        else if($type == 'login'){
            $identifier = mysqli_real_escape_string($con, strip_tags($_POST['email'] ?? $_POST['identifier'] ?? $_POST['mobileNumber'] ?? ''));
            $password = mysqli_real_escape_string($con, strip_tags($_POST['password']));
            $DeviceToken = mysqli_real_escape_string($con, strip_tags($_POST['DeviceToken'] ?? ''));

            $cleanPhone = preg_replace('/[^0-9]/', '', $identifier);
            if (strlen($cleanPhone) >= 10) {
                $cleanPhone = substr($cleanPhone, -10);
            }

            $checkUserQuery = "SELECT * FROM `user` WHERE `email` = '$identifier' OR `mobile` = '$identifier' OR `mobile` = '$cleanPhone' LIMIT 1";
            $userCheckResult = mysqli_query($con, $checkUserQuery);
            $data = [];
            if(mysqli_num_rows($userCheckResult) > 0) {
                $row = mysqli_fetch_assoc($userCheckResult);
                if($password == $row['password']){
                    $uMobile = $row['mobile'];
                    if ($isFruitMandiClient) {
                        $curCode = strtoupper(trim((string)($row['refrel_code'] ?? '')));
                        if ($curCode === '' || strpos($curCode, 'MTN') === 0 || strpos($curCode, 'DBI') === 0 || strpos($curCode, 'FRUIT-') === 0) {
                            $legacyDigits = preg_replace('/^[A-Z-]+/', '', $curCode);
                            $upgradedCode = fm_generate_unique_referral_code($con, $row['user_id'], $legacyDigits);
                            $escUpgraded = mysqli_real_escape_string($con, $upgradedCode);
                            $uidEsc = mysqli_real_escape_string($con, (string)$row['user_id']);
                            mysqli_query($con, "UPDATE `user` SET `refrel_code` = '$escUpgraded' WHERE `user_id` = '$uidEsc'");
                            $row['refrel_code'] = $upgradedCode;
                        }
                    }
                    $update = "UPDATE `user` SET `device_id`='$DeviceToken' WHERE mobile ='$uMobile'";
                    $run = mysqli_query($con, $update);
                    $data = [
                        'message' => 'success',
                        'data' => $row,
                    ];
                    echo json_encode($data);
                }else{
                    $data = [
                        'message' => 'Incorrect passsword',
                    ];
                    echo json_encode($data);
                }
            }else{
                $data = [
                    'message' => 'Account does not exist with this email or mobile',
                ];
                echo json_encode($data);
                exit();
            }

        }

        else if($type == 'wsignup') {
        $fullName = mysqli_real_escape_string($con, strip_tags($_POST['fullName']));
        $email = mysqli_real_escape_string($con, strip_tags($_POST['email']));
        $mobileNumber = mysqli_real_escape_string($con, strip_tags($_POST['mobileNumber']));
        $password = mysqli_real_escape_string($con, strip_tags($_POST['password']));
        $deviceID = mysqli_real_escape_string($con, strip_tags($_POST['deviceID'] ?? '')); 
        $byRefrelCode = mysqli_real_escape_string($con, strip_tags($_POST['refrelCode'] ?? ''));
        $walletBalance = 0; // Initial wallet balance
        $status = 'true'; // Active user
        $date = date('Y-m-d H:i:s'); // Current date and time
        $prefix = strtoupper(substr(function_exists('getAppEnv') ? getAppEnv('APP_NAME', 'MTN') : 'MTN', 0, 3)); // Client prefix for referral code

        if(empty($email) || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            echo "Valid email is required.";
            exit();
        }

        $checkEmailQuery = "SELECT * FROM `user` WHERE `email` = '$email'";
        $emailCheckResult = mysqli_query($con, $checkEmailQuery);
        if(mysqli_num_rows($emailCheckResult) > 0) {
            echo "Email already exists. Please log in.";
            exit();
        }

        $checkMobileQuery = "SELECT * FROM `user` WHERE `mobile` = '$mobileNumber'";
        $mobileCheckResult = mysqli_query($con, $checkMobileQuery);
    
        if(mysqli_num_rows($mobileCheckResult) > 0) {
            echo "Mobile number already exists.";
            exit();
        }
    
        // Generate a unique referral code
        if ($isFruitMandiClient) {
            $referralCode = fm_generate_unique_referral_code($con);
        } else {
            do {
                $uniqueNumber = str_pad(rand(0, 9999), 4, '0', STR_PAD_LEFT); // Random 4-digit number
                $referralCode = $prefix . $uniqueNumber;
        
                $checkReferralQuery = "SELECT * FROM `user` WHERE `refrel_code` = '$referralCode'";
                $referralCheckResult = mysqli_query($con, $checkReferralQuery);
            } while(mysqli_num_rows($referralCheckResult) > 0);
        }
    
        // Insert the user data
        $query = "INSERT INTO `user`(`full_name`, `mobile`, `email`, `password`, `refrel_code`, `wallet_balance`, `device_id`, `user_mode`, `status`, `date`) 
                  VALUES ('$fullName', '$mobileNumber', '$email', '$password', '$referralCode', '$walletBalance', '$deviceID', '', '$status', '$date')";
        $run = mysqli_query($con, $query);
    
        if($run) {
            if ($isFruitMandiClient && !empty($byRefrelCode)) {
                fm_apply_signup_referral($con, mysqli_insert_id($con), $fullName, $byRefrelCode);
            }
            echo "success";
        } else {
            echo "error";
        }
    }
    


        else if($type == 'wlogin'){
            $mobileNumber = $_POST['mobileNumber'];
            $password = $_POST['password'];

        $checkMobileQuery = "SELECT * FROM `user` WHERE `mobile` = '$mobileNumber'";
        $mobileCheckResult = mysqli_query($con, $checkMobileQuery);
      $data = [];
        if(mysqli_num_rows($mobileCheckResult) > 0) {
            $row=mysqli_fetch_assoc($mobileCheckResult);
             $hashedPasswordFromDb = $row['password'];
            if($password==$row['password']){
                
                 $data = [
                'message' => 'success',
                'data' => $row,
            ];
            echo json_encode($data);
                
            }else{
                // echo 'Incorrect passsword';
                 $data = [
                'message' => 'Incorrect passsword',
            ];
            echo json_encode($data);
            }
        }else{
                $data = [
                'message' => 'Mobile number does not exists',
            ];
            echo json_encode($data);
            // echo "Mobile number does not exists.";
            exit();
        }

        }

        if ($type == 'passwordRetrieve') {
            $rawId = trim($_POST['mobileNumber'] ?? $_POST['identifier'] ?? '');
            $isEmail = (strpos($rawId, '@') !== false && filter_var($rawId, FILTER_VALIDATE_EMAIL));
            $escId = mysqli_real_escape_string($con, strip_tags($rawId));

            if ($isEmail) {
                $checkUserQuery = "SELECT * FROM `user` WHERE LOWER(TRIM(`email`)) = LOWER(TRIM('$escId')) LIMIT 1";
            } else {
                $cleanPhone = preg_replace('/[^0-9]/', '', $rawId);
                if (strlen($cleanPhone) >= 10) {
                    $cleanPhone = substr($cleanPhone, -10);
                }
                $cleanEsc = mysqli_real_escape_string($con, $cleanPhone);
                $checkUserQuery = "SELECT * FROM `user` WHERE `mobile` = '$cleanEsc' OR `mobile` = '$escId' OR `mobile` = '+91$cleanEsc' LIMIT 1";
            }

            $mobileCheckResult = mysqli_query($con, $checkUserQuery);
            if ($mobileCheckResult && mysqli_num_rows($mobileCheckResult) > 0) {
                $row = mysqli_fetch_assoc($mobileCheckResult);
                $email = $isEmail ? $rawId : trim($row['email'] ?? '');
                $userName = trim($row['full_name'] ?? 'Customer');
                $password = $row['password'];

                if (empty($email) || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
                    echo "No registered email found for this user.";
                    exit();
                }

                require_once __DIR__ . '/mail_service.php';
                $mailResult = sendPasswordResetOtpEmail($email, $userName, $password, $con);
                if ($mailResult['success']) {
                    echo "success";
                } else {
                    echo "Email could not be sent: " . ($mailResult['message'] ?? 'SMTP Error');
                }
            } else {
                echo "Account does not exist with this mobile or email.";
                exit();
            }
        }
        else if ($type == 'resetPassword') {
            $rawId = trim($_POST['identifier'] ?? $_POST['mobileNumber'] ?? $_POST['email'] ?? '');
            $newPassword = mysqli_real_escape_string($con, strip_tags($_POST['newPassword'] ?? $_POST['password'] ?? ''));

            if (empty($rawId) || empty($newPassword)) {
                echo json_encode(['message' => 'Identifier and new password are required']);
                exit();
            }

            $isEmail = (strpos($rawId, '@') !== false && filter_var($rawId, FILTER_VALIDATE_EMAIL));
            $escId = mysqli_real_escape_string($con, strip_tags($rawId));

            if ($isEmail) {
                $checkUser = "SELECT * FROM `user` WHERE LOWER(TRIM(`email`)) = LOWER(TRIM('$escId')) LIMIT 1";
            } else {
                $cleanPhone = preg_replace('/[^0-9]/', '', $rawId);
                if (strlen($cleanPhone) >= 10) {
                    $cleanPhone = substr($cleanPhone, -10);
                }
                $cleanEsc = mysqli_real_escape_string($con, $cleanPhone);
                $checkUser = "SELECT * FROM `user` WHERE `mobile` = '$cleanEsc' OR `mobile` = '$escId' OR `mobile` = '+91$cleanEsc' LIMIT 1";
            }

            $res = mysqli_query($con, $checkUser);
            if ($res && mysqli_num_rows($res) > 0) {
                $uRow = mysqli_fetch_assoc($res);
                $uId = $uRow['id'] ?? '';
                $uMobile = $uRow['mobile'] ?? '';
                $uEmail = $uRow['email'] ?? '';

                if (!empty($uId)) {
                    $updateQ = "UPDATE `user` SET `password` = '$newPassword' WHERE `id` = '$uId'";
                } else if (!empty($uMobile)) {
                    $updateQ = "UPDATE `user` SET `password` = '$newPassword' WHERE `mobile` = '$uMobile'";
                } else {
                    $updateQ = "UPDATE `user` SET `password` = '$newPassword' WHERE `email` = '$uEmail'";
                }

                if (mysqli_query($con, $updateQ)) {
                    $uRow['password'] = $newPassword;
                    echo json_encode(['message' => 'success', 'data' => $uRow]);
                } else {
                    echo json_encode(['message' => 'Failed to update password']);
                }
            } else {
                echo json_encode(['message' => 'Account not found with this mobile or email']);
            }
            exit();
        }
        else if ($type == 'sendOtp') {
            $rawId = trim($_POST['identifier'] ?? '');
            if (empty($rawId)) {
                echo json_encode(['success' => false, 'message' => 'Please enter a valid email or mobile number.']);
                exit();
            }

            $isEmail = (strpos($rawId, '@') !== false && filter_var($rawId, FILTER_VALIDATE_EMAIL));
            $escId = mysqli_real_escape_string($con, strip_tags($rawId));

            if ($isEmail) {
                // User provided an Email: Find account strictly by email
                $checkUser = "SELECT * FROM `user` WHERE LOWER(TRIM(`email`)) = LOWER(TRIM('$escId')) LIMIT 1";
            } else {
                // User provided a Mobile Number: Find account strictly by 10-digit phone
                $cleanPhone = preg_replace('/[^0-9]/', '', $rawId);
                if (strlen($cleanPhone) >= 10) {
                    $cleanPhone = substr($cleanPhone, -10);
                }
                if (empty($cleanPhone) || strlen($cleanPhone) < 10) {
                    echo json_encode(['success' => false, 'message' => 'Please enter a valid 10-digit mobile number or email address.']);
                    exit();
                }
                $cleanEsc = mysqli_real_escape_string($con, $cleanPhone);
                $checkUser = "SELECT * FROM `user` WHERE `mobile` = '$cleanEsc' OR `mobile` = '$escId' OR `mobile` = '+91$cleanEsc' LIMIT 1";
            }

            $res = mysqli_query($con, $checkUser);
            if (!$res || mysqli_num_rows($res) === 0) {
                echo json_encode(['success' => false, 'message' => 'This mobile number / email is not registered with us. Please sign up.']);
                exit();
            }
            $uRow = mysqli_fetch_assoc($res);
            $userName   = trim($uRow['full_name'] ?? 'Customer');
            $userMobile = trim($uRow['mobile'] ?? '');
            $userIdKey  = !empty($uRow['id']) ? (string)$uRow['id'] : $userMobile;

            // Target recipient email: if user typed email directly, send to it; otherwise send to registered user email
            if ($isEmail) {
                $targetEmail = $rawId;
            } else {
                $targetEmail = trim($uRow['email'] ?? '');
            }

            if (empty($targetEmail) || !filter_var($targetEmail, FILTER_VALIDATE_EMAIL)) {
                echo json_encode([
                    'success' => false, 
                    'message' => 'No registered email found for mobile ' . $userMobile . '. Please contact support.'
                ]);
                exit();
            }

            // Generate 4-digit OTP
            $otp = str_pad(rand(0, 9999), 4, '0', STR_PAD_LEFT);
            $expiresAt = date('Y-m-d H:i:s', time() + 600); // 10-minute expiry

            // Store OTP in database
            mysqli_query($con, "CREATE TABLE IF NOT EXISTS `otp_tokens` (
                `id` INT AUTO_INCREMENT PRIMARY KEY,
                `user_id` VARCHAR(191) NOT NULL,
                `otp` VARCHAR(6) NOT NULL,
                `expires_at` DATETIME NOT NULL,
                `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
                UNIQUE KEY `uid` (`user_id`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

            // Store OTP under all matching user identifiers
            $cleanPhoneKey = !empty($userMobile) ? substr(preg_replace('/[^0-9]/', '', $userMobile), -10) : '';
            $keysToSave = array_unique(array_filter([$rawId, $targetEmail, $userMobile, $cleanPhoneKey, $userIdKey]));
            foreach ($keysToSave as $k) {
                $kEsc = mysqli_real_escape_string($con, $k);
                $upsert = "INSERT INTO `otp_tokens` (`user_id`, `otp`, `expires_at`) VALUES ('$kEsc', '$otp', '$expiresAt')
                           ON DUPLICATE KEY UPDATE `otp` = '$otp', `expires_at` = '$expiresAt', `created_at` = NOW()";
                mysqli_query($con, $upsert);
            }

            // Send OTP Email via PHPMailer SMTP service
            require_once __DIR__ . '/mail_service.php';
            $mailResult = sendPasswordResetOtpEmail($targetEmail, $userName, $otp, $con);

            if ($mailResult['success']) {
                echo json_encode([
                    'success' => true, 
                    'message' => 'OTP sent to ' . $targetEmail, 
                    'email' => $targetEmail
                ]);
            } else {
                echo json_encode([
                    'success' => false, 
                    'message' => 'Could not send OTP email: ' . ($mailResult['message'] ?? 'SMTP Error') . '. Please verify mail service settings.',
                    'email' => $targetEmail,
                    'mail_error' => $mailResult['error'] ?? null,
                ]);
            }
            exit();
        }

        else if ($type == 'verifyOtp') {
            $rawId = trim($_POST['identifier'] ?? '');
            $otp   = trim($_POST['otp'] ?? '');

            if (empty($rawId) || empty($otp)) {
                echo json_encode(['success' => false, 'message' => 'Identifier and OTP are required.']);
                exit();
            }

            $isEmail = (strpos($rawId, '@') !== false && filter_var($rawId, FILTER_VALIDATE_EMAIL));
            $escId = mysqli_real_escape_string($con, strip_tags($rawId));
            $escOtp = mysqli_real_escape_string($con, strip_tags($otp));

            if ($isEmail) {
                $findUser = "SELECT * FROM `user` WHERE LOWER(TRIM(`email`)) = LOWER(TRIM('$escId')) LIMIT 1";
            } else {
                $cleanPhone = preg_replace('/[^0-9]/', '', $rawId);
                if (strlen($cleanPhone) >= 10) {
                    $cleanPhone = substr($cleanPhone, -10);
                }
                $cleanEsc = mysqli_real_escape_string($con, $cleanPhone);
                $findUser = "SELECT * FROM `user` WHERE `mobile` = '$cleanEsc' OR `mobile` = '$escId' OR `mobile` = '+91$cleanEsc' LIMIT 1";
            }

            $uRes = mysqli_query($con, $findUser);
            if (!$uRes || mysqli_num_rows($uRes) === 0) {
                echo json_encode(['success' => false, 'message' => 'Account not found.']);
                exit();
            }
            $uRow      = mysqli_fetch_assoc($uRes);
            $userIdKey = !empty($uRow['id']) ? (string)$uRow['id'] : (string)$uRow['mobile'];
            $uMobile   = $uRow['mobile'] ?? '';
            $uEmail    = $uRow['email'] ?? '';
            $cleanMobile = !empty($uMobile) ? substr(preg_replace('/[^0-9]/', '', $uMobile), -10) : '';

            $now = date('Y-m-d H:i:s');
            $keysToCheck = array_unique(array_filter([$rawId, $uEmail, $uMobile, $cleanMobile, $userIdKey]));
            $escapedKeys = "'" . implode("','", array_map(function($k) use ($con) { return mysqli_real_escape_string($con, $k); }, $keysToCheck)) . "'";

            $checkOtp = "SELECT * FROM `otp_tokens` WHERE `user_id` IN ($escapedKeys) AND `otp` = '$escOtp' AND `expires_at` > '$now' LIMIT 1";
            $otpRes   = mysqli_query($con, $checkOtp);
            if ($otpRes && mysqli_num_rows($otpRes) > 0) {
                // Invalidate OTP after successful verification
                mysqli_query($con, "DELETE FROM `otp_tokens` WHERE `user_id` IN ($escapedKeys)");
                echo json_encode(['success' => true, 'message' => 'OTP verified successfully.']);
            } else {
                echo json_encode(['success' => false, 'message' => 'Invalid or expired OTP. Please try again.']);
            }
            exit();
        }

        else if ($type == 'checkUser') {
            $rawId = trim($_POST['identifier'] ?? $_POST['mobileNumber'] ?? $_POST['email'] ?? '');
            if (empty($rawId)) {
                echo json_encode(['status' => 'error', 'exists' => false, 'message' => 'Please enter a valid mobile number or email.']);
                exit();
            }

            $isEmail = (strpos($rawId, '@') !== false && filter_var($rawId, FILTER_VALIDATE_EMAIL));
            $escId = mysqli_real_escape_string($con, strip_tags($rawId));

            if ($isEmail) {
                $checkUser = "SELECT * FROM `user` WHERE LOWER(TRIM(`email`)) = LOWER(TRIM('$escId')) LIMIT 1";
            } else {
                $cleanPhone = preg_replace('/[^0-9]/', '', $rawId);
                if (strlen($cleanPhone) >= 10) {
                    $cleanPhone = substr($cleanPhone, -10);
                }
                $cleanEsc = mysqli_real_escape_string($con, $cleanPhone);
                $checkUser = "SELECT * FROM `user` WHERE `mobile` = '$cleanEsc' OR `mobile` = '$escId' OR `mobile` = '+91$cleanEsc' LIMIT 1";
            }

            $res = mysqli_query($con, $checkUser);
            if ($res && mysqli_num_rows($res) > 0) {
                $uRow = mysqli_fetch_assoc($res);
                echo json_encode(['status' => 'success', 'exists' => true, 'data' => $uRow]);
            } else {
                echo json_encode(['status' => 'not_found', 'exists' => false, 'message' => 'This mobile number / email is not registered with us. Please sign up.']);
            }
            exit();
        }
        
        




 
    else if($type =='loadCategory'){
        $rows = [];
        $query="SELECT * FROM `category` WHERE status = 'true' ORDER BY `id` ASC";

        $run=mysqli_query($con,$query);

        if($run){
            while($row=mysqli_fetch_assoc($run)){
                $rows[]=$row;
            } 	
            echo json_encode($rows);
        }else{
            echo "error";
        }
    }
    
    else if($type =='fetchCategory'){
        
    $cat_id =$_POST['cat_id'];
    $query="SELECT * FROM `category` WHERE id ='$cat_id'"; 
    $run=mysqli_query($con,$query);
    if($run){
        while($row=mysqli_fetch_assoc($run)){
            $rows[]=$row;
        }; 	
        echo json_encode($rows);
    }else{
        echo "error";
    }
    }

    else if($type =='getCategoryDetails'){
        $cat_id=$_POST['cat_id'];
    $query="SELECT * FROM `category` WHERE `id`='$cat_id'";
    $run=mysqli_query($con,$query);
    if($run){
        while($row=mysqli_fetch_assoc($run)){
            $rows[]=$row;
        }; 	
        echo json_encode($rows);
    }else{
        echo "error";
    }
    }

    else if($type =='getSubCategoryDetails'){
        $cat_id=$_POST['cat_id'];
        $query="SELECT  * FROM subcategory WHERE `under_category`= '$cat_id' ORDER BY `id` ASC";
        $run=mysqli_query($con,$query);
        if(mysqli_num_rows($run)>0){
            while($row=mysqli_fetch_assoc($run)){
                $rows[]=$row;
            }; 	
            echo json_encode($rows);
        }else{
            echo "error";
        }
        }

    else if($type =='getCategoryProduct'){
        $cat_id=$_POST['cat_id'];
        $query="SELECT * FROM product WHERE `under_category`='$cat_id' AND `status`='true' ORDER BY `p_id` ASC"; 
        $run=mysqli_query($con,$query);
        if(mysqli_num_rows($run)>0){
            while($row=mysqli_fetch_assoc($run)){
                $rows[]=$row;
            }; 	
            echo json_encode($rows);
        }else{
            echo "error";
        }
        }




    else if($type =='loadSubCategory'){

        $query="SELECT  subcategory.*, category.name AS category_name FROM subcategory JOIN category ON subcategory.under_category = category.id WHERE subcategory.status = 'true' ORDER BY `id` ASC"; 
    
        $run=mysqli_query($con,$query);
    
        if($run){
            if ($isFruitMandiClient) {
                header('Content-Type: application/json');
                $rows = [];
            }
            while($row=mysqli_fetch_assoc($run)){
                $rows[]=$row;
            }; 	
            echo json_encode($rows);
        }else{
            echo "error";
        }
        }
   



      

     

       



      

        else if($type=='loadProduct' || $type=='loadProducts'){
            $query="SELECT * FROM `product` WHERE status ='true' ORDER BY `p_id` ASC";

            $run=mysqli_query($con,$query);
        
            if($run){
                while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows);
            }else{
                echo "error";
            }
        }

       

        else if($type =='loadBanner'){
            if ($isFruitMandiClient) {
                header('Content-Type: application/json');
                header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
                $statusCond = "LOWER(TRIM(b.status)) IN ('true', '1')";
            } else {
                $statusCond = "b.status = 'true'";
            }

            $query = "SELECT DISTINCT 
            b.*, 
            c.name AS category_name, 
            s.name AS subcategory_name 
          FROM 
            banner b 
          LEFT JOIN 
            category c ON b.under_category = c.id 
          LEFT JOIN 
            subcategory s ON b.uder_subcategory = s.id 
          WHERE  
            (b.under_category IS NOT NULL OR b.uder_subcategory IS NOT NULL OR LOWER(TRIM(b.type)) = 'last') 
            AND $statusCond 
          ORDER BY 
            b.b_id DESC"; 
        
            $run=mysqli_query($con,$query);
        
            if($run && mysqli_num_rows($run)>0){
                $rows = [];
                while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }
                echo json_encode($rows);
            }else{
                echo $isFruitMandiClient ? json_encode([]) : "error";
            }
            }

          

            // load all category 

            else if($type=='loadAllCategory'){
                $sql = "SELECT c.id, c.name, s.id as subcat_id, s.name as subcat_name,s.image_path 
                        FROM category c 
                        LEFT JOIN subcategory s ON c.id = s.under_category WHERE s.status='true'
                        ORDER BY c.id";

                $result = $con->query($sql);

                $data = [];
                $current_catid = null;

                while ($row = $result->fetch_assoc()) {
                    // If a new category is encountered
                    if ($current_catid !== $row['id']) {
                        $current_catid = $row['id'];
                        $data[] = [
                            'catid' => $row['id'],
                            'cat_name' => $row['name'],
                            'subcategory' => []
                        ];
                    }
            // Add subcategory if it exists
                if (!empty($row['subcat_id'])) {
                    $data[count($data) - 1]['subcategory'][] = [
                        'subcatid' => $row['subcat_id'],
                        'subcat_name' => $row['subcat_name'],
                        'image_path' => $row['image_path']
                    ];
                }
            }

            echo json_encode($data, JSON_PRETTY_PRINT);
            }

        //    loadSingleProductDetails

        else if($type=='loadSingleProductDetails'){
            $p_id=$_POST['p_id'];
            $query="SELECT * FROM `product`  WHERE `p_id` = '$p_id'";
            $run=mysqli_query($con,$query);
            if($run){
                while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows);
            }else{
                echo "error";
            }
        }

        else if($type=='loadSingleProductImage'){
            $p_id=$_POST['p_id'];
            $query="SELECT * FROM `product_img`  WHERE `product_id` = '$p_id'";
            $run=mysqli_query($con,$query);
            if($run){
                while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows);
            }else{
                echo "error";
            }
        }



        // loadBrands
        else if ($type =='loadBrands'){
          
            $query="SELECT * FROM `brands` WHERE status ='true' ORDER BY `id` ASC";
            $run=mysqli_query($con,$query);
            if(mysqli_num_rows($run)>0){
                while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows);
            }else{
                echo "error";
            }
        }


        else if ($type =='loadSelectedProduct'){
          
            $cat_id=$_POST['cat_id'];
            $productType=$_POST['productType'];
            $query="SELECT * FROM `product` WHERE $productType ='$cat_id' AND status='true' ORDER BY `p_id` DESC";

            $run=mysqli_query($con,$query);
        
            if(mysqli_num_rows($run)>0){
                while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows);
            }else{
                echo "error";
            }

        }
        
        else if ($type =='productSearch'){
          
            // $cat_id=$_POST['cat_id'];
            $searchInput=$_POST['searchInput'];
            $query = "SELECT * FROM `product` WHERE `name` LIKE '%$searchInput%' AND status='true' ORDER BY `p_id` ASC";

            $run=mysqli_query($con,$query);
        
            if(mysqli_num_rows($run)>0){
                while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows);
            }else{
                echo "error";
            }

        }
        
        else if ($type =='loadAllSubCategory'){
          
            $cat_id=$_POST['cat_id'];
            $productType=$_POST['productType'];
            $query="SELECT * FROM `subcategory` WHERE $productType ='$cat_id' ORDER BY `id` ASC";

            $run=mysqli_query($con,$query);
        
            if(mysqli_num_rows($run)>0){
                while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows);
            }else{
                echo "error";
            }

        }

        if ($type== 'getSuggestedProduct') {
            // Decode product IDs
            $product_ids = isset($_POST['product_ids']) ? json_decode($_POST['product_ids'], true) : null;
        
            // Validate product_ids
            if (!is_array($product_ids) || empty($product_ids)) {
                die("error");
            }
        
            // Prepare query
            $placeholders = implode(',', array_map('intval', $product_ids));

            // echo $placeholders; die();
             $query = "
    SELECT 
        p.*,
        c.name as cat_name
    FROM product p
    LEFT JOIN category c ON p.under_category = c.id
    WHERE p.p_id IN ($placeholders)
    AND p.status = 'true'
";
        
            // Execute query
            $result = mysqli_query($con, $query);
        
            if ($result) {
                $products = []; 
                while ($row = mysqli_fetch_assoc($result)) {
                    $products[] = $row;
                }
                echo json_encode($products);
            } else {
                echo "error"; 
            }
        }   
        
        if ($type== 'loadBestSellingProduct') {
           
            $query = "SELECT * FROM product WHERE btitle1='true' OR btitle2='true' OR btitle3='true' OR btitle4='true' OR btitle5='true' OR btitle6='true'"; 
        
            // Execute query
            $result = mysqli_query($con, $query);
        
            if (mysqli_num_rows($result)>0) {
                $products = []; 
                while ($row = mysqli_fetch_assoc($result)) {
                    $products[] = $row;
                }
                echo json_encode($products);
            } else {
                echo 'error';
            }
        } 
        
        if ($type== 'loadBestSellingProduct2' || $type == 'loadDiscoverNewFinds') {
           
            $query = "SELECT * FROM product WHERE (dtitle1='true' OR dtitle2='true' OR dtitle3='true' OR dtitle4='true' OR dtitle5='true' OR dtitle6='true') AND status='true' ORDER BY p_id DESC"; 
        
            // Execute query
            $result = mysqli_query($con, $query);
        
            if (mysqli_num_rows($result)>0) {
                $products = []; 
                while ($row = mysqli_fetch_assoc($result)) {
                    $products[] = $row;
                }
                echo json_encode($products);
            } else {
                echo 'error';
            }
        } 
        
        if ($type== 'topProduct') {
           $cat_id=$_POST['cat_id'];
            $subcat_id=$_POST['subcat_id'];
           $query = "SELECT * FROM product 
          WHERE (btitle1='true' OR btitle2='true' OR btitle3='true' OR btitle4='true' OR btitle5='true' OR btitle6='true' OR 
                 title1='true' OR title2='true' OR title3='true' OR title4='true' OR title5='true' OR title6='true') 
          AND under_category='$cat_id' AND under_subcategory !='$subcat_id' AND status='true'"; 
        
            $result = mysqli_query($con, $query);
        
            if (mysqli_num_rows($result)>0) {
                $products = []; 
                while ($row = mysqli_fetch_assoc($result)) {
                    $products[] = $row;
                }
                echo json_encode($products);
            } else {
                echo 'error';
            }
        } 
        
        if ($type== 'recommendedProduct') {
           $subcat_id=$_POST['subcat_id'];
           $query = "SELECT * FROM product WHERE under_subcategory='$subcat_id' AND status='true'";
            $result = mysqli_query($con, $query);
            if (mysqli_num_rows($result)>0) {
                $products = []; 
                while ($row = mysqli_fetch_assoc($result)) {
                    $products[] = $row;
                }
                echo json_encode($products);
            } else {
                echo 'error';
            }
        } 
        
        if ($type== 'getProductVarient') {
            
              $p_id=$_POST['p_id'];
            $query = "SELECT * FROM varient WHERE product_id='$p_id'"; 
        
            // Execute query
            $result = mysqli_query($con, $query);
        
            if (mysqli_num_rows($result)>0) {
                $products = []; 
                while ($row = mysqli_fetch_assoc($result)) {
                    $products[] = $row;
                }
                echo json_encode($products);
            } else {
                echo 'error';
            }
        } 
        
        // fetch user location
        
          else if ($type =='fetchUserLocation'){
           
            $userId=$_POST['userId'];
   
            $query="SELECT * FROM `location` WHERE user_id ='$userId' ORDER BY `id` ASC LIMIT 1";

            $run=mysqli_query($con,$query);
        
            if(mysqli_num_rows($run)>0){ 
                while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows);
            }else{
                echo "error";
            }

        }
        
          else if ($type =='insertUserLocation'){
           
            $userId=$_POST['userId'];
            $city=$_POST['city'];
            $state=$_POST['state'];
            $postalCode=$_POST['postalCode'];
            $area=$_POST['area'];
            $date = date('Y-m-d H:i:s');
            
            $query="INSERT INTO `location`(`user_id`, `city`, `state`, `pin_code`, `area`, `date`) VALUES ('$userId','$city','$state','$postalCode','$area','$date')";
            $run=mysqli_query($con,$query);
        
            if($run){ 
               echo "success";
            }else{
                echo "error";
            }

        }
        
        // add to cart
          else if ($type =='addToCart'){
           
            $userId=$_POST['userId'];
            $idfr=$_POST['idfr'];
            $p_id=$_POST['p_id']; 
            // $name=$_POST['name'];
            $name = mysqli_real_escape_string($con, $_POST['name']);
            $image_path=$_POST['image_path'];
            $quantity=$_POST['quantity'];
            $unit=$_POST['unit'];
            $purchase_price=$_POST['purchase_price'];
            $selling_price=$_POST['selling_price'];
            $mrp=$_POST['mrp'];
            $nop=$_POST['nop'];
            $isvarient=$_POST['isvarient'];
            $vid = isset($_POST['vid']) ? $_POST['vid'] : '';
            $idfr = !empty($_POST['idfr']) ? $_POST['idfr'] : 'active_cart';
            $date = date('Y-m-d H:i:s');
            $query="SELECT * FROM `cart` WHERE user_id ='$userId' AND p_id = '$p_id' AND vid='$vid' AND status = 'true'"; 
            $run=mysqli_query($con,$query);
            if(mysqli_num_rows($run)==0){
                
              $sql="INSERT INTO `cart`(`user_id`, `idfr`, `p_id`, `name`, `image_path`, `quantity`, `unit`, `nop`, `purchase_price`, `selling_price`, `mrp`, `isvarient`, `status`, `date`,`vid`) VALUES ('$userId','$idfr','$p_id','$name','$image_path','$quantity','$unit','$nop','$purchase_price','$selling_price','$mrp','$isvarient','true','$date','$vid')";
                 $run1=mysqli_query($con,$sql);
                 if($run1){ 
                     echo "success";
                 }else{ 
                     echo "error"; 
                 }
              
            }else{
                $sql="UPDATE `cart` SET `nop`='$nop', `selling_price`='$selling_price', `mrp`='$mrp' WHERE user_id ='$userId' AND p_id = '$p_id' AND vid='$vid' AND status = 'true'";
                $run1=mysqli_query($con,$sql);
                if($run1){
                    echo "success";
                } else {
                    echo "error";
                }
            }

        }
        
        
          else if ($type =='addGiftProduct'){
           
            $userId=$_POST['userId'];
            $idfr=$_POST['idfr'];
            $p_id=$_POST['giftId']; 
            $name=$_POST['name'];
            $image_path=$_POST['image_path'];
            $quantity=$_POST['quantity'];
            $unit=$_POST['unit'];
            $purchase_price=$_POST['purchase_price'] ?? null;
            $selling_price=$_POST['selling_price'] ?? null;
            $mrp=$_POST['mrp'] ?? null;
            $nop=$_POST['nop'] ?? null;
            $isvarient=$_POST['isvarient'] ?? null;
            $vid=$_POST['vid']?? null;
            $date = date('Y-m-d H:i:s');
            $query="SELECT * FROM `cart` WHERE user_id ='$userId' AND product_type ='gift' AND status = 'true'"; 
            $run=mysqli_query($con,$query);
            //   $number = mysqli_num_rows($run);
            //   echo $number ; die();
            if(mysqli_num_rows($run)==0){
                
              $sql="INSERT INTO `cart`(`user_id`, `idfr`, `p_id`, `name`, `image_path`, `quantity`, `unit`, `nop`, `purchase_price`, `selling_price`, `mrp`, `isvarient`, `status`, `date`,`vid` ,`product_type`) VALUES ('$userId','$idfr','$p_id','$name','$image_path','$quantity','$unit','$nop','$purchase_price','$selling_price','$mrp','$isvarient','true','$date','$vid' ,'gift')";
                 $run1=mysqli_query($con,$sql);
                 if($run1){ 
                     echo "success";
                 }else{ 
                     echo "error"; 
                 }
              
            }else{
                echo "Already added in your cart";
            }

        }
        
          else if ($type =='addToCartInc'){
           
            $userId=$_POST['userId'];
            $idfr=!empty($_POST['idfr']) ? $_POST['idfr'] : 'active_cart';
            $p_id=$_POST['p_id']; 
            $nop=$_POST['nop'];
            $vid = isset($_POST['vid']) ? $_POST['vid'] : '';
           
            $query="UPDATE `cart` SET `nop`='$nop' WHERE user_id ='$userId' AND status ='true' AND p_id='$p_id' AND vid='$vid'";
            $run=mysqli_query($con,$query);
             
            if($run){
              echo 'success';
            }else{
                echo "error";
            }

        }
        
          else if ($type =='deleteCartItems'){
           
            $userId=$_POST['userId'];
            $idfr=!empty($_POST['idfr']) ? $_POST['idfr'] : 'active_cart';
            $p_id=$_POST['p_id'];
            $vid = isset($_POST['vid']) ? $_POST['vid'] : '';
           
            $query="DELETE FROM `cart` WHERE user_id ='$userId' AND status ='true' AND p_id='$p_id' AND vid='$vid'";
            $run=mysqli_query($con,$query);
             
            if($run){
              echo 'success';
            }else{
                echo "error";
            }

        }
        
          else if ($type =='removeGiftProduct'){
           
            $id=$_POST['id'];
          
           
            $query="DELETE FROM `cart` WHERE id ='$id'";
            $run=mysqli_query($con,$query);
             
            if($run){
             
              echo 'success';
              
            }else{
                echo "error";
            }

        }
        
          else if ($type =='loadCartCout'){
           
            $userId=$_POST['userId'];
           
            $query="SELECT * FROM `cart` WHERE user_id ='$userId' AND status ='true' AND product_type !='gift'";
            $run=mysqli_query($con,$query);
             
            if(mysqli_num_rows($run)>0){
              
              $number = mysqli_num_rows($run);
              echo $number ;
              
            }else{
                echo "0";
            }

        }
        
          else if ($type =='loadCartItem'){ 
           
            $userId=mysqli_real_escape_string($con, $_POST['userId'] ?? '');
            $rows = [];
            $query="SELECT * FROM `cart` WHERE user_id ='$userId' AND status ='true'"; 
            $run=mysqli_query($con,$query);
             
             if($run && mysqli_num_rows($run)>0){ 
                while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows);
            }else{
                echo json_encode([]);
            }
            exit;
        }

        else if ($type == 'syncUserCart') {
            $userId = mysqli_real_escape_string($con, $_POST['userId'] ?? '');
            if (empty($userId)) {
                echo json_encode(['status' => 'error', 'message' => 'User ID is required']);
                exit;
            }

            $rawItems = $_POST['cartItems'] ?? '[]';
            $cartItems = is_array($rawItems) ? $rawItems : json_decode($rawItems, true);
            if (!is_array($cartItems)) {
                $cartItems = [];
            }

            // Remove existing active cart items for this user
            mysqli_query($con, "DELETE FROM `cart` WHERE `user_id` = '$userId' AND `status` = 'true'");

            $inserted = 0;
            $date = date('Y-m-d H:i:s');
            foreach ($cartItems as $item) {
                $product = $item['product'] ?? $item;
                $p_id = mysqli_real_escape_string($con, strval($product['id'] ?? ($product['p_id'] ?? '')));
                if (empty($p_id)) continue;

                $name = mysqli_real_escape_string($con, strval($product['name'] ?? 'Item'));
                $image_path = mysqli_real_escape_string($con, strval($product['image'] ?? ($product['image_path'] ?? '')));
                $quantity = mysqli_real_escape_string($con, strval($product['quantity'] ?? '1'));
                $unit = mysqli_real_escape_string($con, strval($product['unit'] ?? '1 unit'));
                $nop = intval($item['quantity'] ?? ($item['nop'] ?? 1));
                if ($nop <= 0) $nop = 1;

                $selling_price = floatval($product['price'] ?? ($product['selling_price'] ?? 0));
                $mrp = floatval($product['mrp'] ?? $selling_price);
                $purchase_price = floatval($product['purchase_price'] ?? 0);

                $vid = '0';
                $isvarient = 'false';
                if (!empty($item['selectedVariant'])) {
                    $vid = mysqli_real_escape_string($con, strval($item['selectedVariant']['vid'] ?? ($item['selectedVariant']['id'] ?? '0')));
                    $isvarient = 'true';
                }

                $prodType = mysqli_real_escape_string($con, strval($product['productType'] ?? 'regular'));
                $bundleItems = !empty($product['bundleItems']) ? mysqli_real_escape_string($con, json_encode($product['bundleItems'])) : null;
                $bundleSql = $bundleItems !== null ? "'$bundleItems'" : "NULL";

                $sql = "INSERT INTO `cart` (
                    `user_id`, `idfr`, `p_id`, `name`, `image_path`, `quantity`, 
                    `unit`, `nop`, `purchase_price`, `selling_price`, `mrp`, 
                    `isvarient`, `status`, `date`, `vid`, `product_type`, `bundle_items`
                ) VALUES (
                    '$userId', 'active_cart', '$p_id', '$name', '$image_path', '$quantity', 
                    '$unit', '$nop', '$purchase_price', '$selling_price', '$mrp', 
                    '$isvarient', 'true', '$date', '$vid', '$prodType', $bundleSql
                )";
                if (mysqli_query($con, $sql)) {
                    $inserted++;
                }
            }

            echo json_encode([
                'status' => 'success',
                'message' => 'Cart synced successfully',
                'count' => $inserted
            ]);
            exit;
        }
        
          else if ($type =='cartInc'){ 
           
            $id=$_POST['id'];
            $nop=$_POST['nop'];
           
            $query="UPDATE `cart` SET `nop`='$nop' WHERE id ='$id'";
            $run=mysqli_query($con,$query);
             
             if($run){ 
               echo "success";
            }else{
                echo "error";
            }

        }
        
          else if ($type =='cartDelete'){ 
           
            $id=$_POST['id'];
            $nop=$_POST['nop'];
           
            $query="DELETE FROM `cart` WHERE id ='$id'";
            $run=mysqli_query($con,$query);
             if($run){ 
               echo "success";
            }else{
                echo "error";
            }

        }
        
          else if ($type =='checkGift'){ 
           
            // $total=$_POST['total'];
            $query="SELECT * FROM `other` WHERE type ='gift'";
            $run=mysqli_query($con,$query); 
            
             if(mysqli_num_rows($run)>0){ 
                while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows); 
             }else{
            echo 'error';
                }

        }
        
          else if ($type =='loadGift'){ 
           
            // $total=$_POST['total'];
            $query="SELECT * FROM `gift`";
            $run=mysqli_query($con,$query); 
            
             if(mysqli_num_rows($run)>0){ 
                while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows); 
             }else{
            echo 'error';
                }

        }
        
          else if ($type == 'loadAddress') { 
            $userId = mysqli_real_escape_string($con, strip_tags($_POST['userId'] ?? ''));
            $mobile = mysqli_real_escape_string($con, strip_tags($_POST['mobile'] ?? ''));
            
            $whereClause = "user_id = '$userId'";
            if (!empty($mobile)) {
                $whereClause .= " OR user_id = '$mobile' OR o_mobile = '$mobile'";
            }
            $query = "SELECT * FROM `location` WHERE $whereClause ORDER BY `id` DESC";
            $run = mysqli_query($con, $query); 
            $rows = [];
            if ($run && mysqli_num_rows($run) > 0) { 
                while ($row = mysqli_fetch_assoc($run)) {
                    $rows[] = $row;
                }
            }
            echo json_encode($rows);
          }
        
         else if ($type =='loadCartTopProduct'){  

    $userId = $_POST['userId'];
    $idfr = $_POST['idfr'];

    // Step 1: Get product data from the cart
    $query = "SELECT * FROM `cart` WHERE user_id = '$userId' AND status = 'true' AND idfr = '$idfr'";
    $run = mysqli_query($con, $query);

    if(mysqli_num_rows($run) > 0) { 
        $rows = [];
        while($row = mysqli_fetch_assoc($run)){
            $rows[] = $row;
        }

        // Extract numeric product IDs from the cart (skip baskets)
        $productIds = array_filter(array_column($rows, 'p_id'), 'is_numeric');
        if (empty($productIds)) {
            echo json_encode([]);
            return;
        }
        $productIdsStr = implode(",", $productIds);

        // Step 2: Fetch subcategory IDs for these products
        $subcatQuery = "SELECT under_subcategory, COUNT(*) as product_count 
                        FROM `product` 
                        WHERE p_id IN ($productIdsStr) 
                        GROUP BY under_subcategory 
                        ORDER BY product_count DESC 
                        LIMIT 1";

        $subcatRun = mysqli_query($con, $subcatQuery);
        if(mysqli_num_rows($subcatRun) > 0) {
            $subcatData = mysqli_fetch_assoc($subcatRun);
            $topSubcategoryId = $subcatData['under_subcategory'];

            // Step 3: Fetch products from the top subcategory excluding those already in the cart
            $filteredQuery = "SELECT * FROM `product` 
                              WHERE under_subcategory = '$topSubcategoryId' AND status='true'
                              AND p_id NOT IN ($productIdsStr)"; // Exclude products already in cart
            $filteredRun = mysqli_query($con, $filteredQuery);

            if(mysqli_num_rows($filteredRun) > 0) {
                $filteredProducts = [];
                while($productRow = mysqli_fetch_assoc($filteredRun)) {
                    $filteredProducts[] = $productRow;
                }

                // Return the filtered product data
                echo json_encode($filteredProducts);
            } else {
                // echo "No products found in the top subcategory";
                echo "error";
            }
        } else {
            // echo "No subcategories found for these products";
               echo "error";
        }
    } else {
        echo "error";
    }
}


            // saveNewAddress 
            
            // else if ($type =='saveNewAddress'){ 
                
            //     $userId = $_POST['userId'];
            //     $username = $_POST['username'];
            //     $building_name = $_POST['building_name'];
            //     $floor = $_POST['floor'];
            //     $address = $_POST['address'];
            //     $city = $_POST['city'];
            //     $state = $_POST['state'];
            //     $pin_code = $_POST['pin_code'];
            //     $o_mobile = $_POST['o_mobile'];
            //     $forself = $_POST['forself'];
            //     $addressType = $_POST['addressType'];
            //     $o_mobile = $_POST['o_mobile'];
            //      $date = date('Y-m-d H:i:s'); 
            //     $sql ="INSERT INTO `location`(`user_id`, `city`, `state`, `pin_code`, `o_username`, `o_mobile`, `street`, `o_floor`, `type`, `for`, `area`, `full_address`, `date`) VALUES ('$userId','$city','$state','$pin_code','$username','$o_mobile','$building_name','$floor','$addressType','$forself','$address','$address','$date')";
            //      $run = mysqli_query($con, $sql);
                 
            //      if($run){
            //          echo "success";
            //      }else{
            //           echo "error";
            //      }
 
            // }
            
            else if ($type == 'saveNewAddress') { 
                $userId = mysqli_real_escape_string($con, strip_tags($_POST['userId'] ?? ''));
                $username = mysqli_real_escape_string($con, strip_tags($_POST['username'] ?? ''));
                $building_name = mysqli_real_escape_string($con, strip_tags($_POST['building_name'] ?? ''));
                $floor = mysqli_real_escape_string($con, strip_tags($_POST['floor'] ?? ''));
                $address = mysqli_real_escape_string($con, strip_tags($_POST['address'] ?? ''));
                $city = mysqli_real_escape_string($con, strip_tags($_POST['city'] ?? ''));
                $state = mysqli_real_escape_string($con, strip_tags($_POST['state'] ?? ''));
                $pin_code = mysqli_real_escape_string($con, strip_tags($_POST['pin_code'] ?? ''));
                $o_mobile = mysqli_real_escape_string($con, strip_tags($_POST['o_mobile'] ?? ''));
                $forself = mysqli_real_escape_string($con, strip_tags($_POST['forself'] ?? 'self'));
                $addressType = mysqli_real_escape_string($con, strip_tags($_POST['addressType'] ?? 'Home'));
                $latitude = mysqli_real_escape_string($con, strip_tags($_POST['latitude'] ?? ''));
                $longitude = mysqli_real_escape_string($con, strip_tags($_POST['longitude'] ?? ''));
                $date = date('Y-m-d H:i:s'); 
                
                $sql = "INSERT INTO `location`(`user_id`, `city`, `state`, `pin_code`, `o_username`, `o_mobile`, `street`, `o_floor`, `type`, `for`, `area`, `full_address`, `latitude`, `longitude`, `date`) VALUES ('$userId','$city','$state','$pin_code','$username','$o_mobile','$building_name','$floor','$addressType','$forself','$address','$address','$latitude','$longitude','$date')";
                $run = mysqli_query($con, $sql);
                 
                if ($run) {
                    $last_id = mysqli_insert_id($con);
                    echo json_encode([
                        "status" => "success",
                        "message" => "Address saved successfully",
                        "last_id" => $last_id
                    ]);
                } else {
                    echo json_encode([
                        "status" => "error",
                        "message" => mysqli_error($con)
                    ]);
                }
            }
            
            else if ($type == 'updateAddress') { 
                $userId = mysqli_real_escape_string($con, strip_tags($_POST['userId'] ?? ''));
                $username = mysqli_real_escape_string($con, strip_tags($_POST['username'] ?? ''));
                $building_name = mysqli_real_escape_string($con, strip_tags($_POST['building_name'] ?? ''));
                $floor = mysqli_real_escape_string($con, strip_tags($_POST['floor'] ?? ''));
                $address = mysqli_real_escape_string($con, strip_tags($_POST['address'] ?? ''));
                $city = mysqli_real_escape_string($con, strip_tags($_POST['city'] ?? ''));
                $state = mysqli_real_escape_string($con, strip_tags($_POST['state'] ?? ''));
                $pin_code = mysqli_real_escape_string($con, strip_tags($_POST['pin_code'] ?? ''));
                $o_mobile = mysqli_real_escape_string($con, strip_tags($_POST['o_mobile'] ?? ''));
                $forself = mysqli_real_escape_string($con, strip_tags($_POST['forself'] ?? 'self'));
                $addressType = mysqli_real_escape_string($con, strip_tags($_POST['addressType'] ?? 'Home'));
                $latitude = mysqli_real_escape_string($con, strip_tags($_POST['latitude'] ?? ''));
                $longitude = mysqli_real_escape_string($con, strip_tags($_POST['longitude'] ?? ''));
                $addressId = mysqli_real_escape_string($con, strip_tags($_POST['addressId'] ?? ''));
             
                $sql = "UPDATE `location` SET `user_id`='$userId',`city`='$city',`state`='$state',`pin_code`='$pin_code',`o_username`='$username',`o_mobile`='$o_mobile',`street`='$building_name',`o_floor`='$floor',`type`='$addressType',`for`='$forself',`area`='$address',`full_address`='$address',`latitude`='$latitude',`longitude`='$longitude' WHERE `id` ='$addressId'";
                $run = mysqli_query($con, $sql);
                 
                if ($run) {
                    echo json_encode([
                        "status" => "success",
                        "message" => "Address updated successfully"
                    ]);
                } else {
                    echo json_encode([
                        "status" => "error",
                        "message" => mysqli_error($con)
                    ]);
                }
            }
            
            else if ($type == 'deleteAddress') {
                $address_id = mysqli_real_escape_string($con, strip_tags($_POST['address_id'] ?? ''));
                $query = "DELETE FROM `location` WHERE id ='$address_id'";
                $run = mysqli_query($con, $query);
                if ($run) {
                    echo json_encode([
                        "status" => "success",
                        "message" => "Address deleted successfully"
                    ]);
                } else {
                    echo json_encode([
                        "status" => "error",
                        "message" => mysqli_error($con)
                    ]);
                }
            }

            else if ($type == 'loadBillingDetails' || $type == 'getBillingAddress') {
                $query = "SELECT * FROM `billing_address` LIMIT 1";
                $run = mysqli_query($con, $query);
                $appName = function_exists('getAppEnv') ? getAppEnv('APP_NAME', 'MTN Fresh') : 'MTN Fresh';
                if ($run && mysqli_num_rows($run) > 0) {
                    $row = mysqli_fetch_assoc($run);
                    $row['app_name'] = $appName;
                    $row['store_name'] = $appName;
                    echo json_encode([
                        "status" => "success",
                        "data" => $row
                    ]);
                } else {
                    echo json_encode([
                        "status" => "success",
                        "data" => [
                            "id" => 1,
                            "address" => "",
                            "phone_number" => "",
                            "gst_number" => "",
                            "app_name" => $appName,
                            "store_name" => $appName
                        ]
                    ]);
                }
            }
            
            
            // place order
            
            // else if ($type =='placeOrder'){ 
                
                
            //     $userId = $_POST['userId'];
            //     $address_id = $_POST['address_id'];
            //     $total = $_POST['total'];
            //     $date = $_POST['date'];
            //     $time = $_POST['time'];
            //     $orderType = $_POST['orderType'];
            //     $paymentMethode = $_POST['paymentMethode'];
            //     $idfr = $_POST['idfr'];
            //     $isGiftProduct = $_POST['isGiftProduct'];
            //     $deliveryCharge = $_POST['delCharge'];
            //     $handlingCharge = $_POST['handlingCharge']; 
            //     $coupon_id = $_POST['coupon_id'] ?? null; 
            //     $coupon_amount = $_POST['coupon_amount'] ?? null; 
              
               
                
            //     $dor = date('Y-m-d H:i:s'); 
                 
            //     $sql ="INSERT INTO `order`(`user_id`, `idfr`, `address_id`, `total`, `date`, `time`, `order_type`, `payment_methode`, `status`, `dor`,`del_charge`,`handling_charge`,`coupon_id`,`coupon_amount`) VALUES ('$userId','$idfr','$address_id','$total','$date','$time','$orderType','$paymentMethode','pending','$dor','$deliveryCharge','$handlingCharge','$coupon_id','$coupon_amount')"; 
            //      $run = mysqli_query($con, $sql);
                 
            //     // echo 'helo' ; die();
            //      if($run){ 
                     
            //           $last_id = mysqli_insert_id($con);
                      
            //         //   if coupon code is applied
                    
            //         if($coupon_id){
            //             $couponQuery="INSERT INTO `coupon_usages`(`user_id`, `order_id`, `coupon_id`, `used_at`, `usage_count`) VALUES ('$userId','$last_id','$coupon_id','$dor','1')";
            //               $couponRun = mysqli_query($con, $couponQuery);
            //         }
                      
            //         //  update the stock
                     
            //          $fetchCartData = "SELECT * FROM `cart` WHERE user_id = '$userId' AND idfr ='$idfr' AND product_type !='gift'";
            //           $getcartdata = mysqli_query($con, $fetchCartData);
                      
            //           while($productRow = mysqli_fetch_assoc($getcartdata)) {
            //                     $vid = $productRow['vid'];
            //                     $pid = $productRow['p_id'];
            //                     $nop = $productRow['nop'];
            //                     if($vid == null || $vid == '' || $vid =='0'){
            //                         $update ="UPDATE `product` SET stock = stock - $nop WHERE p_id ='$pid'";
            //                     }else{
            //                         $update ="UPDATE `varient` SET v_stock = v_stock - $nop WHERE vid ='$vid'";
            //                     }
            //                      $runupdate = mysqli_query($con, $update);
            //                   }
                      
                     
            //         if($isGiftProduct == 'false'){ 
            //             $deletequery ="DELETE FROM `cart` WHERE  user_id ='$userId' AND product_type ='gift' AND status = 'true'"; 
            //                 $rundeletequery = mysqli_query($con, $deletequery);
            //              }
                     
            //         $query ="UPDATE `cart` SET `status`='false' ,`idfr` = '$idfr' WHERE user_id='$userId' AND status ='true'";
            //         $run1 = mysqli_query($con, $query);
                      
                        
                         
            //           if($run1){
            //             echo "success";
            //           }
            //      }else{
            //           echo "error";
            //      }
 
            // }
            
             else if ($type == 'placeOrder') {
            try {
            $userId = mysqli_real_escape_string($con, strip_tags($_POST['userId'] ?? ''));
            $address_id = mysqli_real_escape_string($con, strip_tags($_POST['address_id'] ?? ''));
            
            // Resolve full text address if numeric ID was sent or if empty
            if (is_numeric($address_id) && !empty($address_id)) {
                $locQ = mysqli_query($con, "SELECT * FROM `location` WHERE `id` = '$address_id' LIMIT 1");
                if ($locQ && mysqli_num_rows($locQ) > 0) {
                    $l = mysqli_fetch_assoc($locQ);
                    $compFull = trim(($l['o_floor'] ? $l['o_floor'] . ', ' : '') . 
                                     ($l['street'] ? $l['street'] . ', ' : '') . 
                                     ($l['area'] ? $l['area'] . ', ' : '') . 
                                     ($l['city'] ? $l['city'] . ', ' : '') . 
                                     ($l['state'] ? $l['state'] : '') . 
                                     ($l['pin_code'] ? ' - ' . $l['pin_code'] : ''));
                    if (!empty($compFull)) {
                        $address_id = $compFull;
                    }
                }
            } else if (empty($address_id) && !empty($userId)) {
                $locQ = mysqli_query($con, "SELECT * FROM `location` WHERE `user_id` = '$userId' ORDER BY `id` DESC LIMIT 1");
                if ($locQ && mysqli_num_rows($locQ) > 0) {
                    $l = mysqli_fetch_assoc($locQ);
                    $compFull = trim(($l['o_floor'] ? $l['o_floor'] . ', ' : '') . 
                                     ($l['street'] ? $l['street'] . ', ' : '') . 
                                     ($l['area'] ? $l['area'] . ', ' : '') . 
                                     ($l['city'] ? $l['city'] . ', ' : '') . 
                                     ($l['state'] ? $l['state'] : '') . 
                                     ($l['pin_code'] ? ' - ' . $l['pin_code'] : ''));
                    if (!empty($compFull)) {
                        $address_id = $compFull;
                    }
                }
            }

            $total = mysqli_real_escape_string($con, strip_tags($_POST['total'] ?? '0'));
            $date = !empty($_POST['date']) ? mysqli_real_escape_string($con, strip_tags($_POST['date'])) : date('Y-m-d');
            $time = !empty($_POST['time']) ? mysqli_real_escape_string($con, strip_tags($_POST['time'])) : date('H:i:s');
            $rawOrderType = !empty($_POST['orderType']) ? mysqli_real_escape_string($con, strip_tags($_POST['orderType'])) : 'All Products';
            $orderType = (strcasecmp($rawOrderType, 'Grocery') === 0) ? 'All Products' : $rawOrderType;
            $idfrRaw = !empty($_POST['idfr']) ? mysqli_real_escape_string($con, strip_tags($_POST['idfr'])) : (string)rand(10000, 99999);
            $idfr = preg_replace('/^dbi-?/i', '', $idfrRaw);
            $isGiftProduct = $_POST['isGiftProduct'] ?? 'false';
            $deliveryCharge = !empty($_POST['delCharge']) ? mysqli_real_escape_string($con, strip_tags($_POST['delCharge'])) : '0';
            $handlingCharge = !empty($_POST['handlingCharge']) ? mysqli_real_escape_string($con, strip_tags($_POST['handlingCharge'])) : '0';
            $coupon_id = mysqli_real_escape_string($con, strip_tags($_POST['coupon_id'] ?? ''));
            $coupon_amount = mysqli_real_escape_string($con, strip_tags($_POST['coupon_amount'] ?? ''));

            // Payment Method handling (COD vs Online)
            $rawPayment = $_POST['paymentMethode'] ?? $_POST['payment_methode'] ?? $_POST['paymentMethod'] ?? $_POST['payment_method'] ?? 'Cash on Delivery (COD)';
            $paymentMethode = mysqli_real_escape_string($con, strip_tags($rawPayment));
            if (empty($paymentMethode)) {
                $paymentMethode = 'Cash on Delivery (COD)';
            }

            // Order Source / Platform handling (App vs Website)
            $rawSource = $_POST['order_source'] ?? $_POST['platform'] ?? $_POST['source'] ?? '';
            if (empty($rawSource)) {
                $rawSource = (strlen($idfr) >= 6) ? 'Website' : 'App';
            }
            $orderSource = mysqli_real_escape_string($con, strip_tags(ucfirst(strtolower($rawSource))));
            if ($orderSource !== 'Website') {
                $orderSource = 'App';
            }
        
            $dor = date('Y-m-d H:i:s');
        
            // Step 1: Fetch cart items
            $fetchCartData = "SELECT * FROM `cart` WHERE user_id = '$userId' AND idfr ='$idfr' AND product_type !='gift'";
            $getcartdata = mysqli_query($con, $fetchCartData);
                        
                $isOutOfStock = false;
                $outOfStockProductName = '';
                
                $getcartdata = mysqli_query($con, $fetchCartData);
                while ($productRow = mysqli_fetch_assoc($getcartdata)) {
                    $vid = $productRow['vid'];
                    $pid = $productRow['p_id'];
                    $nop = $productRow['nop'];
                    $pType = strtolower($productRow['product_type'] ?? '');

                    // Skip stock check for basket items or non-numeric product IDs
                    if ($pType === 'basket' || stripos(strval($pid), 'basket') !== false || !is_numeric($pid)) {
                        continue;
                    }
                
                    if ($vid == null || $vid == '' || $vid == '0') {
                        $stockCheck = mysqli_query($con, "SELECT stock, name FROM `product` WHERE p_id = '$pid'");
                        if ($stockCheck && mysqli_num_rows($stockCheck) > 0) {
                            $stockData = mysqli_fetch_assoc($stockCheck);
                            if (isset($stockData['stock']) && $stockData['stock'] < $nop) {
                                $isOutOfStock = true;
                                $outOfStockProductName = $stockData['name'];
                                break;
                            }
                        }
                    } else if (is_numeric($vid)) {
                        $stockCheck = mysqli_query($con, "SELECT v.v_stock, v.vid, p.name FROM `varient` v JOIN product p ON v.product_id = p.p_id WHERE v.vid = '$vid'");
                        if ($stockCheck && mysqli_num_rows($stockCheck) > 0) {
                            $stockData = mysqli_fetch_assoc($stockCheck);
                            if (isset($stockData['v_stock']) && $stockData['v_stock'] < $nop) {
                                $isOutOfStock = true; 
                                $outOfStockProductName = $stockData['name']; // Product name + variant title
                                break;
                            }
                        }
                    }
                }
                
                if ($isOutOfStock) {
                    echo json_encode([
                        "status" => "out_of_stock",
                        "product" => $outOfStockProductName
                    ]);
                    return;
                }

        
        // Step 2: Prevent duplicate orders with same idfr
            $checkDuplicate = mysqli_query($con, "SELECT id FROM `order` WHERE user_id = '$userId' AND idfr = '$idfr'");
            if (mysqli_num_rows($checkDuplicate) > 0) {
                echo json_encode([
                    "status" => "success",
                    "message" => "Order already placed",
                    "orderNumber" => $idfr
                ]);
                return;
            }

            // Fruit Mandi: Validate wallet balance BEFORE modifying cart or inserting order
            $walletUsed = 0.0;
            $walletUserRow = null;
            $walletDeducted = false;
            if ($isFruitMandiClient) {
                $walletUsed = round(max(0.0, floatval($_POST['wallet_used'] ?? $_POST['walletUsed'] ?? 0)), 2);
                if ($walletUsed > 0) {
                    fm_ensure_wallet_and_referral_tables($con);
                    $walletUserRow = fm_resolve_request_user($con, $_POST);
                    if (!$walletUserRow) {
                        echo json_encode([
                            "status" => "error",
                            "message" => "Account not found to deduct wallet balance."
                        ]);
                        exit();
                    }
                    $curWalletBal = round((float)($walletUserRow['wallet_balance'] ?? 0), 2);
                    if ($curWalletBal + 0.001 < $walletUsed) {
                        echo json_encode([
                            "status" => "error",
                            "message" => "Insufficient wallet balance. Available balance is ₹" . number_format($curWalletBal, 2)
                        ]);
                        exit();
                    }
                }
            }

            // If items array/JSON is passed from app/web, insert them into cart table for this order
            $orderHasBasket = false;
            if (!empty($_POST['items'])) {
                $rawItems = json_decode($_POST['items'], true);
                if (is_array($rawItems)) {
                    // Clean up any existing rows for this specific idfr first to prevent duplication
                    mysqli_query($con, "DELETE FROM `cart` WHERE `idfr` = '$idfr'");

                    foreach ($rawItems as $it) {
                        $p_id = mysqli_real_escape_string($con, strip_tags($it['id'] ?? '0'));
                        $name = mysqli_real_escape_string($con, strip_tags($it['name'] ?? 'Item'));
                        $rawImg = strval($it['image'] ?? $it['image_path'] ?? '');
                        if (strpos($rawImg, 'data:image') === 0) {
                            $rawImg = '';
                        }
                        if (strlen($rawImg) > 1000) {
                            $rawImg = substr($rawImg, 0, 1000);
                        }
                        $image_path = mysqli_real_escape_string($con, strip_tags($rawImg));
                        $quantity = mysqli_real_escape_string($con, strip_tags($it['weight'] ?? '1 unit'));
                        $nop = intval($it['quantity'] ?? 1);
                        $selling_price = floatval($it['price'] ?? 0);
                        $mrp = floatval($it['originalPrice'] ?? $selling_price);
                        $purchase_price = $selling_price * 0.7;
                        $cDate = date('Y-m-d H:i:s');

                        // Detect basket items
                        $isBasketItem = false;
                        $rawType = strtolower(strval($it['productType'] ?? $it['product_type'] ?? ''));
                        if ($rawType === 'basket' || strpos(strtolower($p_id), 'basket') !== false || stripos($name, 'basket') !== false || stripos($name, 'hamper') !== false) {
                            $isBasketItem = true;
                            $orderHasBasket = true;
                        }
                        $pType = $isBasketItem ? 'basket' : 'regular';

                        // Extract basket sub-items / bundle packing details
                        $bundleItemsVal = '';
                        if (!empty($it['bundleItems'])) {
                            $bundleItemsVal = is_array($it['bundleItems']) ? json_encode($it['bundleItems'], JSON_UNESCAPED_UNICODE) : strval($it['bundleItems']);
                        } else if (!empty($it['bundle_items'])) {
                            $bundleItemsVal = is_array($it['bundle_items']) ? json_encode($it['bundle_items'], JSON_UNESCAPED_UNICODE) : strval($it['bundle_items']);
                        } else if (!empty($it['description']) && stripos($it['description'], 'includes:') !== false) {
                            $bundleItemsVal = strval($it['description']);
                        } else if ($isBasketItem) {
                            preg_match('/basket_(\d+)/', $p_id, $bMatch);
                            $bId = !empty($bMatch[1]) ? intval($bMatch[1]) : (is_numeric($p_id) ? intval($p_id) : 0);
                            if ($bId > 0) {
                                $bRes = mysqli_query($con, "SELECT items FROM `baskets` WHERE `id` = $bId LIMIT 1");
                                if ($bRes && $bRow = mysqli_fetch_assoc($bRes)) {
                                    $bundleItemsVal = $bRow['items'];
                                }
                            }
                        }
                        $bundleItemsSql = mysqli_real_escape_string($con, $bundleItemsVal);

                        $sqlItem = "INSERT INTO `cart`(`user_id`, `idfr`, `p_id`, `name`, `image_path`, `quantity`, `unit`, `nop`, `purchase_price`, `selling_price`, `mrp`, `isvarient`, `status`, `date`, `vid`, `product_type`, `bundle_items`) 
                                    VALUES ('$userId','$idfr','$p_id','$name','$image_path','$quantity','unit','$nop','$purchase_price','$selling_price','$mrp','false','false','$cDate','','$pType','$bundleItemsSql')";
                        mysqli_query($con, $sqlItem);
                    }
                }
                // Clear active cart items for this user to avoid any duplicate active rows
                mysqli_query($con, "DELETE FROM `cart` WHERE `user_id` = '$userId' AND `status` = 'true'");
            } else {
                $query = "UPDATE `cart` SET `status` = 'false', `idfr` = '$idfr' WHERE user_id = '$userId' AND status = 'true'";
                mysqli_query($con, $query);

                // Check if existing items had basket
                $checkB = mysqli_query($con, "SELECT id FROM `cart` WHERE `idfr` = '$idfr' AND (`p_id` LIKE 'basket%' OR `product_type` = 'basket' OR `name` LIKE '%basket%' OR `name` LIKE '%hamper%') LIMIT 1");
                if ($checkB && mysqli_num_rows($checkB) > 0) {
                    $orderHasBasket = true;
                }
            }

            if ($orderHasBasket) {
                $orderType = 'My Basket';
            } else if (empty($orderType) || strcasecmp($orderType, 'Grocery') === 0) {
                $orderType = 'All Products';
            }

            $deliveryType = mysqli_real_escape_string($con, strip_tags($_POST['deliveryType'] ?? $_POST['delivery_type'] ?? 'quick'));
            $deliveryDate = mysqli_real_escape_string($con, strip_tags($_POST['deliveryDate'] ?? $_POST['delivery_date'] ?? $date));
            $deliverySlot = mysqli_real_escape_string($con, strip_tags($_POST['deliverySlot'] ?? $_POST['delivery_slot'] ?? $time));
            $distanceKm = !empty($_POST['distanceKm']) ? (float)$_POST['distanceKm'] : (!empty($_POST['distance_km']) ? (float)$_POST['distance_km'] : 0.0);

            // Fruit Mandi: Atomically deduct requested wallet amount before inserting order
            $newWalletBalance = null;
            if ($isFruitMandiClient && $walletUsed > 0 && $walletUserRow) {
                fm_ensure_order_wallet_column($con);
                $wUid = (string)$walletUserRow['user_id'];
                $wUidEsc = mysqli_real_escape_string($con, $wUid);
                $debitSql = "UPDATE `user`
                             SET `wallet_balance` = ROUND(CAST(COALESCE(NULLIF(TRIM(`wallet_balance`), ''), '0') AS DECIMAL(10,2)) - $walletUsed, 2)
                             WHERE `user_id` = '$wUidEsc'
                               AND CAST(COALESCE(NULLIF(TRIM(`wallet_balance`), ''), '0') AS DECIMAL(10,2)) >= $walletUsed";
                mysqli_query($con, $debitSql);
                if (mysqli_affected_rows($con) !== 1) {
                    echo json_encode([
                        "status" => "error",
                        "message" => "Insufficient wallet balance. Please refresh cart and retry."
                    ]);
                    exit();
                }
                $walletDeducted = true;
            }

            // Step 3: Insert order into `order` table with payment_methode and order_source
            if ($isFruitMandiClient) {
                fm_ensure_order_wallet_column($con);
                $sql = "INSERT INTO `order`(`user_id`, `idfr`, `address_id`, `total`, `date`, `time`, `order_type`, `payment_methode`, `order_source`, `status`, `dor`, `del_charge`, `handling_charge`, `coupon_id`, `coupon_amount`, `new_order`, `delivery_type`, `delivery_date`, `delivery_slot`, `distance_km`, `wallet_used`) 
                        VALUES ('$userId','$idfr','$address_id','$total','$date','$time','$orderType','$paymentMethode','$orderSource','pending','$dor','$deliveryCharge','$handlingCharge','$coupon_id','$coupon_amount','true','$deliveryType','$deliveryDate','$deliverySlot','$distanceKm','$walletUsed')";
            } else {
                $sql = "INSERT INTO `order`(`user_id`, `idfr`, `address_id`, `total`, `date`, `time`, `order_type`, `payment_methode`, `order_source`, `status`, `dor`, `del_charge`, `handling_charge`, `coupon_id`, `coupon_amount`, `new_order`, `delivery_type`, `delivery_date`, `delivery_slot`, `distance_km`) 
                        VALUES ('$userId','$idfr','$address_id','$total','$date','$time','$orderType','$paymentMethode','$orderSource','pending','$dor','$deliveryCharge','$handlingCharge','$coupon_id','$coupon_amount','true','$deliveryType','$deliveryDate','$deliverySlot','$distanceKm')";
            }
            $run = mysqli_query($con, $sql);
        
            if ($run) {
                $last_id = mysqli_insert_id($con);
                if ($isFruitMandiClient && $walletDeducted && $walletUserRow) {
                    $wUid = (string)$walletUserRow['user_id'];
                    $wUidEsc = mysqli_real_escape_string($con, $wUid);
                    fm_record_wallet_tx(
                        $con,
                        $wUid,
                        'debit',
                        'order_payment',
                        $walletUsed,
                        "Paid for Order #$idfr",
                        'Used on Fruit Mandi checkout',
                        $idfr
                    );
                    $balQ = mysqli_query($con, "SELECT `wallet_balance` FROM `user` WHERE `user_id` = '$wUidEsc' LIMIT 1");
                    if ($balQ && $bRow = mysqli_fetch_assoc($balQ)) {
                        $newWalletBalance = (float)$bRow['wallet_balance'];
                    }
                }
        
                if ($coupon_id) {
                    $couponQuery = "INSERT INTO `coupon_usages`(`user_id`, `order_id`, `coupon_id`, `used_at`, `usage_count`) VALUES ('$userId','$last_id','$coupon_id','$dor','1')";
                    $couponRun = mysqli_query($con, $couponQuery);
                }
        
                // Re-fetch cart again for stock update
                $getcartdata = mysqli_query($con, $fetchCartData);
                if ($getcartdata && mysqli_num_rows($getcartdata) > 0) {
                    while ($productRow = mysqli_fetch_assoc($getcartdata)) {
                        $vid = $productRow['vid'];
                        $pid = $productRow['p_id'];
                        $nop = $productRow['nop'];
                        $pType = strtolower($productRow['product_type'] ?? '');

                        // Basket items are custom packages and are not entries in the product table
                        if ($pType === 'basket' || stripos(strval($pid), 'basket') !== false || !is_numeric($pid)) {
                            continue;
                        }

                        if ($vid == null || $vid == '' || $vid == '0') {
                            $update = "UPDATE `product` SET stock = stock - $nop WHERE p_id = '$pid'";
                            mysqli_query($con, $update);
                        } else if (is_numeric($vid)) {
                            $update = "UPDATE `varient` SET v_stock = v_stock - $nop WHERE vid = '$vid'";
                            mysqli_query($con, $update);
                        }
                    }
                }
        
                if ($isGiftProduct == 'false') {
                    $deletequery = "DELETE FROM `cart` WHERE user_id = '$userId' AND product_type = 'gift' AND status = 'true'";
                    mysqli_query($con, $deletequery);
                }
        
                $respPayload = [
                    "status" => "success",
                    "message" => "Order placed successfully",
                    "orderId" => $last_id,
                    "orderNumber" => $idfr
                ];
                if ($isFruitMandiClient && $walletDeducted) {
                    $respPayload["walletUsed"] = $walletUsed;
                    if ($newWalletBalance !== null) {
                        $respPayload["newWalletBalance"] = $newWalletBalance;
                    }
                }
                echo json_encode($respPayload);
            } else {
                if ($isFruitMandiClient && $walletDeducted && $walletUserRow) {
                    $wUidEsc = mysqli_real_escape_string($con, (string)$walletUserRow['user_id']);
                    mysqli_query($con, "UPDATE `user` SET `wallet_balance` = ROUND(CAST(COALESCE(NULLIF(TRIM(`wallet_balance`), ''), '0') AS DECIMAL(10,2)) + $walletUsed, 2) WHERE `user_id` = '$wUidEsc'");
                }
                echo json_encode([
                    "status" => "error",
                    "message" => mysqli_error($con)
                ]);
            }
            exit();
            } catch (\Throwable $e) {
                echo json_encode([
                    "status" => "error",
                    "message" => "Order placement error: " . $e->getMessage()
                ]);
                exit();
            }
        }
      
        // Load order by specific idfr
        else if ($type =='loadOrderByIdfr'){ 
            $userId = mysqli_real_escape_string($con, strip_tags($_POST['userId'] ?? ''));
            $idfr = mysqli_real_escape_string($con, strip_tags($_POST['idfr'] ?? ''));

            $query = "SELECT * FROM `order` WHERE (`user_id` = '$userId' OR '$userId' = '') AND `idfr` = '$idfr'";
            $run = mysqli_query($con, $query); 
            
            if ($run && mysqli_num_rows($run) > 0) { 
                $orderRow = mysqli_fetch_assoc($run);
                
                // Cart items for this specific order (deduplicated)
                $cartQuery = "SELECT * FROM `cart` WHERE `idfr` = '$idfr' GROUP BY `p_id`, `vid`";
                $cartRun = mysqli_query($con, $cartQuery);
                $cartItems = [];

                if ($cartRun && mysqli_num_rows($cartRun) > 0) {
                    while ($cartRow = mysqli_fetch_assoc($cartRun)) {
                        $cartItems[] = $cartRow;
                    }
                }

                $orderRow['cartItems'] = $cartItems;

                // Attach delivery schedule set by admin
                $numericOrderId = $orderRow['id'];
                $delSchedule = mysqli_query($con, "SELECT `date` AS delivery_date, `time` AS delivery_time FROM `assigned_delivery_man` WHERE `order_id` = '$numericOrderId' OR `order_id` = '$idfr' LIMIT 1");
                if ($delSchedule && mysqli_num_rows($delSchedule) > 0) {
                    $scheduleRow = mysqli_fetch_assoc($delSchedule);
                    $orderRow['delivery_date'] = !empty($scheduleRow['delivery_date']) ? $scheduleRow['delivery_date'] : ($orderRow['delivery_date'] ?? '');
                    $orderRow['delivery_time'] = !empty($scheduleRow['delivery_time']) ? $scheduleRow['delivery_time'] : ($orderRow['delivery_slot'] ?? '');
                } else {
                    if (empty($orderRow['delivery_date'])) {
                        $orderRow['delivery_date'] = $orderRow['date'] ?? '';
                    }
                    if (empty($orderRow['delivery_time'])) {
                        $orderRow['delivery_time'] = !empty($orderRow['delivery_slot']) ? $orderRow['delivery_slot'] : ($orderRow['time'] ?? '');
                    }
                }

                // Resolve full address if numeric ID
                $rawAddress = trim($orderRow['address_id'] ?? '');
                if (is_numeric($rawAddress) && !empty($rawAddress)) {
                    $locLookup = mysqli_query($con, "SELECT * FROM `location` WHERE `id` = '$rawAddress' LIMIT 1");
                    if ($locLookup && mysqli_num_rows($locLookup) > 0) {
                        $loc = mysqli_fetch_assoc($locLookup);
                        $orderRow['address_id'] = trim(($loc['o_floor'] ? $loc['o_floor'] . ', ' : '') . 
                                                       ($loc['street'] ? $loc['street'] . ', ' : '') . 
                                                       ($loc['area'] ? $loc['area'] . ', ' : '') . 
                                                       ($loc['city'] ? $loc['city'] . ', ' : '') . 
                                                       ($loc['state'] ? $loc['state'] : '') . 
                                                       ($loc['pin_code'] ? ' - ' . $loc['pin_code'] : ''));
                    }
                }
                $orderRow['delivery_address'] = $orderRow['address_id'];

                echo json_encode($orderRow);
            } else {
                echo json_encode(["status" => "error", "message" => "Order not found"]);
            }
            exit();
        }

        // Load all orders for a user
        else if ($type =='loadOrder'){ 
            $userId = mysqli_real_escape_string($con, strip_tags($_POST['userId'] ?? ''));
            $mobile = mysqli_real_escape_string($con, strip_tags($_POST['mobile'] ?? ''));

            $where = "`user_id` = '$userId'";
            if (!empty($mobile)) {
                $cleanMobile = preg_replace('/[^0-9]/', '', $mobile);
                if (strlen($cleanMobile) >= 10) {
                    $cleanMobile = substr($cleanMobile, -10);
                }
                $where .= " OR `user_id` = '$mobile' OR `user_id` = '$cleanMobile'";
            }

            $query = "SELECT * FROM `order` WHERE $where ORDER BY `id` DESC";
            $run = mysqli_query($con, $query); 
            $orders = [];

            if ($run && mysqli_num_rows($run) > 0) { 
                while ($orderRow = mysqli_fetch_assoc($run)) {
                    $orderId = $orderRow['idfr'];
                    $cartQuery = "SELECT * FROM `cart` WHERE `idfr` = '$orderId' GROUP BY `p_id`, `vid`";
                    $cartRun = mysqli_query($con, $cartQuery);
                    $cartItems = [];

                    if ($cartRun && mysqli_num_rows($cartRun) > 0) {
                        while ($cartRow = mysqli_fetch_assoc($cartRun)) {
                            $cartItems[] = $cartRow;
                        }
                    }

                    // Attach delivery schedule set by admin
                    $numericOrderId = $orderRow['id'];
                    $delSchedule = mysqli_query($con, "SELECT `date` AS delivery_date, `time` AS delivery_time FROM `assigned_delivery_man` WHERE `order_id` = '$numericOrderId' OR `order_id` = '$orderId' LIMIT 1");
                    if ($delSchedule && mysqli_num_rows($delSchedule) > 0) {
                        $scheduleRow = mysqli_fetch_assoc($delSchedule);
                        $orderRow['delivery_date'] = !empty($scheduleRow['delivery_date']) ? $scheduleRow['delivery_date'] : ($orderRow['delivery_date'] ?? '');
                        $orderRow['delivery_time'] = !empty($scheduleRow['delivery_time']) ? $scheduleRow['delivery_time'] : ($orderRow['delivery_slot'] ?? '');
                    } else {
                        if (empty($orderRow['delivery_date'])) {
                            $orderRow['delivery_date'] = $orderRow['date'] ?? '';
                        }
                        if (empty($orderRow['delivery_time'])) {
                            $orderRow['delivery_time'] = !empty($orderRow['delivery_slot']) ? $orderRow['delivery_slot'] : ($orderRow['time'] ?? '');
                        }
                    }

                    // Resolve full address if numeric ID
                    $rawAddress = trim($orderRow['address_id'] ?? '');
                    if (is_numeric($rawAddress) && !empty($rawAddress)) {
                        $locLookup = mysqli_query($con, "SELECT * FROM `location` WHERE `id` = '$rawAddress' LIMIT 1");
                        if ($locLookup && mysqli_num_rows($locLookup) > 0) {
                            $loc = mysqli_fetch_assoc($locLookup);
                            $orderRow['address_id'] = trim(($loc['o_floor'] ? $loc['o_floor'] . ', ' : '') . 
                                                           ($loc['street'] ? $loc['street'] . ', ' : '') . 
                                                           ($loc['area'] ? $loc['area'] . ', ' : '') . 
                                                           ($loc['city'] ? $loc['city'] . ', ' : '') . 
                                                           ($loc['state'] ? $loc['state'] : '') . 
                                                           ($loc['pin_code'] ? ' - ' . $loc['pin_code'] : ''));
                        }
                    }
                    $orderRow['delivery_address'] = $orderRow['address_id'];

                    $orderRow['cartItems'] = $cartItems;
                    $orderRow['items'] = $cartItems;
                    $orders[] = $orderRow;
                }
            }
            echo json_encode($orders);
            exit();
        }

        // Cancel order
        else if ($type == 'cancelOrder') {
            $idfr = mysqli_real_escape_string($con, strip_tags($_POST['idfr'] ?? $_POST['orderId'] ?? ''));
            $userId = mysqli_real_escape_string($con, strip_tags($_POST['userId'] ?? ''));

            if (empty($idfr)) {
                echo json_encode(['status' => 'error', 'message' => 'Order ID is required']);
                exit();
            }

            $whereCancel = "(`idfr` = '$idfr' OR `id` = '$idfr')";
            if (!empty($userId)) {
                $whereCancel .= " AND (`user_id` = '$userId' OR `user_id` = '')";
            }
            $existingOrder = null;
            if ($isFruitMandiClient) {
                $ordQ = mysqli_query($con, "SELECT * FROM `order` WHERE $whereCancel LIMIT 1");
                if ($ordQ && mysqli_num_rows($ordQ) > 0) {
                    $existingOrder = mysqli_fetch_assoc($ordQ);
                }
            }

            $query = "UPDATE `order` SET `status` = 'Cancelled' WHERE $whereCancel";
            $run = mysqli_query($con, $query);
            if ($run) {
                if ($isFruitMandiClient && $existingOrder && !in_array(strtolower(trim((string)($existingOrder['status'] ?? ''))), ['cancelled', 'canceled'], true)) {
                    fm_refund_order_wallet_if_needed($con, $existingOrder);
                }
                echo json_encode(['status' => 'success', 'message' => 'Order cancelled successfully']);
            } else {
                echo json_encode(['status' => 'error', 'message' => 'Failed to cancel order']);
            }
            exit();
        }

        // Validate items for reorder (Live Stock & Current Live Price Check)
        else if ($type == 'validateReorderItems') {
            header('Content-Type: application/json');
            $rawItems = $_POST['items'] ?? '[]';
            $items = json_decode($rawItems, true);
            if (!is_array($items) || empty($items)) {
                echo json_encode(['success' => false, 'message' => 'No items provided for reorder', 'items' => []]);
                exit();
            }

            $protocol = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on') ? "https" : "http";
            $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
            $reqUri = $_SERVER['REQUEST_URI'] ?? '';
            $subPath = (strpos($reqUri, '/DBI-project/MTN_Fresh/') !== false || strpos($reqUri, '/DBI-project/MTN-Fresh/') !== false) ? '/DBI-project/MTN_Fresh/dashboard/' : '/dashboard/';
            $baseUrl = $protocol . '://' . $host . $subPath;

            $validatedItems = [];
            $allAvailable = true;
            $anyPriceChanged = false;
            $unavailableCount = 0;
            $priceChangedNames = [];

            foreach ($items as $it) {
                $pid = strval($it['id'] ?? $it['p_id'] ?? '');
                $vid = strval($it['vid'] ?? '');
                $name = strval($it['name'] ?? 'Product');
                $requestedQty = max(1, intval($it['nop'] ?? $it['quantity'] ?? 1));
                $originalPrice = floatval($it['selling_price'] ?? $it['price'] ?? 0);
                $pType = strtolower(strval($it['product_type'] ?? ''));

                $isBasket = ($pType === 'basket' || stripos($pid, 'basket') !== false || stripos($name, 'basket') !== false);

                // Case 1: Basket Item
                if ($isBasket) {
                    preg_match('/basket_(\d+)/', $pid, $bMatch);
                    $bId = !empty($bMatch[1]) ? intval($bMatch[1]) : (is_numeric($pid) ? intval($pid) : 0);

                    $bRes = false;
                    if ($bId > 0) {
                        $bRes = mysqli_query($con, "SELECT id, name, selling_price, mrp, image, weight, items, status FROM `baskets` WHERE `id` = $bId LIMIT 1");
                    }
                    if (!$bRes || mysqli_num_rows($bRes) === 0) {
                        $cleanName = mysqli_real_escape_string($con, $name);
                        $bRes = mysqli_query($con, "SELECT id, name, selling_price, mrp, image, weight, items, status FROM `baskets` WHERE `name` LIKE '%$cleanName%' LIMIT 1");
                    }

                    if ($bRes && $bRow = mysqli_fetch_assoc($bRes)) {
                        $isActive = intval($bRow['status']) === 1;
                        $currentPrice = floatval($bRow['selling_price']);
                        $currentMrp = floatval($bRow['mrp']);
                        $img = $bRow['image'];
                        if (!empty($img) && strpos($img, 'http') === false) {
                            $img = $baseUrl . ltrim($img, '/');
                        }

                        $priceChanged = (abs($currentPrice - $originalPrice) > 0.01 && $originalPrice > 0);
                        if ($priceChanged) {
                            $anyPriceChanged = true;
                            $priceChangedNames[] = $bRow['name'];
                        }

                        if ($isActive) {
                            $validatedItems[] = [
                                'id' => 'basket_' . $bRow['id'],
                                'p_id' => 'basket_' . $bRow['id'],
                                'name' => $bRow['name'],
                                'currentPrice' => $currentPrice,
                                'originalPrice' => $originalPrice,
                                'currentMrp' => $currentMrp,
                                'priceChanged' => $priceChanged,
                                'available' => true,
                                'stock' => 999,
                                'quantity' => $requestedQty,
                                'nop' => $requestedQty,
                                'unit' => $bRow['weight'] ?: '1 basket',
                                'image' => $img,
                                'product_type' => 'basket',
                                'bundle_items' => $bRow['items'],
                            ];
                        } else {
                            $allAvailable = false;
                            $unavailableCount++;
                            $validatedItems[] = [
                                'id' => $pid,
                                'name' => $bRow['name'],
                                'available' => false,
                                'reason' => 'Basket is currently deactivated',
                            ];
                        }
                    } else {
                        $allAvailable = false;
                        $unavailableCount++;
                        $validatedItems[] = [
                            'id' => $pid,
                            'name' => $name,
                            'available' => false,
                            'reason' => 'Basket not found in catalog',
                        ];
                    }
                }
                // Case 2: Regular Product with Variant
                else if (!empty($vid) && is_numeric($vid)) {
                    $vRes = mysqli_query($con, "SELECT v.vid, v.product_id, v.v_stock, v.selling_price, v.mrp, v.title, p.name, p.status, p.image_path 
                                                FROM `varient` v 
                                                JOIN `product` p ON v.product_id = p.p_id 
                                                WHERE v.vid = '$vid' LIMIT 1");
                    if ($vRes && $vRow = mysqli_fetch_assoc($vRes)) {
                        $isActive = ($vRow['status'] === 'true');
                        $currentStock = intval($vRow['v_stock']);
                        $currentPrice = floatval($vRow['selling_price']);
                        $currentMrp = floatval($vRow['mrp']);
                        $inStock = ($isActive && $currentStock >= $requestedQty);

                        $img = $vRow['image_path'];
                        if (!empty($img) && strpos($img, 'http') === false) {
                            $img = $baseUrl . 'api/uploads/' . ltrim($img, '/');
                        }

                        $priceChanged = (abs($currentPrice - $originalPrice) > 0.01 && $originalPrice > 0);
                        if ($priceChanged && $inStock) {
                            $anyPriceChanged = true;
                            $priceChangedNames[] = $vRow['name'];
                        }

                        if ($inStock) {
                            $validatedItems[] = [
                                'id' => strval($vRow['product_id']),
                                'p_id' => strval($vRow['product_id']),
                                'vid' => strval($vRow['vid']),
                                'name' => $vRow['name'] . ($vRow['title'] ? ' (' . $vRow['title'] . ')' : ''),
                                'currentPrice' => $currentPrice,
                                'originalPrice' => $originalPrice,
                                'currentMrp' => $currentMrp,
                                'priceChanged' => $priceChanged,
                                'available' => true,
                                'stock' => $currentStock,
                                'quantity' => $requestedQty,
                                'nop' => $requestedQty,
                                'unit' => $vRow['title'] ?: '1 unit',
                                'image' => $img,
                                'product_type' => 'regular',
                            ];
                        } else {
                            $allAvailable = false;
                            $unavailableCount++;
                            $validatedItems[] = [
                                'id' => strval($vRow['product_id']),
                                'name' => $vRow['name'],
                                'available' => false,
                                'reason' => $isActive ? "Out of stock (Only $currentStock available)" : 'Product discontinued',
                            ];
                        }
                    } else {
                        $allAvailable = false;
                        $unavailableCount++;
                        $validatedItems[] = [
                            'id' => $pid,
                            'name' => $name,
                            'available' => false,
                            'reason' => 'Variant not found in store',
                        ];
                    }
                }
                // Case 3: Standard Product by p_id or by Name lookup
                else {
                    $cleanPid = is_numeric($pid) ? intval($pid) : 0;
                    $pRes = false;
                    if ($cleanPid > 0) {
                        $pRes = mysqli_query($con, "SELECT p_id, name, stock, selling_price, mrp, image_path, status, quantity, unit FROM `product` WHERE `p_id` = '$cleanPid' LIMIT 1");
                    }
                    if (!$pRes || mysqli_num_rows($pRes) === 0) {
                        $cleanName = mysqli_real_escape_string($con, $name);
                        $pRes = mysqli_query($con, "SELECT p_id, name, stock, selling_price, mrp, image_path, status, quantity, unit FROM `product` WHERE `name` LIKE '%$cleanName%' LIMIT 1");
                    }

                    if ($pRes && $pRow = mysqli_fetch_assoc($pRes)) {
                        $isActive = ($pRow['status'] === 'true');
                        $currentStock = intval($pRow['stock']);
                        $currentPrice = floatval($pRow['selling_price']);
                        $currentMrp = floatval($pRow['mrp']);
                        $inStock = ($isActive && $currentStock >= $requestedQty);

                        $img = $pRow['image_path'];
                        if (!empty($img) && strpos($img, 'http') === false) {
                            $img = $baseUrl . 'api/uploads/' . ltrim($img, '/');
                        }

                        $priceChanged = (abs($currentPrice - $originalPrice) > 0.01 && $originalPrice > 0);
                        if ($priceChanged && $inStock) {
                            $anyPriceChanged = true;
                            $priceChangedNames[] = $pRow['name'];
                        }

                        if ($inStock) {
                            $validatedItems[] = [
                                'id' => strval($pRow['p_id']),
                                'p_id' => strval($pRow['p_id']),
                                'name' => $pRow['name'],
                                'currentPrice' => $currentPrice,
                                'originalPrice' => $originalPrice,
                                'currentMrp' => $currentMrp,
                                'priceChanged' => $priceChanged,
                                'available' => true,
                                'stock' => $currentStock,
                                'quantity' => $requestedQty,
                                'nop' => $requestedQty,
                                'unit' => ($pRow['quantity'] . ' ' . $pRow['unit']),
                                'image' => $img,
                                'product_type' => 'regular',
                            ];
                        } else {
                            $allAvailable = false;
                            $unavailableCount++;
                            $validatedItems[] = [
                                'id' => strval($pRow['p_id']),
                                'name' => $pRow['name'],
                                'available' => false,
                                'reason' => $isActive ? "Out of stock (Only $currentStock available)" : 'Product discontinued',
                            ];
                        }
                    } else {
                        $allAvailable = false;
                        $unavailableCount++;
                        $validatedItems[] = [
                            'id' => $pid,
                            'name' => $name,
                            'available' => false,
                            'reason' => 'Product not found in catalog',
                        ];
                    }
                }
            }

            echo json_encode([
                'success' => true,
                'allAvailable' => $allAvailable,
                'anyPriceChanged' => $anyPriceChanged,
                'priceChangedNames' => array_values(array_unique($priceChangedNames)),
                'unavailableCount' => $unavailableCount,
                'items' => $validatedItems,
            ]);
            exit();
        }


        
        //  load all coupon 
        
          else if ($type =='loadCoupon'){ 
           
            $query="SELECT * FROM `coupon`";
            $run=mysqli_query($con,$query); 
            
             if(mysqli_num_rows($run)>0){ 
                while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows); 
             }else{
            echo 'error';
                }
             }
             
            //  load all time slot 
          else if ($type =='loadTimeSlot'){ 
           
            $query="SELECT * FROM `time_slot`";
            $run=mysqli_query($con,$query); 
            
             if(mysqli_num_rows($run)>0){ 
                while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows); 
             }else{
            echo 'error';
                }
             }

          else if ($type == 'getDeliverySlotSettings') {
            header('Content-Type: application/json');
            $sq = mysqli_query($con, "SELECT * FROM `delivery_slot_settings` ORDER BY `id` ASC LIMIT 1");
            $settings = null;
            if ($sq && mysqli_num_rows($sq) > 0) {
                $settings = mysqli_fetch_assoc($sq);
            }
            if (!$settings) {
                $appName = function_exists('getAppEnv') ? getAppEnv('APP_NAME', 'MTN Fresh') : 'MTN Fresh';
                $settings = [
                    'store_name' => $appName . ' Main Store',
                    'store_address' => 'Patna, Bihar',
                    'store_lat' => 25.5940950,
                    'store_lng' => 85.1375660,
                    'quick_delivery_enabled' => 1,
                    'quick_delivery_max_km' => 5.0,
                    'quick_delivery_time_text' => '10 - 15 Mins',
                    'scheduled_delivery_enabled' => 1,
                    'scheduled_delivery_max_km' => 15.0,
                    'road_factor' => 1.25,
                    'store_open_time' => '07:00 AM',
                    'store_close_time' => '10:00 PM'
                ];
            }

            // Cast numeric fields
            $settings['store_lat'] = (float)$settings['store_lat'];
            $settings['store_lng'] = (float)$settings['store_lng'];
            $settings['quick_delivery_enabled'] = (int)$settings['quick_delivery_enabled'];
            $settings['quick_delivery_max_km'] = (float)$settings['quick_delivery_max_km'];
            $settings['scheduled_delivery_enabled'] = (int)$settings['scheduled_delivery_enabled'];
            $settings['scheduled_delivery_max_km'] = (float)$settings['scheduled_delivery_max_km'];
            $settings['road_factor'] = (float)($settings['road_factor'] ?? 1.25);

            $tq = mysqli_query($con, "SELECT * FROM `time_slot` ORDER BY `id` ASC");
            $slots = [];
            if ($tq) {
                while ($tr = mysqli_fetch_assoc($tq)) {
                    $slots[] = $tr;
                }
            }
            $settings['time_slots'] = $slots;

            // Upcoming selectable delivery dates (Today, Tomorrow, Day after)
            $todayTs = time();
            $tomorrowTs = strtotime('+1 day', $todayTs);
            $dayAfterTs = strtotime('+2 day', $todayTs);

            $settings['dates'] = [
                [
                    'date' => date('Y-m-d', $tomorrowTs),
                    'label' => 'Tomorrow',
                    'display' => 'Tomorrow (' . date('D, d M', $tomorrowTs) . ')'
                ],
                [
                    'date' => date('Y-m-d', $dayAfterTs),
                    'label' => date('D, d M', $dayAfterTs),
                    'display' => date('D, d M', $dayAfterTs)
                ]
            ];

            echo json_encode(['success' => true, 'data' => $settings]);
            exit();
          }
             
            //  load all delevery charge
          else if ($type =='loadDeliveryCharge'){ 
           
            $query="SELECT * FROM `delivery_charge`";
            $run=mysqli_query($con,$query); 
            
             if(mysqli_num_rows($run)>0){ 
                while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows); 
             }else{
            echo 'error';
                }
             }
        
            //  load all handling bag charge
          else if ($type =='loadHandlingCharge'){ 
           
            $query="SELECT * FROM `other` WHERE `type` = 'handling_charge'";
            $run=mysqli_query($con,$query); 
            
             if(mysqli_num_rows($run)>0){ 
                while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows); 
             }else{
            echo 'error';
                }
             }
             
            //  load min order value
          else if ($type =='loadMinOrderValue'){ 
           
            $query="SELECT * FROM `other` WHERE `type` = 'min_order_value'"; 
            $run=mysqli_query($con,$query); 
            
             if(mysqli_num_rows($run)>0){ 
                while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows); 
             }else{
            echo 'error';
                }
             }

          else if ($type =='loadTimeSlotSettings'){ 
            /**
             * TIME SLOT SETTINGS (EASY CONFIGURATION)
             * 
             * cutoff_base: Set this to 'start' or 'end' to decide which time to count from.
             * cutoff_minutes: How many minutes before that time the slot should close.
             * (Example: 120 = 2 hours, 60 = 1 hour, 30 = 30 minutes)
             */
            $settings = [
                'cutoff_base' => 'end',    // Options: 'start' or 'end'
                'cutoff_minutes' => 0      // Time in minutes
            ];
            echo json_encode($settings);
          }
             
             
                 //  get brands of the day
         else if ($type =='getBrandsOfTheDay'){ 
           
            $query="SELECT a.*, b.id AS other_id, b.type, b.min_amount
                    FROM `brands` AS a
                    INNER JOIN `other` AS b ON a.id = b.min_amount
                    WHERE b.type = 'brands_of_the_day'"; 
            $run=mysqli_query($con,$query); 
             
             if(mysqli_num_rows($run)>0){ 
                while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows); 
             }else{
            echo 'error'; 
                }
             }
             
            //  load user deatil
          else if ($type =='loadUserDetail'){ 
           
            $userid = $_POST['userid'];
           
            $query="SELECT * FROM `user` WHERE `mobile` ='$userid' OR `user_id` ='$userid'";
            $run=mysqli_query($con,$query); 
            
             if(mysqli_num_rows($run)>0){ 
                while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows); 
             }else{
            echo 'error';
                }
             }
             
            //  update user deatil
          else if ($type =='updateProfile'){ 
           
            $userid = mysqli_real_escape_string($con, strip_tags($_POST['userid'] ?? ''));
            $fullName = mysqli_real_escape_string($con, strip_tags($_POST['fullName'] ?? ''));
            $email = mysqli_real_escape_string($con, strip_tags($_POST['email'] ?? ''));
            $mobileNumber = mysqli_real_escape_string($con, strip_tags($_POST['mobileNumber'] ?? ''));
           
            $cleanUserid = preg_replace('/[^0-9]/', '', $userid);
            if (strlen($cleanUserid) >= 10) {
                $cleanUserid = substr($cleanUserid, -10);
            }

            $cleanMobile = preg_replace('/[^0-9]/', '', $mobileNumber);
            if (strlen($cleanMobile) >= 10) {
                $targetMobile = substr($cleanMobile, -10);
            } else {
                $targetMobile = $mobileNumber;
            }
           
            $newPassword = mysqli_real_escape_string($con, strip_tags($_POST['password'] ?? ""));
            $passSql = "";
            if (!empty($newPassword)) {
                $passSql = ", `password` = '$newPassword'";
            }
            $query="UPDATE `user` SET full_name ='$fullName' , email ='$email' , mobile ='$targetMobile' $passSql  WHERE mobile ='$userid' OR mobile ='$cleanUserid' OR user_id ='$userid'";
            $run=mysqli_query($con,$query); 
            
             if($run){ 
                    echo 'success'; 
             }else{
                    echo 'error';
                }
             }

             // ==========================================
             // WISHLIST APIs
             // ==========================================
             else if ($type == 'addToWishlist') {
                 // Auto-create table if not exists
                 $createTableQuery = "CREATE TABLE IF NOT EXISTS `wishlist` (
                     `id` INT(11) NOT NULL AUTO_INCREMENT,
                     `user_id` VARCHAR(100) NOT NULL,
                     `product_id` VARCHAR(100) NOT NULL,
                     `product_name` VARCHAR(255) DEFAULT '',
                     `price` VARCHAR(50) DEFAULT '0',
                     `discount_price` VARCHAR(50) DEFAULT '0',
                     `discount` VARCHAR(50) DEFAULT '',
                     `image` VARCHAR(500) DEFAULT '',
                     `weight` VARCHAR(100) DEFAULT '',
                     `category` VARCHAR(100) DEFAULT '',
                     `in_stock` TINYINT(1) DEFAULT 1,
                     `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
                     PRIMARY KEY (`id`),
                     UNIQUE KEY `uniq_user_product` (`user_id`, `product_id`)
                 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";
                 mysqli_query($con, $createTableQuery);

                 $userId = mysqli_real_escape_string($con, strip_tags($_POST['userId'] ?? $_POST['user_id'] ?? ''));
                 $productId = mysqli_real_escape_string($con, strip_tags($_POST['productId'] ?? $_POST['product_id'] ?? ''));
                 $productName = mysqli_real_escape_string($con, strip_tags($_POST['productName'] ?? $_POST['product_name'] ?? ''));
                 $price = mysqli_real_escape_string($con, strip_tags($_POST['price'] ?? '0'));
                 $discountPrice = mysqli_real_escape_string($con, strip_tags($_POST['discountPrice'] ?? $_POST['discount_price'] ?? '0'));
                 $discount = mysqli_real_escape_string($con, strip_tags($_POST['discount'] ?? ''));
                 $image = mysqli_real_escape_string($con, strip_tags($_POST['image'] ?? ''));
                 $weight = mysqli_real_escape_string($con, strip_tags($_POST['weight'] ?? ''));
                 $category = mysqli_real_escape_string($con, strip_tags($_POST['category'] ?? ''));
                 $inStock = intval($_POST['inStock'] ?? $_POST['in_stock'] ?? 1);

                 if (empty($userId) || empty($productId)) {
                     echo json_encode(['status' => 'error', 'message' => 'Missing userId or productId']);
                     exit();
                 }

                 $insertQuery = "INSERT INTO `wishlist` (`user_id`, `product_id`, `product_name`, `price`, `discount_price`, `discount`, `image`, `weight`, `category`, `in_stock`, `created_at`) 
                     VALUES ('$userId', '$productId', '$productName', '$price', '$discountPrice', '$discount', '$image', '$weight', '$category', $inStock, NOW()) 
                     ON DUPLICATE KEY UPDATE 
                         `product_name` = '$productName',
                         `price` = '$price',
                         `discount_price` = '$discountPrice',
                         `discount` = '$discount',
                         `image` = '$image',
                         `weight` = '$weight',
                         `category` = '$category',
                         `in_stock` = $inStock";
                 $run = mysqli_query($con, $insertQuery);

                 if ($run) {
                     echo json_encode(['status' => 'success', 'message' => 'Product added to wishlist']);
                 } else {
                     echo json_encode(['status' => 'error', 'message' => mysqli_error($con)]);
                 }
             }

             else if ($type == 'removeFromWishlist') {
                 $userId = mysqli_real_escape_string($con, strip_tags($_POST['userId'] ?? $_POST['user_id'] ?? ''));
                 $productId = mysqli_real_escape_string($con, strip_tags($_POST['productId'] ?? $_POST['product_id'] ?? ''));

                 if (empty($userId) || empty($productId)) {
                     echo json_encode(['status' => 'error', 'message' => 'Missing userId or productId']);
                     exit();
                 }

                 $cleanPhone = preg_replace('/[^0-9]/', '', $userId);
                 if (strlen($cleanPhone) >= 10) {
                     $cleanPhone = substr($cleanPhone, -10);
                 }

                 $deleteQuery = "DELETE FROM `wishlist` WHERE (`user_id` = '$userId' OR `user_id` = '$cleanPhone') AND `product_id` = '$productId'";
                 $run = mysqli_query($con, $deleteQuery);

                 if ($run) {
                     echo json_encode(['status' => 'success', 'message' => 'Product removed from wishlist']);
                 } else {
                     echo json_encode(['status' => 'error', 'message' => mysqli_error($con)]);
                 }
             }

             else if ($type == 'getWishlist') {
                 $userId = mysqli_real_escape_string($con, strip_tags($_POST['userId'] ?? $_POST['user_id'] ?? ''));

                 if (empty($userId)) {
                     echo json_encode(['status' => 'success', 'data' => []]);
                     exit();
                 }

                 $createTableQuery = "CREATE TABLE IF NOT EXISTS `wishlist` (
                     `id` INT(11) NOT NULL AUTO_INCREMENT,
                     `user_id` VARCHAR(100) NOT NULL,
                     `product_id` VARCHAR(100) NOT NULL,
                     `product_name` VARCHAR(255) DEFAULT '',
                     `price` VARCHAR(50) DEFAULT '0',
                     `discount_price` VARCHAR(50) DEFAULT '0',
                     `discount` VARCHAR(50) DEFAULT '',
                     `image` VARCHAR(500) DEFAULT '',
                     `weight` VARCHAR(100) DEFAULT '',
                     `category` VARCHAR(100) DEFAULT '',
                     `in_stock` TINYINT(1) DEFAULT 1,
                     `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
                     PRIMARY KEY (`id`),
                     UNIQUE KEY `uniq_user_product` (`user_id`, `product_id`)
                 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";
                 mysqli_query($con, $createTableQuery);

                 $cleanPhone = preg_replace('/[^0-9]/', '', $userId);
                 if (strlen($cleanPhone) >= 10) {
                     $cleanPhone = substr($cleanPhone, -10);
                 }

                 $selectQuery = "SELECT * FROM `wishlist` WHERE `user_id` = '$userId' OR `user_id` = '$cleanPhone' ORDER BY `id` DESC";
                 $run = mysqli_query($con, $selectQuery);

                 $items = [];
                 if ($run && mysqli_num_rows($run) > 0) {
                     while ($row = mysqli_fetch_assoc($run)) {
                         $items[] = $row;
                     }
                 }
                 echo json_encode(['status' => 'success', 'data' => $items]);
             }
        
         else if($type=='getGooglemapApiKey'){
                 $platform = $_POST['platform'] ?? 'web';
                   $cordovaApiKey = 'AIzaSyA1Kj7UYcHrOCsN2R4U-MWGijJj_DPLpH8';
                    $webApiKey = 'AIzaSyA1Kj7UYcHrOCsN2R4U-MWGijJj_DPLpH8';
                
                    $apiKey = ($platform === 'cordova') ? $cordovaApiKey : $webApiKey;
                    echo json_encode(['apiKey' => $apiKey]);
             }
        
        //  check usages of coupon code 
        
        else if($type=='checkCouponUsages'){
             $userId = $_POST['userId'];
             $coupon_id = $_POST['coupon_id'];
             
            $query="SELECT * FROM `coupon_usages` WHERE user_id ='$userId' AND coupon_id ='$coupon_id'";
            $run=mysqli_query($con,$query);
             
            if(mysqli_num_rows($run)>0){
              
              while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows); 
              
            }else{
                echo "error";
            }
             
        }
        
        
          else if($type=='checkStock'){
            
            $product_id = $_POST['product_id'] ?? '';
            $nop = $_POST['nop'] ?? 1;
            $varient_id = $_POST['varient_id'] ?? ''; // optional
            
            // Baskets are made to order, return in-stock
            if (stripos(strval($product_id), 'basket') !== false || (!empty($product_id) && !is_numeric($product_id))) {
                echo json_encode(['stock' => 999]);
                return;
            }
            
            $stock = 0; // default
            
            if (!empty($varient_id)) {
                // varient_id hai to varient table se stock nikalna
                $stockQuery = "SELECT v_stock FROM varient WHERE vid = '$varient_id'";
            } else {
                // varient_id nahi hai to product table se stock nikalna
                $stockQuery = "SELECT stock FROM product WHERE p_id = '$product_id'";
            }
            
            $stockResult = mysqli_query($con, $stockQuery);
            if ($stockResult && mysqli_num_rows($stockResult) > 0) {
                $stockRow = mysqli_fetch_assoc($stockResult);
                
                
                 if (!empty($varient_id)) {
                    $stock = $stockRow['v_stock']; 
                } else {
                    $stock = $stockRow['stock']; 
                }
                
            }
            
            // Return stock value
            echo json_encode([
                'stock' => $stock
            ]);

             
        } 
        
        else if($type=='shopDetails'){
            
             
            $query="SELECT * FROM `shop_info`";
            $run=mysqli_query($con,$query);
             
            if(mysqli_num_rows($run)>0){
              
              while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows); 
              
            }else{
                echo "error";
            }
             
        }
        
        // get color code
        else if($type=='getColorCode'){
            
             
            $query="SELECT * FROM `color_code`"; 
            $run=mysqli_query($con,$query);
             
            if(mysqli_num_rows($run)>0){
              
              while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows); 
              
            }else{
                echo "error";
            }
             
        }
        
        
        // DYNAMIC SECTION HEADERS & SHORT DESCRIPTIONS
        else if ($type == 'get_section_headers' || $type == 'loadSectionHeaders') {
            mysqli_query($con, "CREATE TABLE IF NOT EXISTS `home_section_headers` (
                `id` INT(11) NOT NULL AUTO_INCREMENT PRIMARY KEY,
                `section_key` VARCHAR(64) UNIQUE NOT NULL,
                `section_name` VARCHAR(100) NOT NULL,
                `title` VARCHAR(255) NOT NULL DEFAULT '',
                `subtitle` TEXT NOT NULL,
                `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

            $defaults = [
                ['best_selling', 'Best Selling Items', 'Best Selling Items', 'Most loved essentials & daily customer favorites'],
                ['top_product', 'Top Product Collections', 'Top Product Collections', 'Trending picks, seasonal highlights & everyday favourites'],
                ['recently_viewed', 'Recently Viewed', 'Recently Viewed', 'Pick up right where you left off'],
                ['best_discount', 'Best Discount Deals', 'Best Discount Deals', 'Handpicked deals across top categories'],
                ['fresh_vegetables', 'Fresh Vegetables', 'Fresh Vegetables', 'Farm fresh greens, crispy veggies & daily staples'],
                ['fresh_fruits', 'Fresh Fruits', 'Fresh Fruits', 'Sweet, juicy & handpicked seasonal fruits'],
                ['summer_specials', 'Summer Specials', 'Summer Specials', 'Cool down with refreshing drinks, juicy fruits & chilled treats'],
                ['check_this_out', 'Check This Out', 'Check This Out', 'Trending favorites, premium treats & irresistible picks'],
                ['everyday_essentials', 'Everyday Essentials', 'Everyday Essentials', 'Daily milk, fresh bread, butter, eggs, atta & dal'],
                ['ready_to_eat', 'Ready to Eat', 'Ready to Eat', 'Instant noodles, frozen snacks, ready meals & curries'],
                ['discover_new_finds', 'Discover New Finds', 'Discover New Finds', 'Pooja specials, daily essentials & fresh farm collections']
            ];

            foreach ($defaults as $item) {
                $k = mysqli_real_escape_string($con, $item[0]);
                $name = mysqli_real_escape_string($con, $item[1]);
                $title = mysqli_real_escape_string($con, $item[2]);
                $sub = mysqli_real_escape_string($con, $item[3]);
                mysqli_query($con, "INSERT IGNORE INTO `home_section_headers` (`section_key`, `section_name`, `title`, `subtitle`) VALUES ('$k', '$name', '$title', '$sub')");
            }

            $run = mysqli_query($con, "SELECT * FROM `home_section_headers` ORDER BY id ASC");
            $list = [];
            $map = [];
            if ($run && mysqli_num_rows($run) > 0) {
                while ($row = mysqli_fetch_assoc($run)) {
                    $list[] = $row;
                    $map[$row['section_key']] = [
                        'id' => $row['id'],
                        'section_key' => $row['section_key'],
                        'section_name' => $row['section_name'],
                        'title' => $row['title'],
                        'subtitle' => $row['subtitle'],
                    ];
                }
                echo json_encode(["status" => "success", "list" => $list, "data" => $map]);
            } else {
                echo json_encode(["status" => "error", "message" => "No section headers found"]);
            }
        }

        else if ($type == 'update_section_header') {
            mysqli_query($con, "CREATE TABLE IF NOT EXISTS `home_section_headers` (
                `id` INT(11) NOT NULL AUTO_INCREMENT PRIMARY KEY,
                `section_key` VARCHAR(64) UNIQUE NOT NULL,
                `section_name` VARCHAR(100) NOT NULL,
                `title` VARCHAR(255) NOT NULL DEFAULT '',
                `subtitle` TEXT NOT NULL,
                `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

            $section_key = mysqli_real_escape_string($con, $_POST['section_key'] ?? '');
            $title = mysqli_real_escape_string($con, $_POST['title'] ?? '');
            $subtitle = mysqli_real_escape_string($con, $_POST['subtitle'] ?? '');

            if (empty($section_key)) {
                echo json_encode(["status" => "error", "message" => "section_key is required"]);
                exit;
            }

            $up = mysqli_query($con, "UPDATE `home_section_headers` SET `title`=, `subtitle`= WHERE `section_key`=");
            if ($up) {
                echo json_encode(["status" => "success", "message" => "Section header updated successfully"]);
            } else {
                echo json_encode(["status" => "error", "message" => mysqli_error($con)]);
            }
        }

        // get all title 
         else if ($type =='getAllTitle'){
          
            $query="SELECT * FROM `header_title`"; 

            $run=mysqli_query($con,$query);
        
            if($run){
                while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows);
            }else{
                echo "error";
            }
        }
        
        // get all main title
         else if ($type =='getAllMainTitle'){
          
            $query="SELECT * FROM `main_header`"; 

            $run=mysqli_query($con,$query);
        
            if($run){
                while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows);
            }else{
                echo "error";
            }
        }
        
         else if ($type =='getHeroBanner'){
          
            $query="SELECT * FROM `hero_banner`"; 

            $run=mysqli_query($con,$query);
        
            if($run){
                while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows);
            }else{
                echo "error";
            }
        }
        
         else if ($type =='getContactDetails'){
          
            $query="SELECT * FROM `contact_info`"; 

            $run=mysqli_query($con,$query);
        
            if($run){
                while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows);
            }else{
                echo "error";
            }
        }

        else if ($type == 'get_whatsapp_settings') {
            mysqli_query($con, "CREATE TABLE IF NOT EXISTS `whatsapp_settings` (
              `id` INT(11) NOT NULL PRIMARY KEY,
              `phone_number` VARCHAR(50) NOT NULL DEFAULT '919262709660',
              `display_phone` VARCHAR(50) NOT NULL DEFAULT '+91 92627 09660',
              `hero_title` VARCHAR(255) NOT NULL DEFAULT 'Chat Directly on WhatsApp',
              `hero_subtitle` TEXT NULL,
              `default_message` TEXT NULL,
              `timing_title` VARCHAR(100) NOT NULL DEFAULT '10:00 AM – 7:00 PM',
              `timing_subtitle` VARCHAR(100) NOT NULL DEFAULT 'Available 7 Days a week',
              `response_title` VARCHAR(100) NOT NULL DEFAULT '< 5 Min Response',
              `response_subtitle` VARCHAR(100) NOT NULL DEFAULT 'Instant human support',
              `topics_json` LONGTEXT NULL,
              `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

            $check = mysqli_query($con, "SELECT * FROM `whatsapp_settings` WHERE `id`=1");
            if (!$check || mysqli_num_rows($check) == 0) {
                $appName = function_exists('getAppEnv') ? getAppEnv('APP_NAME', 'MTN Fresh') : 'MTN Fresh';
                $defaultTopics = json_encode([
                  [
                    "id" => "1",
                    "icon" => "cube-outline",
                    "title" => "Order Status & Tracking",
                    "subtitle" => "Track your live delivery or report missing items",
                    "message" => "Hello {$appName} Support! I need help with my recent order status."
                  ],
                  [
                    "id" => "2",
                    "icon" => "gift-outline",
                    "title" => "Custom Fruit Basket Order",
                    "subtitle" => "Corporate gifting & personalized fruit arrangements",
                    "message" => "Hello {$appName}! I would like to customize a premium gift basket."
                  ],
                  [
                    "id" => "3",
                    "icon" => "cash-refund",
                    "title" => "Refunds & Returns",
                    "subtitle" => "Instant resolution for damaged or unsatisfied items",
                    "message" => "Hello {$appName}! I would like to request assistance regarding a return/refund.",
                    "isMaterial" => true
                  ],
                  [
                    "id" => "4",
                    "icon" => "chatbubbles-outline",
                    "title" => "General Inquiries & Feedback",
                    "subtitle" => "Ask about product availability, suggestions or offers",
                    "message" => "Hello {$appName}! I have an inquiry regarding your products and delivery."
                  ]
                ], JSON_UNESCAPED_SLASHES);
                $escapedTopics = mysqli_real_escape_string($con, $defaultTopics);
                $defaultHeroSub = "Direct line: +91 92627 09660 • Get superfast replies from our dedicated {$appName} care team within 2–5 minutes.";
                $escapedHeroSub = mysqli_real_escape_string($con, $defaultHeroSub);
                $defaultMsg = "Hello {$appName}! I would like to chat with customer support.";
                $escapedDefaultMsg = mysqli_real_escape_string($con, $defaultMsg);

                mysqli_query($con, "INSERT INTO `whatsapp_settings` (`id`, `phone_number`, `display_phone`, `hero_title`, `hero_subtitle`, `default_message`, `timing_title`, `timing_subtitle`, `response_title`, `response_subtitle`, `topics_json`) VALUES (1, '919262709660', '+91 92627 09660', 'Chat Directly on WhatsApp', '$escapedHeroSub', '$escapedDefaultMsg', '10:00 AM – 7:00 PM', 'Available 7 Days a week', '< 5 Min Response', 'Instant human support', '$escapedTopics')");
                $check = mysqli_query($con, "SELECT * FROM `whatsapp_settings` WHERE `id`=1");
            }

            if ($check && mysqli_num_rows($check) > 0) {
                $row = mysqli_fetch_assoc($check);
                echo json_encode(["status" => "success", "data" => $row]);
            } else {
                echo json_encode(["status" => "error", "message" => "Failed to load whatsapp settings"]);
            }
        }

        else if ($type == 'update_whatsapp_settings') {
            mysqli_query($con, "CREATE TABLE IF NOT EXISTS `whatsapp_settings` (
              `id` INT(11) NOT NULL PRIMARY KEY,
              `phone_number` VARCHAR(50) NOT NULL DEFAULT '919262709660',
              `display_phone` VARCHAR(50) NOT NULL DEFAULT '+91 92627 09660',
              `hero_title` VARCHAR(255) NOT NULL DEFAULT 'Chat Directly on WhatsApp',
              `hero_subtitle` TEXT NULL,
              `default_message` TEXT NULL,
              `timing_title` VARCHAR(100) NOT NULL DEFAULT '10:00 AM – 7:00 PM',
              `timing_subtitle` VARCHAR(100) NOT NULL DEFAULT 'Available 7 Days a week',
              `response_title` VARCHAR(100) NOT NULL DEFAULT '< 5 Min Response',
              `response_subtitle` VARCHAR(100) NOT NULL DEFAULT 'Instant human support',
              `topics_json` LONGTEXT NULL,
              `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

            $phone_number = mysqli_real_escape_string($con, $_POST['phone_number'] ?? '919262709660');
            $display_phone = mysqli_real_escape_string($con, $_POST['display_phone'] ?? '+91 92627 09660');
            $hero_title = mysqli_real_escape_string($con, $_POST['hero_title'] ?? 'Chat Directly on WhatsApp');
            $hero_subtitle = mysqli_real_escape_string($con, $_POST['hero_subtitle'] ?? '');
            $default_message = mysqli_real_escape_string($con, $_POST['default_message'] ?? 'Hello MTN Fresh! I would like to chat with customer support.');
            $timing_title = mysqli_real_escape_string($con, $_POST['timing_title'] ?? '10:00 AM – 7:00 PM');
            $timing_subtitle = mysqli_real_escape_string($con, $_POST['timing_subtitle'] ?? 'Available 7 Days a week');
            $response_title = mysqli_real_escape_string($con, $_POST['response_title'] ?? '< 5 Min Response');
            $response_subtitle = mysqli_real_escape_string($con, $_POST['response_subtitle'] ?? 'Instant human support');
            $topics_json = mysqli_real_escape_string($con, $_POST['topics_json'] ?? '[]');

            $exists = mysqli_query($con, "SELECT id FROM `whatsapp_settings` WHERE `id`=1");
            if ($exists && mysqli_num_rows($exists) > 0) {
                $update = "UPDATE `whatsapp_settings` SET 
                    `phone_number`='$phone_number',
                    `display_phone`='$display_phone',
                    `hero_title`='$hero_title',
                    `hero_subtitle`='$hero_subtitle',
                    `default_message`='$default_message',
                    `timing_title`='$timing_title',
                    `timing_subtitle`='$timing_subtitle',
                    `response_title`='$response_title',
                    `response_subtitle`='$response_subtitle',
                    `topics_json`='$topics_json'
                    WHERE `id`=1";
                $res = mysqli_query($con, $update);
            } else {
                $insert = "INSERT INTO `whatsapp_settings` (`id`, `phone_number`, `display_phone`, `hero_title`, `hero_subtitle`, `default_message`, `timing_title`, `timing_subtitle`, `response_title`, `response_subtitle`, `topics_json`) VALUES (1, '$phone_number', '$display_phone', '$hero_title', '$hero_subtitle', '$default_message', '$timing_title', '$timing_subtitle', '$response_title', '$response_subtitle', '$topics_json')";
                $res = mysqli_query($con, $insert);
            }

            if ($res) {
                echo json_encode(["status" => "success", "message" => "WhatsApp settings updated successfully"]);
            } else {
                echo json_encode(["status" => "error", "message" => mysqli_error($con)]);
            }
        }

        else if ($type == 'get_flash_sale_settings') {
            mysqli_query($con, "CREATE TABLE IF NOT EXISTS `flash_sale_settings` (
              `id` INT(11) NOT NULL PRIMARY KEY DEFAULT 1,
              `is_enabled` TINYINT(1) NOT NULL DEFAULT 1,
              `image_position` VARCHAR(20) NOT NULL DEFAULT 'left',
              `badge_text` VARCHAR(100) NOT NULL DEFAULT 'TOP DEALS',
              `badge_bg_color` VARCHAR(50) NOT NULL DEFAULT '#EF4444',
              `badge_text_color` VARCHAR(50) NOT NULL DEFAULT '#FFFFFF',
              `bg_color_start` VARCHAR(50) NOT NULL DEFAULT '#003333',
              `bg_color_end` VARCHAR(50) NOT NULL DEFAULT '#005555',
              `card_bg_type` VARCHAR(20) NOT NULL DEFAULT 'gradient',
              `title_color` VARCHAR(50) NOT NULL DEFAULT '#FFFFFF',
              `mrp_bg_color` VARCHAR(50) NOT NULL DEFAULT '#1E293B',
              `mrp_text_color` VARCHAR(50) NOT NULL DEFAULT '#E2E8F0',
              `price_bg_color` VARCHAR(50) NOT NULL DEFAULT '#FBBF24',
              `price_text_color` VARCHAR(50) NOT NULL DEFAULT '#1E293B',
              `timer_enabled` TINYINT(1) NOT NULL DEFAULT 1,
              `timer_end_time` VARCHAR(100) NULL,
              `timer_hours` INT(11) NOT NULL DEFAULT 6,
              `deal_items_json` LONGTEXT NULL,
              `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

            try {
                $chkCols = mysqli_query($con, "SHOW COLUMNS FROM `flash_sale_settings`");
                $existingCols = [];
                if ($chkCols) {
                    while ($col = mysqli_fetch_assoc($chkCols)) {
                        $existingCols[] = $col['Field'];
                    }
                }
                if (!in_array('image_position', $existingCols)) {
                    @mysqli_query($con, "ALTER TABLE `flash_sale_settings` ADD COLUMN `image_position` VARCHAR(20) NOT NULL DEFAULT 'left'");
                }
                if (!in_array('timer_end_time', $existingCols)) {
                    @mysqli_query($con, "ALTER TABLE `flash_sale_settings` ADD COLUMN `timer_end_time` VARCHAR(100) NULL");
                }
                if (!in_array('timer_hours', $existingCols)) {
                    @mysqli_query($con, "ALTER TABLE `flash_sale_settings` ADD COLUMN `timer_hours` INT(11) NOT NULL DEFAULT 6");
                }
                if (!in_array('deal_items_json', $existingCols)) {
                    @mysqli_query($con, "ALTER TABLE `flash_sale_settings` ADD COLUMN `deal_items_json` LONGTEXT NULL");
                }
            } catch (Throwable $e) {}

            $check = mysqli_query($con, "SELECT * FROM `flash_sale_settings` WHERE `id`=1 LIMIT 1");
            if (!$check || mysqli_num_rows($check) == 0) {
                mysqli_query($con, "INSERT INTO `flash_sale_settings` (`id`, `is_enabled`, `image_position`, `badge_text`, `badge_bg_color`, `badge_text_color`, `bg_color_start`, `bg_color_end`, `card_bg_type`, `title_color`, `mrp_bg_color`, `mrp_text_color`, `price_bg_color`, `price_text_color`, `timer_enabled`, `timer_hours`) VALUES (1, 1, 'left', 'TOP DEALS', '#EF4444', '#FFFFFF', '#003333', '#005555', 'gradient', '#FFFFFF', '#1E293B', '#E2E8F0', '#FBBF24', '#1E293B', 1, 6)");
                $check = mysqli_query($con, "SELECT * FROM `flash_sale_settings` WHERE `id`=1 LIMIT 1");
            }

            $row = mysqli_fetch_assoc($check);
            if (empty($row['image_position'])) {
                $row['image_position'] = 'left';
            }
            if (!empty($row['deal_items_json'])) {
                $row['deal_items'] = json_decode($row['deal_items_json'], true) ?: [];
            } else {
                $row['deal_items'] = [];
            }

            echo json_encode([
                'status' => 'success',
                'data' => $row
            ]);
        }

        else if ($type == 'update_flash_sale_settings') {
            mysqli_query($con, "CREATE TABLE IF NOT EXISTS `flash_sale_settings` (
              `id` INT(11) NOT NULL PRIMARY KEY DEFAULT 1,
              `is_enabled` TINYINT(1) NOT NULL DEFAULT 1,
              `image_position` VARCHAR(20) NOT NULL DEFAULT 'left',
              `badge_text` VARCHAR(100) NOT NULL DEFAULT 'TOP DEALS',
              `badge_bg_color` VARCHAR(50) NOT NULL DEFAULT '#EF4444',
              `badge_text_color` VARCHAR(50) NOT NULL DEFAULT '#FFFFFF',
              `bg_color_start` VARCHAR(50) NOT NULL DEFAULT '#003333',
              `bg_color_end` VARCHAR(50) NOT NULL DEFAULT '#005555',
              `card_bg_type` VARCHAR(20) NOT NULL DEFAULT 'gradient',
              `title_color` VARCHAR(50) NOT NULL DEFAULT '#FFFFFF',
              `mrp_bg_color` VARCHAR(50) NOT NULL DEFAULT '#1E293B',
              `mrp_text_color` VARCHAR(50) NOT NULL DEFAULT '#E2E8F0',
              `price_bg_color` VARCHAR(50) NOT NULL DEFAULT '#FBBF24',
              `price_text_color` VARCHAR(50) NOT NULL DEFAULT '#1E293B',
              `timer_enabled` TINYINT(1) NOT NULL DEFAULT 1,
              `timer_end_time` VARCHAR(100) NULL,
              `timer_hours` INT(11) NOT NULL DEFAULT 6,
              `deal_items_json` LONGTEXT NULL,
              `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

            try {
                $chkCols = mysqli_query($con, "SHOW COLUMNS FROM `flash_sale_settings`");
                $existingCols = [];
                if ($chkCols) {
                    while ($col = mysqli_fetch_assoc($chkCols)) {
                        $existingCols[] = $col['Field'];
                    }
                }
                if (!in_array('image_position', $existingCols)) {
                    @mysqli_query($con, "ALTER TABLE `flash_sale_settings` ADD COLUMN `image_position` VARCHAR(20) NOT NULL DEFAULT 'left'");
                }
                if (!in_array('timer_end_time', $existingCols)) {
                    @mysqli_query($con, "ALTER TABLE `flash_sale_settings` ADD COLUMN `timer_end_time` VARCHAR(100) NULL");
                }
                if (!in_array('timer_hours', $existingCols)) {
                    @mysqli_query($con, "ALTER TABLE `flash_sale_settings` ADD COLUMN `timer_hours` INT(11) NOT NULL DEFAULT 6");
                }
                if (!in_array('deal_items_json', $existingCols)) {
                    @mysqli_query($con, "ALTER TABLE `flash_sale_settings` ADD COLUMN `deal_items_json` LONGTEXT NULL");
                }
            } catch (Throwable $e) {}

            $is_enabled = intval($_POST['is_enabled'] ?? 1);
            $image_position = mysqli_real_escape_string($con, $_POST['image_position'] ?? 'left');
            if ($image_position !== 'right') {
                $image_position = 'left';
            }
            $badge_text = mysqli_real_escape_string($con, $_POST['badge_text'] ?? 'TOP DEALS');
            $badge_bg_color = mysqli_real_escape_string($con, $_POST['badge_bg_color'] ?? '#EF4444');
            $badge_text_color = mysqli_real_escape_string($con, $_POST['badge_text_color'] ?? '#FFFFFF');
            $bg_color_start = mysqli_real_escape_string($con, $_POST['bg_color_start'] ?? '#003333');
            $bg_color_end = mysqli_real_escape_string($con, $_POST['bg_color_end'] ?? '#005555');
            $card_bg_type = mysqli_real_escape_string($con, $_POST['card_bg_type'] ?? 'gradient');
            $title_color = mysqli_real_escape_string($con, $_POST['title_color'] ?? '#FFFFFF');
            $mrp_bg_color = mysqli_real_escape_string($con, $_POST['mrp_bg_color'] ?? '#1E293B');
            $mrp_text_color = mysqli_real_escape_string($con, $_POST['mrp_text_color'] ?? '#E2E8F0');
            $price_bg_color = mysqli_real_escape_string($con, $_POST['price_bg_color'] ?? '#FBBF24');
            $price_text_color = mysqli_real_escape_string($con, $_POST['price_text_color'] ?? '#1E293B');
            $timer_enabled = intval($_POST['timer_enabled'] ?? 1);
            $timer_end_time = mysqli_real_escape_string($con, $_POST['timer_end_time'] ?? '');
            $timer_hours = intval($_POST['timer_hours'] ?? 6);
            $deal_items_json = mysqli_real_escape_string($con, $_POST['deal_items_json'] ?? '[]');

            $exists = mysqli_query($con, "SELECT id FROM `flash_sale_settings` WHERE `id`=1");
            if ($exists && mysqli_num_rows($exists) > 0) {
                $update = "UPDATE `flash_sale_settings` SET 
                    `is_enabled`='$is_enabled',
                    `image_position`='$image_position',
                    `badge_text`='$badge_text',
                    `badge_bg_color`='$badge_bg_color',
                    `badge_text_color`='$badge_text_color',
                    `bg_color_start`='$bg_color_start',
                    `bg_color_end`='$bg_color_end',
                    `card_bg_type`='$card_bg_type',
                    `title_color`='$title_color',
                    `mrp_bg_color`='$mrp_bg_color',
                    `mrp_text_color`='$mrp_text_color',
                    `price_bg_color`='$price_bg_color',
                    `price_text_color`='$price_text_color',
                    `timer_enabled`='$timer_enabled',
                    `timer_end_time`='$timer_end_time',
                    `timer_hours`='$timer_hours',
                    `deal_items_json`='$deal_items_json'
                    WHERE `id`=1";
                $res = mysqli_query($con, $update);
            } else {
                $insert = "INSERT INTO `flash_sale_settings` 
                    (`id`, `is_enabled`, `image_position`, `badge_text`, `badge_bg_color`, `badge_text_color`, `bg_color_start`, `bg_color_end`, `card_bg_type`, `title_color`, `mrp_bg_color`, `mrp_text_color`, `price_bg_color`, `price_text_color`, `timer_enabled`, `timer_end_time`, `timer_hours`, `deal_items_json`)
                    VALUES 
                    (1, '$is_enabled', '$image_position', '$badge_text', '$badge_bg_color', '$badge_text_color', '$bg_color_start', '$bg_color_end', '$card_bg_type', '$title_color', '$mrp_bg_color', '$mrp_text_color', '$price_bg_color', '$price_text_color', '$timer_enabled', '$timer_end_time', '$timer_hours', '$deal_items_json')";
                $res = mysqli_query($con, $insert);
            }

            // Also sync to home_section_headers for quick access across apps
            $syncJson = json_encode([
                'is_enabled' => $is_enabled,
                'image_position' => $image_position,
                'badge_text' => $badge_text,
                'badge_bg_color' => $badge_bg_color,
                'bg_color_start' => $bg_color_start,
                'bg_color_end' => $bg_color_end,
                'price_bg_color' => $price_bg_color,
                'price_text_color' => $price_text_color,
                'mrp_bg_color' => $mrp_bg_color,
                'mrp_text_color' => $mrp_text_color,
                'title_color' => $title_color,
                'timer_enabled' => $timer_enabled,
                'timer_end_time' => $timer_end_time,
                'timer_hours' => $timer_hours,
                'deal_items' => json_decode($_POST['deal_items_json'] ?? '[]', true) ?: []
            ], JSON_UNESCAPED_UNICODE);
            $syncJsonEsc = mysqli_real_escape_string($con, $syncJson);
            @mysqli_query($con, "INSERT INTO `home_section_headers` (`section_key`, `section_name`, `title`, `subtitle`) VALUES ('mobile_flash_sale', 'Mobile Flash Sale', '$badge_text', '$syncJsonEsc') ON DUPLICATE KEY UPDATE `title`='$badge_text', `subtitle`='$syncJsonEsc'");

            if ($res) {
                echo json_encode(["status" => "success", "message" => "Flash Sale settings updated successfully"]);
            } else {
                echo json_encode(["status" => "error", "message" => mysqli_error($con)]);
            }
        }

        else if ($type == 'get_support_faqs') {
            mysqli_query($con, "CREATE TABLE IF NOT EXISTS `support_faqs_settings` (
              `id` INT(11) NOT NULL PRIMARY KEY,
              `phone_number` VARCHAR(50) NOT NULL DEFAULT '+91 92627 09660',
              `phone_raw` VARCHAR(50) NOT NULL DEFAULT '919262709660',
              `phone_timing` VARCHAR(100) NOT NULL DEFAULT '7 Days a Week (6 AM - 11 PM)',
              `email_address` VARCHAR(100) NOT NULL DEFAULT 'support@fresh.mtechnova.in',
              `email_timing` VARCHAR(100) NOT NULL DEFAULT 'Avg response ~15 mins',
              `faqs_json` LONGTEXT NULL,
              `store_address` TEXT NULL DEFAULT '',
              `social_facebook` VARCHAR(255) NULL DEFAULT '',
              `social_instagram` VARCHAR(255) NULL DEFAULT '',
              `social_twitter` VARCHAR(255) NULL DEFAULT '',
              `social_youtube` VARCHAR(255) NULL DEFAULT '',
              `social_whatsapp` VARCHAR(255) NULL DEFAULT '',
              `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

            $check = mysqli_query($con, "SELECT * FROM `support_faqs_settings` WHERE `id`=1");
            if (!$check || mysqli_num_rows($check) == 0) {
                $appName = function_exists('getAppEnv') ? getAppEnv('APP_NAME', 'MTN Fresh') : 'MTN Fresh';
                $defaultFaqs = json_encode([
                    [
                        "id" => "1",
                        "q" => "How fast will my order arrive?",
                        "a" => "{$appName} delivers farm-fresh fruits, vegetables, and daily essentials quickly and safely right to your doorstep in active service zones."
                    ],
                    [
                        "id" => "2",
                        "q" => "What if fruits or veggies are not fresh?",
                        "a" => "We have a No-Questions-Asked 100% Replacement or Instant Refund Guarantee! If any item is damaged or not fresh, contact us within 2 hours."
                    ],
                    [
                        "id" => "3",
                        "q" => "Is there a minimum order amount for free delivery?",
                        "a" => "All orders above ₹299 get 100% FREE Delivery! Orders below ₹299 have a small delivery fee of ₹25."
                    ],
                    [
                        "id" => "4",
                        "q" => "How do I track my live order?",
                        "a" => "Go to the \"Orders\" tab in the bottom bar to view live order status and driver location update."
                    ],
                    [
                        "id" => "5",
                        "q" => "How do refunds work for canceled items?",
                        "a" => "Refunds are credited instantly to your {$appName} Wallet or to your original payment mode within 2 hours."
                    ]
                ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
                $escapedFaqs = mysqli_real_escape_string($con, $defaultFaqs);

                mysqli_query($con, "INSERT INTO `support_faqs_settings` (`id`, `phone_number`, `phone_raw`, `phone_timing`, `email_address`, `email_timing`, `faqs_json`, `store_address`, `social_facebook`, `social_instagram`, `social_twitter`, `social_youtube`, `social_whatsapp`) VALUES (1, '+91 92627 09660', '919262709660', '7 Days a Week (6 AM - 11 PM)', 'support@fresh.mtechnova.in', 'Avg response ~15 mins', '$escapedFaqs', '{$appName} Hub, Kankarbagh Main Road, Patna, Bihar - 800020', 'https://facebook.com', 'https://instagram.com', 'https://twitter.com', 'https://youtube.com', '+91 92627 09660')");
                $check = mysqli_query($con, "SELECT * FROM `support_faqs_settings` WHERE `id`=1");
            }

            if ($check && mysqli_num_rows($check) > 0) {
                $row = mysqli_fetch_assoc($check);
                echo json_encode(["status" => "success", "data" => $row]);
            } else {
                echo json_encode(["status" => "error", "message" => "Failed to load support FAQs"]);
            }
        }

        else if ($type == 'update_support_faqs') {
            mysqli_query($con, "CREATE TABLE IF NOT EXISTS `support_faqs_settings` (
              `id` INT(11) NOT NULL PRIMARY KEY,
              `phone_number` VARCHAR(50) NOT NULL DEFAULT '+91 92627 09660',
              `phone_raw` VARCHAR(50) NOT NULL DEFAULT '919262709660',
              `phone_timing` VARCHAR(100) NOT NULL DEFAULT '7 Days a Week (6 AM - 11 PM)',
              `email_address` VARCHAR(100) NOT NULL DEFAULT 'support@fresh.mtechnova.in',
              `email_timing` VARCHAR(100) NOT NULL DEFAULT 'Avg response ~15 mins',
              `faqs_json` LONGTEXT NULL,
              `store_address` TEXT NULL DEFAULT '',
              `social_facebook` VARCHAR(255) NULL DEFAULT '',
              `social_instagram` VARCHAR(255) NULL DEFAULT '',
              `social_twitter` VARCHAR(255) NULL DEFAULT '',
              `social_youtube` VARCHAR(255) NULL DEFAULT '',
              `social_whatsapp` VARCHAR(255) NULL DEFAULT '',
              `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

            $phone_number = mysqli_real_escape_string($con, $_POST['phone_number'] ?? '+91 92627 09660');
            $phone_raw = mysqli_real_escape_string($con, $_POST['phone_raw'] ?? '919262709660');
            $phone_timing = mysqli_real_escape_string($con, $_POST['phone_timing'] ?? '7 Days a Week (6 AM - 11 PM)');
            $email_address = mysqli_real_escape_string($con, $_POST['email_address'] ?? 'support@fresh.mtechnova.in');
            $email_timing = mysqli_real_escape_string($con, $_POST['email_timing'] ?? 'Avg response ~15 mins');
            $faqs_json = mysqli_real_escape_string($con, $_POST['faqs_json'] ?? '[]');
            $store_address = mysqli_real_escape_string($con, $_POST['store_address'] ?? '');
            $social_facebook = mysqli_real_escape_string($con, $_POST['social_facebook'] ?? '');
            $social_instagram = mysqli_real_escape_string($con, $_POST['social_instagram'] ?? '');
            $social_twitter = mysqli_real_escape_string($con, $_POST['social_twitter'] ?? '');
            $social_youtube = mysqli_real_escape_string($con, $_POST['social_youtube'] ?? '');
            $social_whatsapp = mysqli_real_escape_string($con, $_POST['social_whatsapp'] ?? '');

            $exists = mysqli_query($con, "SELECT id FROM `support_faqs_settings` WHERE `id`=1");
            if ($exists && mysqli_num_rows($exists) > 0) {
                $update = "UPDATE `support_faqs_settings` SET 
                    `phone_number`='$phone_number',
                    `phone_raw`='$phone_raw',
                    `phone_timing`='$phone_timing',
                    `email_address`='$email_address',
                    `email_timing`='$email_timing',
                    `faqs_json`='$faqs_json',
                    `store_address`='$store_address',
                    `social_facebook`='$social_facebook',
                    `social_instagram`='$social_instagram',
                    `social_twitter`='$social_twitter',
                    `social_youtube`='$social_youtube',
                    `social_whatsapp`='$social_whatsapp'
                    WHERE `id`=1";
                $res = mysqli_query($con, $update);
            } else {
                $insert = "INSERT INTO `support_faqs_settings` (`id`, `phone_number`, `phone_raw`, `phone_timing`, `email_address`, `email_timing`, `faqs_json`, `store_address`, `social_facebook`, `social_instagram`, `social_twitter`, `social_youtube`, `social_whatsapp`) VALUES (1, '$phone_number', '$phone_raw', '$phone_timing', '$email_address', '$email_timing', '$faqs_json', '$store_address', '$social_facebook', '$social_instagram', '$social_twitter', '$social_youtube', '$social_whatsapp')";
                $res = mysqli_query($con, $insert);
            }

            if ($res) {
                echo json_encode(["status" => "success", "message" => "Support, Address & Social settings updated successfully"]);
            } else {
                echo json_encode(["status" => "error", "message" => mysqli_error($con)]);
            }
        }

        // =========================================================
        // Storefront Display Settings: Single Title vs Category Shelves
        // =========================================================
        else if ($type == 'get_storefront_display_settings') {
            mysqli_query($con, "CREATE TABLE IF NOT EXISTS `storefront_display_settings` (
              `id` INT(11) NOT NULL PRIMARY KEY DEFAULT 1,
              `display_mode` VARCHAR(50) NOT NULL DEFAULT 'category_wise',
              `single_title` VARCHAR(255) NOT NULL DEFAULT 'All Fresh Products',
              `single_subtitle` VARCHAR(255) NULL DEFAULT '',
              `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

            $check = mysqli_query($con, "SELECT * FROM `storefront_display_settings` WHERE `id`=1 LIMIT 1");
            if (!$check || mysqli_num_rows($check) == 0) {
                mysqli_query($con, "INSERT INTO `storefront_display_settings` (`id`, `display_mode`, `single_title`, `single_subtitle`) VALUES (1, 'category_wise', 'All Fresh Products', '')");
                $check = mysqli_query($con, "SELECT * FROM `storefront_display_settings` WHERE `id`=1 LIMIT 1");
            }

            $row = mysqli_fetch_assoc($check);
            echo json_encode([
                'status' => 'success',
                'data' => $row
            ]);
        }

        else if ($type == 'update_storefront_display_settings') {
            mysqli_query($con, "CREATE TABLE IF NOT EXISTS `storefront_display_settings` (
              `id` INT(11) NOT NULL PRIMARY KEY DEFAULT 1,
              `display_mode` VARCHAR(50) NOT NULL DEFAULT 'category_wise',
              `single_title` VARCHAR(255) NOT NULL DEFAULT 'All Fresh Products',
              `single_subtitle` VARCHAR(255) NULL DEFAULT '',
              `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

            $display_mode = isset($_POST['display_mode']) && $_POST['display_mode'] === 'single_title' ? 'single_title' : 'category_wise';
            $single_title = trim($_POST['single_title'] ?? 'All Fresh Products');
            if (empty($single_title)) {
                $single_title = 'All Fresh Products';
            }
            $single_title = mysqli_real_escape_string($con, $single_title);
            $single_subtitle = mysqli_real_escape_string($con, trim($_POST['single_subtitle'] ?? ''));

            $exists = mysqli_query($con, "SELECT id FROM `storefront_display_settings` WHERE `id`=1");
            if ($exists && mysqli_num_rows($exists) > 0) {
                $update = "UPDATE `storefront_display_settings` SET 
                    `display_mode`='$display_mode',
                    `single_title`='$single_title',
                    `single_subtitle`='$single_subtitle'
                    WHERE `id`=1";
                $res = mysqli_query($con, $update);
            } else {
                $insert = "INSERT INTO `storefront_display_settings` (`id`, `display_mode`, `single_title`, `single_subtitle`) VALUES (1, '$display_mode', '$single_title', '$single_subtitle')";
                $res = mysqli_query($con, $insert);
            }

            if ($res) {
                echo json_encode([
                    "status" => "success", 
                    "message" => "Storefront display settings updated successfully",
                    "data" => [
                        "id" => 1,
                        "display_mode" => $display_mode,
                        "single_title" => $single_title,
                        "single_subtitle" => $single_subtitle
                    ]
                ]);
            } else {
                echo json_encode(["status" => "error", "message" => mysqli_error($con)]);
            }
        }

        // ===================================================
        // loadBestSellingTitles: Fetch title1..title6 for best_selling category cards
        // These are set by admin from Other Setup -> Set Title -> Best Selling
        // ===================================================
        else if ($type == 'loadBestSellingTitles') {
            $run = mysqli_query($con, "SELECT `title1`,`title2`,`title3`,`title4`,`title5`,`title6` FROM `header_title` WHERE `title_type`='best_selling' LIMIT 1");
            if ($run && mysqli_num_rows($run) > 0) {
                $row = mysqli_fetch_assoc($run);
                $titles = [
                    trim($row['title1'] ?? ''),
                    trim($row['title2'] ?? ''),
                    trim($row['title3'] ?? ''),
                    trim($row['title4'] ?? ''),
                    trim($row['title5'] ?? ''),
                    trim($row['title6'] ?? '')
                ];
                echo json_encode(["status" => "success", "titles" => $titles, "data" => $row]);
            } else {
                echo json_encode(["status" => "error", "titles" => []]);
            }
        }

        // ===================================================
        // loadBestSellingCards: Fetch all 6 cards with their dynamic titles and assigned products
        // (Product table -> Select Bestseller -> btitle1..6, sorted newest first)
        // ===================================================
        else if ($type == 'loadBestSellingCards') {
            // 1. Titles from header_title table
            $tRun = mysqli_query($con, "SELECT `title1`,`title2`,`title3`,`title4`,`title5`,`title6` FROM `header_title` WHERE `title_type`='best_selling' LIMIT 1");
            $titleRow = ($tRun && mysqli_num_rows($tRun) > 0) ? mysqli_fetch_assoc($tRun) : [];
            $titles = [
                trim($titleRow['title1'] ?? ''),
                trim($titleRow['title2'] ?? ''),
                trim($titleRow['title3'] ?? ''),
                trim($titleRow['title4'] ?? ''),
                trim($titleRow['title5'] ?? ''),
                trim($titleRow['title6'] ?? '')
            ];

            // 2. Query all products tagged for any best selling title (btitle1..6)
            $pRun = mysqli_query($con, "SELECT * FROM `product` WHERE (`btitle1`='true' OR `btitle2`='true' OR `btitle3`='true' OR `btitle4`='true' OR `btitle5`='true' OR `btitle6`='true') AND `status`='true' ORDER BY `p_id` DESC");
            $allProds = [];
            if ($pRun && mysqli_num_rows($pRun) > 0) {
                while ($p = mysqli_fetch_assoc($pRun)) {
                    $allProds[] = $p;
                }
            }

            // 3. Group by btitle1..btitle6
            $cards = [];
            for ($i = 1; $i <= 6; $i++) {
                $flag = "btitle$i";
                $titleVal = $titles[$i - 1];
                $prodList = [];
                foreach ($allProds as $prod) {
                    if (isset($prod[$flag]) && ($prod[$flag] === 'true' || $prod[$flag] === '1' || $prod[$flag] === 1)) {
                        $prodList[] = $prod;
                    }
                }
                $cards[] = [
                    "slotIndex" => $i - 1,
                    "titleIndex" => $i,
                    "flag" => $flag,
                    "title" => $titleVal,
                    "totalCount" => count($prodList),
                    "products" => $prodList
                ];
            }

            echo json_encode([
                "status" => "success",
                "titles" => $titles,
                "cards" => $cards
            ]);
        }

        // ===================================================
        // updateDeviceToken: Register / Sync user device FCM push token
        // ===================================================
        else if ($type == 'updateDeviceToken') {
            $rawId = trim($_POST['identifier'] ?? $_POST['userId'] ?? $_POST['mobile'] ?? '');
            $deviceToken = mysqli_real_escape_string($con, strip_tags($_POST['deviceToken'] ?? $_POST['deviceId'] ?? ''));
            
            if (empty($rawId) || empty($deviceToken)) {
                echo json_encode(['success' => false, 'message' => 'User identifier and device token are required']);
                exit();
            }

            $escId = mysqli_real_escape_string($con, $rawId);
            $cleanPhone = substr(preg_replace('/[^0-9]/', '', $rawId), -10);
            $cleanEsc = mysqli_real_escape_string($con, $cleanPhone);

            $updateQ = "UPDATE `user` SET `device_id` = '$deviceToken' WHERE `user_id` = '$escId' OR `mobile` = '$escId' OR `mobile` = '$cleanEsc' OR (LOWER(TRIM(`email`)) = LOWER(TRIM('$escId')) AND `email` != '')";
            $run = mysqli_query($con, $updateQ);

            if ($run) {
                echo json_encode(['success' => true, 'message' => 'Device token updated successfully']);
            } else {
                echo json_encode(['success' => false, 'message' => 'Failed to update device token']);
            }
            exit();
        }

        // ===================================================
        // sendMarketingPush: Broadcast marketing notification from Admin Dashboard
        // ===================================================
        else if ($type == 'sendMarketingPush') {
            require_once __DIR__ . '/fcm_service.php';
            $title = strip_tags($_POST['title'] ?? $_POST['titlePush'] ?? '');
            $body  = strip_tags($_POST['message'] ?? $_POST['body'] ?? '');

            if (empty($title) || empty($body)) {
                echo json_encode(['success' => false, 'message' => 'Notification title and message are required']);
                exit();
            }

            $imageUrl = null;
            if (isset($_FILES['image']) && $_FILES['image']['error'] === UPLOAD_ERR_OK) {
                $tmpFile = $_FILES['image']['tmp_name'];
                $fileExt = strtolower(pathinfo($_FILES['image']['name'], PATHINFO_EXTENSION));
                $allowed = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
                if (in_array($fileExt, $allowed)) {
                    $uploadDir = dirname(__DIR__) . '/uploads/';
                    if (!is_dir($uploadDir)) {
                        @mkdir($uploadDir, 0777, true);
                    }
                    $fileName = 'push_' . date('YmdHis') . '_' . rand(1000, 9999) . '.' . $fileExt;
                    if (move_uploaded_file($tmpFile, $uploadDir . $fileName)) {
                        $protocol = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on') ? "https" : "http";
                        $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
                        $imageUrl = $protocol . '://' . $host . '/DBI-project/MTN_Fresh/dashboard/api/uploads/' . $fileName;
                    }
                }
            } else if (!empty($_POST['imageUrl'])) {
                $imageUrl = trim($_POST['imageUrl']);
            } else if (!empty($_POST['image']) && is_string($_POST['image']) && strpos($_POST['image'], 'http') === 0) {
                $imageUrl = trim($_POST['image']);
            }

            $result = sendMarketingBroadcastPush($title, $body, $imageUrl, $con);
            echo json_encode($result);
            exit();
        }
        else if ($type == 'getPushNotificationHistory') {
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

            $res = mysqli_query($con, "SELECT * FROM `push_notification_history` ORDER BY `id` DESC LIMIT 100");
            $data = [];
            if ($res) {
                while ($row = mysqli_fetch_assoc($res)) {
                    $data[] = $row;
                }
            }
            echo json_encode(['success' => true, 'data' => $data]);
            exit();
        }
        else if ($type == 'deletePushNotificationHistory') {
            $id = (int)($_POST['id'] ?? 0);
            if ($id > 0) {
                @mysqli_query($con, "DELETE FROM `push_notification_history` WHERE `id` = $id");
                echo json_encode(['success' => true]);
            } else {
                echo json_encode(['success' => false, 'message' => 'Invalid ID']);
            }
            exit();
        }

        // ===================================================
        // saveFirebaseConfig: Admin uploads Service Account JSON + google-services.json
        // ===================================================
        else if ($type == 'saveFirebaseConfig') {
            @mysqli_query($con, "CREATE TABLE IF NOT EXISTS `firebase_config` (
                `id` INT AUTO_INCREMENT PRIMARY KEY,
                `credentials_json` LONGTEXT NOT NULL,
                `google_services_json` LONGTEXT NULL,
                `project_id` VARCHAR(100) NULL,
                `client_email` VARCHAR(255) NULL,
                `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

            $credRaw = trim($_POST['credentials_json'] ?? '');
            $gsRaw   = trim($_POST['google_services_json'] ?? '');

            if (empty($credRaw)) {
                echo json_encode(['success' => false, 'message' => 'Service Account JSON is required']);
                exit();
            }

            $cred = json_decode($credRaw, true);
            if (!$cred || empty($cred['client_email']) || empty($cred['private_key']) || empty($cred['project_id'])) {
                echo json_encode(['success' => false, 'message' => 'Invalid Service Account JSON. Must contain project_id, client_email and private_key.']);
                exit();
            }
            if ($cred['type'] !== 'service_account') {
                echo json_encode(['success' => false, 'message' => 'File must be a Firebase Service Account JSON (type: service_account)']);
                exit();
            }

            $projectId   = mysqli_real_escape_string($con, $cred['project_id']);
            $clientEmail = mysqli_real_escape_string($con, $cred['client_email']);
            $safeCredRaw = mysqli_real_escape_string($con, $credRaw);
            $safeGsRaw   = !empty($gsRaw) ? ("'" . mysqli_real_escape_string($con, $gsRaw) . "'") : "NULL";

            // Validate google-services.json if provided
            if (!empty($gsRaw)) {
                $gs = json_decode($gsRaw, true);
                if (!$gs || empty($gs['project_info']['project_id'])) {
                    echo json_encode(['success' => false, 'message' => 'Invalid google-services.json format']);
                    exit();
                }
                if ($gs['project_info']['project_id'] !== $cred['project_id']) {
                    echo json_encode([
                        'success' => false,
                        'message' => "Project ID mismatch! Service Account: '{$cred['project_id']}' vs google-services.json: '{$gs['project_info']['project_id']}'. Both must be from the same Firebase project."
                    ]);
                    exit();
                }
            }

            // Always keep only one row (upsert pattern)
            $existing = mysqli_query($con, "SELECT id FROM `firebase_config` LIMIT 1");
            if ($existing && mysqli_num_rows($existing) > 0) {
                $row = mysqli_fetch_assoc($existing);
                $run = mysqli_query($con, "UPDATE `firebase_config` SET
                    `credentials_json` = '$safeCredRaw',
                    `google_services_json` = $safeGsRaw,
                    `project_id` = '$projectId',
                    `client_email` = '$clientEmail',
                    `updated_at` = NOW()
                    WHERE `id` = {$row['id']}");
            } else {
                $run = mysqli_query($con, "INSERT INTO `firebase_config`
                    (`credentials_json`, `google_services_json`, `project_id`, `client_email`)
                    VALUES ('$safeCredRaw', $safeGsRaw, '$projectId', '$clientEmail')");
            }

            if ($run) {
                // Also write to file as backup
                $filePath = __DIR__ . '/firebase_credentials.json';
                @file_put_contents($filePath, $credRaw);

                if (!empty($gsRaw)) {
                    $gsFilePath = dirname(__DIR__, 3) . '/apps/mobile-app/google-services.json';
                    if (is_writable(dirname($gsFilePath))) {
                        @file_put_contents($gsFilePath, $gsRaw);
                    }
                }

                echo json_encode([
                    'success'    => true,
                    'message'    => 'Firebase configuration saved successfully!',
                    'project_id' => $cred['project_id'],
                    'has_google_services' => !empty($gsRaw)
                ]);
            } else {
                echo json_encode(['success' => false, 'message' => 'Database save failed: ' . mysqli_error($con)]);
            }
            exit();
        }

        // ===================================================
        // getFirebaseConfig: Return current Firebase config status for admin UI
        // ===================================================
        else if ($type == 'getFirebaseConfig') {
            @mysqli_query($con, "CREATE TABLE IF NOT EXISTS `firebase_config` (
                `id` INT AUTO_INCREMENT PRIMARY KEY,
                `credentials_json` LONGTEXT NOT NULL,
                `google_services_json` LONGTEXT NULL,
                `project_id` VARCHAR(100) NULL,
                `client_email` VARCHAR(255) NULL,
                `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

            $res = mysqli_query($con, "SELECT `project_id`, `client_email`, `updated_at`,
                (`google_services_json` IS NOT NULL AND `google_services_json` != '') AS has_google_services
                FROM `firebase_config` ORDER BY `id` DESC LIMIT 1");

            if ($res && $row = mysqli_fetch_assoc($res)) {
                echo json_encode([
                    'success'             => true,
                    'configured'          => true,
                    'project_id'          => $row['project_id'],
                    'client_email'        => $row['client_email'],
                    'has_google_services' => (bool)$row['has_google_services'],
                    'updated_at'          => $row['updated_at'],
                ]);
            } else {
                echo json_encode(['success' => true, 'configured' => false, 'message' => 'No Firebase config uploaded yet']);
            }
            exit();
        }

        // ===================================================
        // getGoogleServicesJson: Download stored google-services.json (for APK rebuilds)
        // ===================================================
        else if ($type == 'getGoogleServicesJson') {
            $res = mysqli_query($con, "SELECT `google_services_json` FROM `firebase_config` WHERE `google_services_json` IS NOT NULL LIMIT 1");
            if ($res && $row = mysqli_fetch_assoc($res)) {
                header('Content-Type: application/json');
                header('Content-Disposition: attachment; filename="google-services.json"');
                echo $row['google_services_json'];
            } else {
                echo json_encode(['success' => false, 'message' => 'No google-services.json stored yet']);
            }
            exit();
        }

        if (!function_exists('normalize_basket_media_url_app')) {
            function normalize_basket_media_url_app($img, $baseUrl) {
                if (empty($img)) return '';
                $trimmed = trim($img);
                if (preg_match('#^https?://(?!localhost|127\.0\.0\.1)#i', $trimmed) && strpos($trimmed, '/DBI-project/MTN_Fresh/dashboard/') === false && strpos($trimmed, '/DBI-project/MTN-Fresh/dashboard/') === false) {
                    return $trimmed;
                }
                if (preg_match('#(?:https?://[^/]+)?/DBI-project/MTN[-_]Fresh/dashboard/(.+)#i', $trimmed, $m)) {
                    return $baseUrl . ltrim($m[1], '/');
                }
                if (strpos($trimmed, 'http') === 0) {
                    return $trimmed;
                }
                return $baseUrl . ltrim($trimmed, '/');
            }
        }

        if (!function_exists('format_basket_row_app')) {
            function format_basket_row_app($row, $con, $baseUrl) {
                $row['image'] = normalize_basket_media_url_app($row['image'] ?? '', $baseUrl);
                $rawItems = !empty($row['items']) ? json_decode($row['items'], true) : [];
                if (!is_array($rawItems)) $rawItems = [];

                $totalItemsCount = max(1, count($rawItems));
                $baseBasketPrice = (float)($row['selling_price'] ?? 0);
                $baseBasketMrp = (float)($row['mrp'] ?? $baseBasketPrice);
                $proportionalItemPrice = round($baseBasketPrice / $totalItemsCount);
                $proportionalItemMrp = max($proportionalItemPrice, round($baseBasketMrp / $totalItemsCount));

                $formattedItems = [];
                foreach ($rawItems as $it) {
                    if (is_string($it)) {
                        $it = ['name' => $it, 'quantity' => '1 pack'];
                    }
                    $itemName = trim($it['name'] ?? '');
                    $itemImg = $it['image'] ?? '';
                    $pId = $it['p_id'] ?? null;
                    $itemPrice = isset($it['price']) ? (float)$it['price'] : (isset($it['selling_price']) ? (float)$it['selling_price'] : 0);
                    $itemMrp = isset($it['mrp']) ? (float)$it['mrp'] : 0;

                    // Lookup by p_id if present
                    if (!empty($pId) && ($itemPrice <= 0 || empty($itemImg))) {
                        $pq = mysqli_query($con, "SELECT `image_path`, `p_id`, `selling_price`, `mrp` FROM `product` WHERE `p_id` = '" . mysqli_real_escape_string($con, $pId) . "' LIMIT 1");
                        if ($pq && $prow = mysqli_fetch_assoc($pq)) {
                            if (empty($itemImg)) $itemImg = $prow['image_path'];
                            if ($itemPrice <= 0 && !empty($prow['selling_price'])) $itemPrice = (float)$prow['selling_price'];
                            if ($itemMrp <= 0 && !empty($prow['mrp'])) $itemMrp = (float)$prow['mrp'];
                        }
                    }

                    // Lookup by name if image or price is missing
                    if ((empty($itemImg) || $itemPrice <= 0) && !empty($itemName)) {
                        $cleanName = mysqli_real_escape_string($con, $itemName);
                        // Tier 1: Direct substring
                        $pq = mysqli_query($con, "SELECT `image_path`, `p_id`, `selling_price`, `mrp` FROM `product` WHERE `name` LIKE '%$cleanName%' LIMIT 1");
                        if ($pq && $prow = mysqli_fetch_assoc($pq)) {
                            if (empty($itemImg)) $itemImg = $prow['image_path'];
                            if (empty($pId)) $pId = $prow['p_id'];
                            if ($itemPrice <= 0 && !empty($prow['selling_price'])) $itemPrice = (float)$prow['selling_price'];
                            if ($itemMrp <= 0 && !empty($prow['mrp'])) $itemMrp = (float)$prow['mrp'];
                        }
                        // Tier 2: Without parentheses
                        if (empty($itemImg) || $itemPrice <= 0) {
                            $withoutParens = trim(preg_replace('/\s*\(.*?\)\s*/', ' ', $itemName));
                            if (!empty($withoutParens) && $withoutParens !== $itemName) {
                                $cleanWithout = mysqli_real_escape_string($con, $withoutParens);
                                $pq = mysqli_query($con, "SELECT `image_path`, `p_id`, `selling_price`, `mrp` FROM `product` WHERE `name` LIKE '%$cleanWithout%' LIMIT 1");
                                if ($pq && $prow = mysqli_fetch_assoc($pq)) {
                                    if (empty($itemImg)) $itemImg = $prow['image_path'];
                                    if (empty($pId)) $pId = $prow['p_id'];
                                    if ($itemPrice <= 0 && !empty($prow['selling_price'])) $itemPrice = (float)$prow['selling_price'];
                                    if ($itemMrp <= 0 && !empty($prow['mrp'])) $itemMrp = (float)$prow['mrp'];
                                }
                            }
                        }
                        // Tier 3: Inside parentheses
                        if ((empty($itemImg) || $itemPrice <= 0) && preg_match_all('/\((.*?)\)/', $itemName, $matches)) {
                            foreach ($matches[1] as $inParen) {
                                $inParen = trim(mysqli_real_escape_string($con, $inParen));
                                if (strlen($inParen) >= 3) {
                                    $pq = mysqli_query($con, "SELECT `image_path`, `p_id`, `selling_price`, `mrp` FROM `product` WHERE `name` LIKE '%$inParen%' LIMIT 1");
                                    if ($pq && $prow = mysqli_fetch_assoc($pq)) {
                                        if (empty($itemImg)) $itemImg = $prow['image_path'];
                                        if (empty($pId)) $pId = $prow['p_id'];
                                        if ($itemPrice <= 0 && !empty($prow['selling_price'])) $itemPrice = (float)$prow['selling_price'];
                                        if ($itemMrp <= 0 && !empty($prow['mrp'])) $itemMrp = (float)$prow['mrp'];
                                        break;
                                    }
                                }
                            }
                        }
                        // Tier 4: Keyword matching
                        if (empty($itemImg) || $itemPrice <= 0) {
                            $words = preg_split('/[\s,\(\)\-\–\/]+/', strtolower($itemName));
                            $ignore = ['farm', 'fresh', 'crisp', 'tender', 'round', 'fragrant', 'juicy', 'sweet', 'royal', 'premium', 'delicious', 'imported', 'pack', 'green', 'red', 'purple', 'box', 'pcs', 'kg', 'gm', 'g', 'bunch', 'daily', 'super', 'regular'];
                            foreach ($words as $kw) {
                                if (strlen($kw) >= 3 && !in_array($kw, $ignore)) {
                                    $root = rtrim(rtrim($kw, 's'), 'e');
                                    if (strlen($root) < 3) $root = $kw;
                                    $cleanKw = mysqli_real_escape_string($con, $root);
                                    $pq = mysqli_query($con, "SELECT `image_path`, `p_id`, `selling_price`, `mrp` FROM `product` WHERE `name` LIKE '%$cleanKw%' LIMIT 1");
                                    if ($pq && $prow = mysqli_fetch_assoc($pq)) {
                                        if (empty($itemImg)) $itemImg = $prow['image_path'];
                                        if (empty($pId)) $pId = $prow['p_id'];
                                        if ($itemPrice <= 0 && !empty($prow['selling_price'])) $itemPrice = (float)$prow['selling_price'];
                                        if ($itemMrp <= 0 && !empty($prow['mrp'])) $itemMrp = (float)$prow['mrp'];
                                        break;
                                    }
                                }
                            }
                        }
                    }

                    if ($itemPrice <= 0) {
                        $itemPrice = $proportionalItemPrice;
                    }
                    if ($itemMrp <= 0) {
                        $itemMrp = max($itemPrice, $proportionalItemMrp);
                    }

                    $itemImg = normalize_basket_media_url_app($itemImg, $baseUrl);

                    $formattedItems[] = [
                        'name' => $itemName,
                        'quantity' => $it['quantity'] ?? '1 pack',
                        'image' => $itemImg,
                        'p_id' => $pId,
                        'price' => (float)$itemPrice,
                        'selling_price' => (float)$itemPrice,
                        'mrp' => (float)$itemMrp
                    ];
                }

                $row['items'] = $formattedItems;
                $row['selling_price'] = (float)$row['selling_price'];
                $row['mrp'] = (float)$row['mrp'];
                $row['allow_customization'] = (int)($row['allow_customization'] ?? 0);
                return $row;
            }
        }

        if ($type == 'fetch_baskets') {
            header('Content-Type: application/json');
            $protocol = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on') ? "https" : "http";
            $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
            $reqUri = $_SERVER['REQUEST_URI'] ?? '';
            $subPath = (strpos($reqUri, '/DBI-project/MTN_Fresh/') !== false || strpos($reqUri, '/DBI-project/MTN-Fresh/') !== false) ? '/DBI-project/MTN_Fresh/dashboard/' : '/dashboard/';
            $baseUrl = $protocol . '://' . $host . $subPath;

            $sql = "SELECT * FROM `baskets` WHERE `status` = 1 ORDER BY `id` DESC";
            $result = mysqli_query($con, $sql);
            $baskets = [];
            if ($result) {
                while ($row = mysqli_fetch_assoc($result)) {
                    $baskets[] = format_basket_row_app($row, $con, $baseUrl);
                }
            }
            echo json_encode(['success' => true, 'data' => $baskets]);
            exit();
        }

        if ($type == 'fetch_basket_by_id') {
            header('Content-Type: application/json');
            $protocol = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on') ? "https" : "http";
            $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
            $reqUri = $_SERVER['REQUEST_URI'] ?? '';
            $subPath = (strpos($reqUri, '/DBI-project/MTN_Fresh/') !== false || strpos($reqUri, '/DBI-project/MTN-Fresh/') !== false) ? '/DBI-project/MTN_Fresh/dashboard/' : '/dashboard/';
            $baseUrl = $protocol . '://' . $host . $subPath;

            $id = (int)($_POST['id'] ?? $_GET['id'] ?? 0);
            $sql = "SELECT * FROM `baskets` WHERE `id` = $id LIMIT 1";
            $result = mysqli_query($con, $sql);
            if ($result && $row = mysqli_fetch_assoc($result)) {
                $row = format_basket_row_app($row, $con, $baseUrl);
                echo json_encode(['success' => true, 'data' => $row]);
            } else {
                echo json_encode(['success' => false, 'message' => 'Basket not found']);
            }
            exit();
        }

        // Fruit Mandi: Live Wallet Balance & Transaction History
        if ($type == 'getWalletDetails') {
            header('Content-Type: application/json');
            if (!$isFruitMandiClient) {
                echo json_encode(['success' => false, 'message' => 'Not enabled for this client']);
                exit();
            }
            fm_ensure_wallet_and_referral_tables($con);
            $userRow = fm_resolve_request_user($con, $_POST);
            if (!$userRow) {
                echo json_encode(['success' => true, 'wallet_balance' => 0, 'transactions' => []]);
                exit();
            }
            $uid = mysqli_real_escape_string($con, (string)$userRow['user_id']);
            $mobile = mysqli_real_escape_string($con, (string)($userRow['mobile'] ?? ''));
            $where = !empty($mobile) ? "(`user_id` = '$uid' OR `user_id` = '$mobile')" : "`user_id` = '$uid'";
            $txRes = mysqli_query($con, "SELECT `id`, `tx_type`, `source`, `amount`, `title`, `description`, `reference_id`, `created_at` FROM `wallet_transactions` WHERE $where ORDER BY `id` DESC LIMIT 50");
            $txList = [];
            if ($txRes) {
                while ($tx = mysqli_fetch_assoc($txRes)) {
                    $tx['amount'] = (float)$tx['amount'];
                    $txList[] = $tx;
                }
            }
            echo json_encode([
                'success' => true,
                'wallet_balance' => (float)($userRow['wallet_balance'] ?? 0),
                'transactions' => $txList,
            ]);
            exit();
        }

        // Fruit Mandi: Dynamic Refer & Earn Config, Unique Code & Live Activity
        if ($type == 'getReferralStats') {
            header('Content-Type: application/json');
            if (!$isFruitMandiClient) {
                echo json_encode(['success' => false, 'message' => 'Not enabled for this client']);
                exit();
            }
            fm_ensure_wallet_and_referral_tables($con);
            $setRes = mysqli_query($con, "SELECT `referrer_reward`, `referee_discount`, `invite_title`, `invite_subtitle` FROM `referral_settings` WHERE `id` = 1 LIMIT 1");
            $settings = ($setRes && mysqli_num_rows($setRes) > 0) ? mysqli_fetch_assoc($setRes) : ['referrer_reward' => 150, 'referee_discount' => 100, 'invite_title' => '', 'invite_subtitle' => ''];
            $referrerReward = (float)$settings['referrer_reward'];
            $refereeDiscount = (float)$settings['referee_discount'];
            $inviteTitle = (string)($settings['invite_title'] ?? '');
            $inviteSubtitle = (string)($settings['invite_subtitle'] ?? '');

            $userRow = fm_resolve_request_user($con, $_POST);
            if (!$userRow) {
                echo json_encode([
                    'success' => true,
                    'referral_code' => '',
                    'referrer_reward' => $referrerReward,
                    'referee_discount' => $refereeDiscount,
                    'invite_title' => $inviteTitle,
                    'invite_subtitle' => $inviteSubtitle,
                    'total_earned' => 0,
                    'friends_joined' => 0,
                    'pending_bonus' => 0,
                ]);
                exit();
            }

            $uid = (string)$userRow['user_id'];
            $escUid = mysqli_real_escape_string($con, $uid);
            $code = strtoupper(trim((string)($userRow['refrel_code'] ?? '')));
            // Ensure universal brand-agnostic OFFER code if missing or legacy MTN/DBI prefix
            if ($code === '' || strpos($code, 'MTN') === 0 || strpos($code, 'DBI') === 0 || strpos($code, 'FRUIT-') === 0) {
                $legacyDigits = preg_replace('/^[A-Z-]+/', '', $code);
                $code = fm_generate_unique_referral_code($con, $uid, $legacyDigits);
                $escCode = mysqli_real_escape_string($con, $code);
                mysqli_query($con, "UPDATE `user` SET `refrel_code` = '$escCode' WHERE `user_id` = '$escUid'");
            }

            $statsRes = mysqli_query($con, "SELECT 
                COUNT(*) AS friends_joined,
                COALESCE(SUM(CASE WHEN `status` = 'credited' THEN `referrer_reward` ELSE 0 END), 0) AS total_earned,
                COALESCE(SUM(CASE WHEN `status` = 'pending' THEN `referrer_reward` ELSE 0 END), 0) AS pending_bonus
                FROM `referral_logs` WHERE `referrer_user_id` = '$escUid'");
            $statsRow = ($statsRes && mysqli_num_rows($statsRes) > 0) ? mysqli_fetch_assoc($statsRes) : [];

            echo json_encode([
                'success' => true,
                'referral_code' => $code,
                'referrer_reward' => $referrerReward,
                'referee_discount' => $refereeDiscount,
                'invite_title' => $inviteTitle,
                'invite_subtitle' => $inviteSubtitle,
                'total_earned' => (float)($statsRow['total_earned'] ?? 0),
                'friends_joined' => (int)($statsRow['friends_joined'] ?? 0),
                'pending_bonus' => (float)($statsRow['pending_bonus'] ?? 0),
            ]);
            exit();
        }

?>