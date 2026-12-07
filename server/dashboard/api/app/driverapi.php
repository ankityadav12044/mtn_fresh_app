<?php
date_default_timezone_set("Asia/Kolkata");
header("Access-Control-Allow-Origin:*"); 
// header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
// header("Access-Control-Allow-Headers: Content-Type, Authorization");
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


  $type=$_POST['type'];    

//    echo "hello"; die();

   function base64_to_jpeg($base64_string, $output_file) {
    $ifp = fopen( $output_file, 'wb' ); 
    $data = explode( ',', $base64_string );
    fwrite( $ifp, base64_decode( $data[ 1 ] ) );
    fclose( $ifp ); 
    return $output_file; 
    }




          if($type == 'signup') {
        $fullName = $_POST['fullName'];
        $email = $_POST['email'];
        $mobileNumber = $_POST['mobileNumber'];
        $password = $_POST['password'];
        $deviceID = $_POST['DeviceToken'] ?? null; 
        $walletBalance = 0; // Initial wallet balance
        $status = 'true'; // Active user
        $date = date('Y-m-d H:i:s'); // Current date and time
        $prefix = strtoupper(substr(function_exists('getAppEnv') ? getAppEnv('APP_NAME', 'MTN') : 'MTN', 0, 3)); // Client prefix for referral code
    //  $hashedPassword = password_hash($password, PASSWORD_BCRYPT);
        $checkMobileQuery = "SELECT * FROM `delivery_man` WHERE `mobile` = '$mobileNumber'";
        $mobileCheckResult = mysqli_query($con, $checkMobileQuery);
    
        if(mysqli_num_rows($mobileCheckResult) > 0) {
            echo "Mobile number already exists.";
            exit();
        }
    
        // Generate a unique referral code
        do {
            $uniqueNumber = str_pad(rand(0, 9999), 4, '0', STR_PAD_LEFT); // Random 4-digit number
            $referralCode = $prefix . $uniqueNumber;
    
            $checkReferralQuery = "SELECT * FROM `delivery_man` WHERE `refrel_code` = '$referralCode'";
            $referralCheckResult = mysqli_query($con, $checkReferralQuery);
        } while(mysqli_num_rows($referralCheckResult) > 0);
    
        // Insert the user data
        $query = "INSERT INTO `delivery_man`(`full_name`, `mobile`, `email`, `password`, `refrel_code`, `wallet_balance`, `device_id`, `status`, `date`) 
                  VALUES ('$fullName', '$mobileNumber', '$email', '$password', '$referralCode', '$walletBalance', '$deviceID', '$status', '$date')";
        $run = mysqli_query($con, $query);
    
        if($run) {
            echo "success";
        } else {
            echo "error";
        }
    }
     


        else if($type == 'login'){
            $mobileNumber = $_POST['mobileNumber'];
            $password = $_POST['password'];
            $DeviceToken = $_POST['DeviceToken'];

        $checkMobileQuery = "SELECT * FROM `delivery_man` WHERE `mobile_number` = '$mobileNumber'";
        $mobileCheckResult = mysqli_query($con, $checkMobileQuery);
         $data = [];
        if(mysqli_num_rows($mobileCheckResult) > 0) {
            $row=mysqli_fetch_assoc($mobileCheckResult);
             $hashedPasswordFromDb = $row['password'];
            if($password==$row['password']){
                 $update = "UPDATE `delivery_man` SET `device_id`='$DeviceToken' WHERE mobile_number ='$mobileNumber'";
                 $run = mysqli_query($con, $update);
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
            // echo "Mobile number does not exists.";
             $data = [
                        'message' => 'Mobile number does not exists',
                        ];
                echo json_encode($data);
            exit();
        }

        }


         else if($type =='loadOrder'){
             
            $driver_id =$_POST['driver_id'];

            $query="SELECT 
    -- assigned_delivery_man (a)
    a.id AS assign_id,
    a.driver_id,
    a.order_id AS assign_order_id,
    a.date AS assign_date,
    a.time AS assign_time,

    -- order (b)
    b.id AS order_id,
    b.user_id AS order_user_id,
    b.idfr,
    b.address_id,
    b.total,
    b.date AS order_date,
    b.time AS order_time,
    b.order_type,
    b.payment_methode,
    b.del_charge,
    b.handling_charge,
    b.coupon_id,
    b.coupon_amount,
    b.status AS order_status,
    b.dor AS date_of_receiving,

    -- location (c)
    c.id AS location_id,
    c.user_id AS location_user_id,
    c.city,
    c.state,
    c.pin_code,
    c.o_username,
    c.o_mobile,
    c.street,
    c.o_floor,
    c.type AS location_type,
    c.`for` AS location_for,
    c.area,
    c.full_address,
    c.date AS location_date,

    -- user (d)
    d.user_id AS user_id,
    d.full_name,
    d.mobile,
    d.email,
    d.password,
    d.refrel_code,
    d.wallet_balance,
    d.device_id,
    d.user_mode,
    d.status AS user_status,
    d.date AS user_date

FROM `assigned_delivery_man` AS a
LEFT JOIN `order` AS b ON a.order_id = b.id
LEFT JOIN `location` AS c ON b.address_id = c.id
LEFT JOIN `user` AS d ON c.user_id = d.mobile
WHERE a.driver_id = '$driver_id' ORDER BY assign_id DESC"; 
        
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

        
            else if($type=='getOrderDetails'){
                   $idfr = $_POST['idfr'];
                    $cartQuery = "SELECT * FROM `cart` WHERE idfr = '$idfr' AND status = 'false'";
                    $cartRun = mysqli_query($con, $cartQuery);
                    $cartItems = [];
        
                    if (mysqli_num_rows($cartRun) > 0) {
                        while ($cartRow = mysqli_fetch_assoc($cartRun)) {
                            $cartItems[] = $cartRow;
                        }
                         echo json_encode($cartItems);
                    }else{
                        echo 'error';
                    }
            }
            
            else if($type=='updateOrderStatus'){
                
                $id=$_POST['order_id'];  
                $status=$_POST['status'];
                $query ="UPDATE `order` SET `status`='$status' WHERE id ='$id'";
                $run=mysqli_query($con,$query);
                if($run){
                    echo "success";
                }else{
                    echo "error";
                }
             }
             
            else if($type=='checkNewOrder'){
                
                echo 'yes' ; die();
                // $id=$_POST['order_id'];  
                // $status=$_POST['status'];
                $query ="UPDATE `order` SET `status`='$status' WHERE id ='$id'";
                $run=mysqli_query($con,$query);
                if($run){
                    echo "success";
                }else{
                    echo "error";
                }
             }

        
        
        

?>