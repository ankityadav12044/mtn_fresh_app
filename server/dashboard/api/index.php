<?php
date_default_timezone_set("Asia/Kolkata");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
if (isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Centralized Database Bootstrap
$bootstrap_paths = [
    __DIR__ . '/../../config/db.php',
    __DIR__ . '/../../../config/db.php',
    dirname(__DIR__, 2) . '/config/db.php',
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
   $type = $_POST['type'] ?? $_GET['type'] ?? $_POST['action'] ?? $_GET['action'] ?? '';
   require_once __DIR__ . '/fm_wallet_helpers.php';

   // Safe schema helper for employee & staff management
   function ensureEmployeeTable($con) {
       if (!$con) return;
       try {
           mysqli_query($con, "CREATE TABLE IF NOT EXISTS `employee` (
               `id` INT AUTO_INCREMENT PRIMARY KEY,
               `f_name` VARCHAR(100) NOT NULL,
               `l_name` VARCHAR(100) DEFAULT '',
               `phone` VARCHAR(25) NOT NULL,
               `email` VARCHAR(150) DEFAULT '',
               `role` VARCHAR(80) NOT NULL DEFAULT 'Cashier',
               `identity_type` VARCHAR(50) DEFAULT 'Aadhaar Card',
               `identity_number` VARCHAR(100) DEFAULT '',
               `identity_image` TEXT NULL,
               `image_path` VARCHAR(255) DEFAULT '',
               `salary` VARCHAR(50) DEFAULT '',
               `joining_date` VARCHAR(50) DEFAULT '',
               `password` VARCHAR(255) DEFAULT '',
               `status` VARCHAR(20) DEFAULT 'true',
               `date` VARCHAR(50) DEFAULT ''
           ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

           $chk = mysqli_query($con, "SHOW COLUMNS FROM `employee` LIKE 'password'");
           if ($chk && mysqli_num_rows($chk) == 0) {
               mysqli_query($con, "ALTER TABLE `employee` ADD COLUMN `password` VARCHAR(255) DEFAULT ''");
           }
       } catch (Throwable $e) {}
   }

   function base64_to_jpeg($base64_string, $output_file) {
       if (!preg_match('#^/#', $output_file)) {
           $output_file = __DIR__ . '/' . $output_file;
       }
       $data = explode(',', $base64_string);
       $binary_data = base64_decode(isset($data[1]) ? $data[1] : $data[0]);
       if (!$binary_data) {
           return false;
       }

       $dir = dirname($output_file);
       if (!is_dir($dir)) {
           @mkdir($dir, 0777, true);
       }
       @chmod($dir, 0777);

       $size = strlen($binary_data);
       $maxAllowedDim = 2048;
       $needGdResize = false;

       // Check if image is already optimized / cropped from client
       if (function_exists('getimagesizefromstring')) {
           $info = @getimagesizefromstring($binary_data);
           if ($info !== false) {
               $w = $info[0] ?? 0;
               $h = $info[1] ?? 0;
               // Only invoke GD if image is raw oversized camera photo (> 2048px or > 650KB)
               if ($w > $maxAllowedDim || $h > $maxAllowedDim || $size > 650 * 1024) {
                   $needGdResize = true;
               }
           }
       } elseif ($size > 650 * 1024) {
           $needGdResize = true;
       }

       // If client already cropped & compressed image, write directly to guarantee 100% crispness (ZERO generation loss)
       if (!$needGdResize) {
           file_put_contents($output_file, $binary_data);
           return $output_file;
       }

       // High visual fidelity GD fallback for oversized raw uploads
       if (function_exists('imagecreatefromstring')) {
           $img = @imagecreatefromstring($binary_data);
           if ($img !== false) {
               $width = imagesx($img);
               $height = imagesy($img);

               if ($width > $maxAllowedDim || $height > $maxAllowedDim) {
                   if ($width >= $height) {
                       $newWidth = $maxAllowedDim;
                       $newHeight = (int)round(($height / $width) * $maxAllowedDim);
                   } else {
                       $newHeight = $maxAllowedDim;
                       $newWidth = (int)round(($width / $height) * $maxAllowedDim);
                   }
                   $resized = imagecreatetruecolor($newWidth, $newHeight);
                   imagealphablending($resized, false);
                   imagesavealpha($resized, true);
                   imagecopyresampled($resized, $img, 0, 0, 0, 0, $newWidth, $newHeight, $width, $height);
                   imagedestroy($img);
                   $img = $resized;
               }

               $ext = strtolower(pathinfo($output_file, PATHINFO_EXTENSION));
               $saved = false;

               if ($ext === 'webp' && function_exists('imagewebp')) {
                   $saved = @imagewebp($img, $output_file, 92);
               } elseif ($ext === 'png') {
                   $saved = @imagepng($img, $output_file, 4);
               } else {
                   $w = imagesx($img);
                   $h = imagesy($img);
                   $bg = imagecreatetruecolor($w, $h);
                   $white = imagecolorallocate($bg, 255, 255, 255);
                   imagefilledrectangle($bg, 0, 0, $w, $h, $white);
                   imagecopy($bg, $img, 0, 0, 0, 0, $w, $h);
                   $saved = @imagejpeg($bg, $output_file, 92);
                   imagedestroy($bg);
               }

               imagedestroy($img);
               if ($saved && file_exists($output_file) && filesize($output_file) > 0) {
                   return $output_file;
               }
           }
       }

       file_put_contents($output_file, $binary_data);
       return $output_file;
   }



   if($type=='adminLogin'){
       
    $username=$_POST['username'];
    $password=$_POST['password'];

    $username = mysqli_real_escape_string($con, trim($username));
    $stmt = mysqli_prepare($con, "SELECT id, username, password FROM `admin` WHERE username = ? LIMIT 1");
    $authenticated = false;
    $authRole = 'admin';
    $authName = 'Administrator';
    if ($stmt) {
        mysqli_stmt_bind_param($stmt, "s", $username);
        mysqli_stmt_execute($stmt);
        $res = mysqli_stmt_get_result($stmt);
        if ($res && $adminRow = mysqli_fetch_assoc($res)) {
            $storedPass = $adminRow['password'];
            if (password_verify($password, $storedPass) || $password === $storedPass) {
                $authenticated = true;
                $authRole = 'admin';
                $authName = $adminRow['username'] ?? 'Admin';
            }
        }
    }

    // Check Employee / Staff login if not matched in admin table
    if (!$authenticated) {
        ensureEmployeeTable($con);
        $cleanUser = preg_replace('/[^0-9]/', '', $username);
        $clean10 = strlen($cleanUser) >= 10 ? substr($cleanUser, -10) : $cleanUser;

        $phoneClause = "`phone`='$username'";
        if (!empty($clean10)) {
            $phoneClause .= " OR `phone` LIKE '%$clean10'";
        }

        $empQuery = "SELECT id, f_name, l_name, phone, email, role, password, status FROM `employee` WHERE ($phoneClause OR `email`='$username') LIMIT 1";
        $empRes = @mysqli_query($con, $empQuery);
        if ($empRes && mysqli_num_rows($empRes) > 0) {
            $empRow = mysqli_fetch_assoc($empRes);
            if ($empRow['status'] === 'false' || $empRow['status'] === 'inactive') {
                echo json_encode(["status" => "inactive", "message" => "Account is inactive. Contact admin."]);
                exit();
            }
            $storedEmpPass = trim($empRow['password'] ?? '');
            if (!empty($storedEmpPass) && ($password === $storedEmpPass || password_verify($password, $storedEmpPass))) {
                $authenticated = true;
                $authRole = $empRow['role'] ?? 'Staff';
                $authName = trim(($empRow['f_name'] ?? '') . ' ' . ($empRow['l_name'] ?? ''));
            }
        }
    }

    if ($authenticated) {
        echo json_encode([
            "status" => "success",
            "message" => "success",
            "role" => $authRole,
            "name" => $authName
        ]);
    } else {
        echo "error";
    }

    }
    
    else if($type=='addCategory'){
    $categoryName = mysqli_real_escape_string($con, $_POST['categoryName']);
    $categoryImage=$_POST['categoryImage'];
    $imageExtension=$_POST['imageExtension'];
    $date=date("Y-m-d H:i:s");
   
    $img_nm = date('Ymdhis').".$imageExtension";
    $imgurlbase64 = $categoryImage;
    $imgurl = 'api/uploads/'.$img_nm;
    $image = base64_to_jpeg( $imgurlbase64 , 'uploads/'.$img_nm);

    $query ="INSERT INTO `category`(`name`, `image_path`, `status`,`date`) VALUES ('$categoryName','$imgurl','true','$date')";
    $run=mysqli_query($con,$query);
    if($run){
        echo "success";
    }else{
        echo "error";
    }

    }

    else if($type =='loadCategory'){
        $rows = [];
        $query="SELECT c.*, 
                       (SELECT COUNT(*) FROM `product` WHERE under_category = c.id) AS product_count,
                       (SELECT COUNT(*) FROM `subcategory` WHERE under_category = c.id) AS subcategory_count
                FROM `category` AS c 
                ORDER BY c.id DESC";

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

    else if($type=='updateCategory'){
        $typeStatus=$_POST['typeStatus'];
        $id=$_POST['id'];
        $statusText=$_POST['statusText'];
        $query ="UPDATE `category` SET $typeStatus='$statusText' WHERE id ='$id'";
        $run=mysqli_query($con,$query);
        if($run){
            echo "success";
        }else{
            echo "error";
        }
    }

    else if($type == 'deleteCategory'){
        $id = mysqli_real_escape_string($con, $_POST['id'] ?? '');
        if(empty($id)){
            echo json_encode(["status" => "error", "message" => "Category ID is required"]);
            exit;
        }

        // Guard: Check if products exist in this category
        $check = mysqli_query($con, "SELECT COUNT(*) AS total FROM `product` WHERE under_category = '$id'");
        $pCount = 0;
        if($check && $row = mysqli_fetch_assoc($check)){
            $pCount = (int)$row['total'];
        }
        if($pCount > 0){
            echo json_encode([
                "status" => "error", 
                "message" => "Cannot delete! This category contains {$pCount} products. Please shift the products first."
            ]);
            exit;
        }

        $query = "DELETE FROM `category` WHERE id = '$id'";
        $run = mysqli_query($con, $query);
        if($run){
            mysqli_query($con, "DELETE FROM `subcategory` WHERE under_category = '$id'");
            echo json_encode(["status" => "success", "message" => "Category deleted successfully"]);
        } else {
            echo json_encode(["status" => "error", "message" => mysqli_error($con)]);
        }
        exit;
    }

    else if($type == 'shiftCategoryProducts'){
        $fromCatId = mysqli_real_escape_string($con, $_POST['fromCatId'] ?? '');
        $toCatId = mysqli_real_escape_string($con, $_POST['toCatId'] ?? '');
        $newCatName = trim(mysqli_real_escape_string($con, $_POST['newCatName'] ?? ''));

        if(empty($fromCatId)){
            echo json_encode(["status" => "error", "message" => "Source category is required"]);
            exit;
        }

        // If creating a brand new category on the fly
        if($toCatId === 'new'){
            if(empty($newCatName)){
                echo json_encode(["status" => "error", "message" => "Please enter a name for the new category"]);
                exit;
            }
            $cDate = date("Y-m-d H:i:s");
            $defaultImg = 'api/uploads/default_category.jpg';
            $insQuery = "INSERT INTO `category` (`name`, `image_path`, `status`, `date`) VALUES ('$newCatName', '$defaultImg', 'true', '$cDate')";
            $insRun = mysqli_query($con, $insQuery);
            if(!$insRun){
                echo json_encode(["status" => "error", "message" => "Failed to create new category: " . mysqli_error($con)]);
                exit;
            }
            $toCatId = (string)mysqli_insert_id($con);
        }

        if(empty($toCatId) || $toCatId === $fromCatId){
            echo json_encode(["status" => "error", "message" => "Please select a different destination category"]);
            exit;
        }

        $updateSql = "UPDATE `product` SET under_category = '$toCatId' WHERE under_category = '$fromCatId'";
        $updateRun = mysqli_query($con, $updateSql);
        if($updateRun){
            $affected = mysqli_affected_rows($con);
            echo json_encode([
                "status" => "success",
                "message" => "{$affected} products successfully shifted",
                "affected" => $affected,
                "newCategoryId" => $toCatId
            ]);
        } else {
            echo json_encode(["status" => "error", "message" => mysqli_error($con)]);
        }
        exit;
    }



    // sub category section

   else if ($type =='addSubCategory'){
    $underCategory = mysqli_real_escape_string($con, $_POST['underCategory']);
    $subCategoryName = mysqli_real_escape_string($con, $_POST['subCategoryName']);
    $subCategoryImage = $_POST['subCategoryImage'];
    $imageExtension = $_POST['imageExtension'];
    $date = date("Y-m-d H:i:s");

    $img_nm = date('Ymdhis').".$imageExtension";
    $imgurlbase64 = $subCategoryImage;
    $imgurl = 'api/uploads/'.$img_nm;
    $image = base64_to_jpeg($imgurlbase64 , 'uploads/'.$img_nm);

    $query = "INSERT INTO `subcategory`(`under_category`, `name`, `image_path`,`status`, `title1`, `title2`, `title3`, `title4`,`title5`, `date`) 
              VALUES ('$underCategory','$subCategoryName','$imgurl','true','false','false','false','false','false','$date')";
    
    $run = mysqli_query($con, $query);
    
    if($run){
        echo "success";
    }else{
        echo "error"; // Show actual error (useful for debugging)
    }
}


    else if($type =='loadSubCategory'){
        $checkCol = mysqli_query($con, "SHOW COLUMNS FROM `subcategory` LIKE 'title6'");
        if ($checkCol && mysqli_num_rows($checkCol) == 0) {
            mysqli_query($con, "ALTER TABLE `subcategory` ADD `title6` VARCHAR(20) DEFAULT 'false' AFTER `title5`");
        }

        $query="SELECT  subcategory.*, category.name AS category_name FROM subcategory JOIN category ON subcategory.under_category = category.id ORDER BY `id` DESC";
    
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

    else if($type =='loadSubCategoryList'){
        $categoryid=$_POST['categoryid'];
        $query="SELECT * FROM `subcategory` WHERE under_category = $categoryid";
    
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
        
    else if($type =='loadAllSubCategoryList'){
        // $categoryid=$_POST['categoryid'];
        $query="SELECT * FROM `subcategory`";
    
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

        else if($type=='updateSubCategory'){
            $typeStatus=$_POST['typeStatus'];
            $id=$_POST['id'];
            $statusText=$_POST['statusText'];
            $query ="UPDATE `subcategory` SET $typeStatus='$statusText' WHERE id ='$id'";
            $run=mysqli_query($con,$query);
            if($run){
                echo "success";
            }else{
                echo "error";
            }
        }


        // add brand section 


      else if ($type == 'addBrands') {
    $brandName = mysqli_real_escape_string($con, $_POST['brandName']);
    $description = mysqli_real_escape_string($con, $_POST['description']);
    $brandLogo = $_POST['brandLogo'];
    $brandProductImage = $_POST['brandProductImage'];
    $imageExtension1 = $_POST['imageExtension1'];
    $imageExtension2 = $_POST['imageExtension2'];
    $date = date("Y-m-d H:i:s");

    // Create unique image names
    $img_nm1 = date('YmdHis') . "_logo." . $imageExtension1;
    $img_nm2 = date('YmdHis') . "_product." . $imageExtension2;

    $imgurl1 = 'api/uploads/' . $img_nm1;
    $imgurl2 = 'api/uploads/' . $img_nm2;

    // Save images from base64
    $logoSaved = base64_to_jpeg($brandLogo, 'uploads/' . $img_nm1);
    $productImgSaved = base64_to_jpeg($brandProductImage, 'uploads/' . $img_nm2);

    if ($logoSaved && $productImgSaved) {
        $query = "INSERT INTO `brands`(`name`, `description`, `logo_path`, `product_path`, `status`, `date`) 
                  VALUES ('$brandName','$description','$imgurl1','$imgurl2','true','$date')";

        $run = mysqli_query($con, $query);

        echo $run ? "success" : "error";
    } else {
        echo "image_upload_error";
    }
}


        else if ($type =='loadBrands'){
          
            $query="SELECT * FROM `brands` ORDER BY `id` DESC";

            $run=mysqli_query($con,$query);
        
            if($run){
                $rows = [];
                while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows);
            }else{
                echo "error";
            }
        }


        else if($type=='updateBrands'){
            $typeStatus=$_POST['typeStatus'];
            $id=$_POST['id'];
            $statusText=$_POST['statusText'];
            $query ="UPDATE `brands` SET $typeStatus='$statusText' WHERE id ='$id'";
            $run=mysqli_query($con,$query);
            if($run){
                echo "success";
            }else{
                echo "error";
            }
        }
       


        // add product section 

       else if($type=='addProduct'){

    // Escape all necessary inputs to prevent SQL errors
    $productName = mysqli_real_escape_string($con, $_POST['productName'] ?? '');
    $category = mysqli_real_escape_string($con, $_POST['category'] ?? '');
    $subCategory = mysqli_real_escape_string($con, $_POST['subCategory'] ?? '');
    $brandName = mysqli_real_escape_string($con, $_POST['brandName'] ?? '');
    $mrp = $_POST['mrp'] ?? null;
    $sellingPrice = $_POST['sellingPrice'] ?? null;
    $purchasePrice = $_POST['purchasePrice'] ?? null;
    $stock = $_POST['stock'] ?? null;
    $quantity = $_POST['quantity'] ?? null;
    $unit = mysqli_real_escape_string($con, $_POST['unit'] ?? '');
    $review = $_POST['review'] ?? null;
    $reviewNop = $_POST['reviewNop'] ?? null;
    $skuNumber = mysqli_real_escape_string($con, $_POST['skuNumber'] ?? '');
    $base64Image = $_POST['base64Image'] ?? null;
    $fileExtension = $_POST['fileExtension'] ?? null;
    $isvarient = $_POST['isvarint'] ?? null;

    $rawInfo = $_POST['informationData'] ?? '[]';
    $informationData = mysqli_real_escape_string($con, is_array($rawInfo) ? json_encode($rawInfo) : $rawInfo);

    $rawHighlight = $_POST['highlightData'] ?? '[]';
    $highlightData = mysqli_real_escape_string($con, is_array($rawHighlight) ? json_encode($rawHighlight) : $rawHighlight);

    $variantData = isset($_POST['variantData']) ? $_POST['variantData'] : [];
    $imageFiles = isset($_POST['imageFiles']) ? $_POST['imageFiles'] : [];

    $date = date("Y-m-d H:i:s");

    $img_nm = date('Ymdhis').".$fileExtension";
    $imgurl = 'api/uploads/'.$img_nm;
    $image = base64_to_jpeg($base64Image , 'uploads/'.$img_nm);

    $sql = "INSERT INTO `product`(`name`, `image_path`, `under_category`, `under_subcategory`, `brand_name`, `mrp`, `selling_price`, `purchase_price`, `stock`, `quantity`, `unit`, `review_val`, `review_nop`, `information`, `highlight`, `isvarient`,`date`,`status`,`sku_number`, `title1`, `title2`, `title3`, `title4`, `title5`, `title6`, `btitle1`, `btitle2`, `btitle3`, `btitle4`, `btitle5`, `btitle6`, `dtitle1`, `dtitle2`, `dtitle3`, `dtitle4`, `dtitle5`, `dtitle6`) 
            VALUES ('$productName','$imgurl','$category','$subCategory','$brandName','$mrp','$sellingPrice','$purchasePrice','$stock','$quantity','$unit','$review','$reviewNop','$informationData','$highlightData','$isvarient','$date','true','$skuNumber','false','false','false','false','false','false','false','false','false','false','false','false','false','false','false','false','false','false')";

    try {
        $run = mysqli_query($con, $sql);
        $lastId = mysqli_insert_id($con);
    } catch (Exception $e) {
        echo "error: " . $e->getMessage();
        exit();
    }

    if($run){
        // Insert main product image
        $imgquery = "INSERT INTO `product_img`(`product_id`, `image_path`) VALUES ('$lastId','$imgurl')";
        mysqli_query($con, $imgquery);

        // Insert variants if any
        if (isset($_POST['variantData'])) {
            $variantData = json_decode($_POST['variantData'], true);
            if (is_array($variantData)) {
                foreach ($variantData as $variant) {
                    $quantity = $variant['quantity'] ?? null;
                    $unit = mysqli_real_escape_string($con, $variant['unit'] ?? '');
                    $mrp = $variant['mrp'] ?? null;
                    $sellingPrice = $variant['sellingPrice'] ?? null;
                    $purchasePrice = $variant['purchasePrice'] ?? null;
                    $stock = $variant['stock'] ?? null;

                    $addVariant = "INSERT INTO `varient`(`v_mrp`, `product_id`, `v_seliing_price`, `v_purchase_price`, `v_stock`, `v_quantity`, `v_unit`) 
                                   VALUES ('$mrp', '$lastId', '$sellingPrice', '$purchasePrice', '$stock', '$quantity', '$unit')";
                    $run1 = mysqli_query($con, $addVariant); 
                    if (!$run1) {
                        echo "Error inserting variant: " . mysqli_error($con);
                        exit;
                    }
                }
            }
        }

        // Insert multiple product images
        if (!empty($imageFiles)) {
            $imageData = json_decode($imageFiles, true);
            foreach ($imageData as $index => $imageFile) {
                $fileName = mysqli_real_escape_string($con, $imageFile['name']);
                $base64Data = $imageFile['data'];
                $imgExtension = $imageFile['imgExtentsion'];
                $uniqueFileName = "image_" . time() . "_$index.$imgExtension";
                $imgurl = 'api/uploads/' . $uniqueFileName;
                $image = base64_to_jpeg($base64Data, 'uploads/'.$uniqueFileName);

                $multiimgquery = "INSERT INTO `product_img`(`product_id`, `image_path`) VALUES ('$lastId','$imgurl')";
                $runmultiimgquery = mysqli_query($con, $multiimgquery);
            }
        }

        echo "success";
    } else {
        echo "error: " . mysqli_error($con);
    }
}

        
        else if($type=='addMoreImages'){

            // $type = $_POST['type'] ?? null;
            $lastId = $_POST['p_id'] ?? null;
            $imageFiles = isset($_POST['imageFiles']) ? json_encode($_POST['imageFiles'], true) : [];
            
                $uploadedImages = [];
                if (!empty($imageFiles)) {
                    $imageData = json_decode($_POST['imageFiles'], true);
                    foreach ($imageData as $index => $imageFile) {
                        $fileName = $imageFile['name'];
                        $base64Data = $imageFile['data'];
                        $imgExtension = $imageFile['imgExtentsion'];

                        // Generate a unique filename
                        $uniqueFileName = "image_" . time() . "_$index.$imgExtension";

                        // Save the image using the base64_to_image function
                        $imgurl = 'api/uploads/' . $uniqueFileName;
                        $image = base64_to_jpeg($base64Data, 'uploads/'.$uniqueFileName);
                       
                        $multiimgquery = "INSERT INTO `product_img`(`product_id`, `image_path`) VALUES ('$lastId','$imgurl')";
                        $runmultiimgquery = mysqli_query($con, $multiimgquery);
                        if ($runmultiimgquery) {
                            echo "success";
                        } else { 
                            echo "Failed to insert image: $imgurl";
                        }
                    }
                }else{
                    echo "no image files found";
                }












        }

        else if($type=='loadProduct'){
            $query="SELECT * FROM `product` ORDER BY `p_id` DESC";

            $run=mysqli_query($con,$query);
        
            if($run){
                $rows = [];
                while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows);
            }else{
                echo "error";
            }
        }
        
        else if ($type == 'loadBestSellingProduct2' || $type == 'loadDiscoverNewFinds') {
            $query = "SELECT * FROM `product` WHERE (`dtitle1`='true' OR `dtitle2`='true' OR `dtitle3`='true' OR `dtitle4`='true' OR `dtitle5`='true' OR `dtitle6`='true') AND `status`='true' ORDER BY `p_id` DESC";
            $run = mysqli_query($con, $query);
            if ($run && mysqli_num_rows($run) > 0) {
                $rows = [];
                while ($row = mysqli_fetch_assoc($run)) {
                    $rows[] = $row;
                }
                echo json_encode($rows);
            } else {
                echo "error";
            }
        }
        
        else if($type=='loadPosProduct'){
            $query="SELECT * FROM `product` ORDER BY `p_id` DESC";

            $run=mysqli_query($con,$query);
        
            if($run){
                $rows = [];
                while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows);
            }else{
                echo "error";
            }
        }

        else if($type=='seeAllInfo'){
            $p_id=$_POST['p_id'];
            $query="SELECT * FROM `product` WHERE `p_id` = '$p_id'";

            $run=mysqli_query($con,$query);
        
            if($run){
                $rows = [];
                while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows);
            }else{
                echo "error";
            }
        }

        else if($type=='seeImages'){
            $p_id=$_POST['p_id'];
            $query="SELECT * FROM `product_img` WHERE `product_id` =$p_id";

            $run=mysqli_query($con,$query);
        
            if($run){
                $rows = [];
                while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows);
            }else{
                echo "error";
            }
        }

         else if($type=='seeVarient'){
            $p_id=$_POST['p_id'];
            $query="SELECT * FROM `varient` WHERE product_id ='$p_id'";

            $run=mysqli_query($con,$query);
        
            if($run){
                $rows = [];
                while($row=mysqli_fetch_assoc($run)){
                    $rows[]=$row;
                }; 	
                echo json_encode($rows);
            }else{
                echo "error";
            }
        }

        else if($type=='updateProductTitle'){
            $typeStatus=$_POST['typeStatus'];
            $id=$_POST['id'];
            $statusText=$_POST['statusText'];
            $query ="UPDATE `product` SET $typeStatus='$statusText' WHERE p_id ='$id'";
            $run=mysqli_query($con,$query);
            if($run){
                echo "success";
            }else{
                echo "error";
            }
        }

        // else if($type=='deleteVarientImage'){
        //     $img_id=$_POST['img_id'];
        //     $query ="DELETE FROM `product_img` WHERE `img_id`='$img_id'";
        //     $run=mysqli_query($con,$query);
        //     if($run){
        //         echo "success";
        //     }else{
        //         echo "error";
        //     }
        // }
        
        else if($type=='deleteVarientImage'){
        $img_id = $_POST['img_id'];
    
        // Step 1: DB se image_path nikal lo
        $getImg = mysqli_query($con, "SELECT image_path FROM product_img WHERE img_id='$img_id'");
        if ($getImg && mysqli_num_rows($getImg) > 0) {
            $row = mysqli_fetch_assoc($getImg);
            $imgPath = $row['image_path']; // e.g. api/uploads/20250906123456.png
    
            // Step 2: "api/" ko remove karo sirf file deletion ke liye
            $filePath = __DIR__ . "/" . preg_replace('#^api/#', '', $imgPath); // uploads/20250906123456.png
    
            // Step 3: Agar file exist karti hai to delete karo
            if (file_exists($filePath)) {
                unlink($filePath);
            }
        }

            // Step 4: DB se row delete karo
            $query = "DELETE FROM product_img WHERE img_id='$img_id'";
            $run = mysqli_query($con, $query);
        
            if ($run) {
                echo "success";
            } else {
                echo "error";
            }
        }


        // else if($type=='deleteProduct'){
        //     $p_id=$_POST['p_id'];
        //     $query ="DELETE FROM `product` WHERE `p_id`='$p_id'";
        //     $run=mysqli_query($con,$query);
        //     if($run){
        //         echo "success";
        //     }else{
        //         echo "error";
        //     }
        // }

            else if($type=='deleteProduct'){
            $p_id = $_POST['p_id'];
        
            // Step 1: DB se image_path nikal lo
            $getImg = mysqli_query($con, "SELECT image_path FROM product WHERE p_id='$p_id'");
            if ($getImg && mysqli_num_rows($getImg) > 0) {
                $row = mysqli_fetch_assoc($getImg);
                $imgPath = $row['image_path']; // e.g. api/uploads/20250906150000.png
        
                // Step 2: "api/" ko remove karo sirf file deletion ke liye
                $filePath = __DIR__ . "/" . preg_replace('#^api/#', '', $imgPath);
        
                // Step 3: Agar file exist karti hai to delete karo
                if (file_exists($filePath)) {
                    unlink($filePath);
                }
            }
        
            // Step 4: product table se row delete karo
            $query = "DELETE FROM product WHERE p_id='$p_id'";
            $run = mysqli_query($con, $query);
        
            if ($run) {
                echo "success";
            } else {
                echo "error";
            }
        }



        // addBanner

        else if($type=='addBanner'){

            // Header text colour over the banner: 'light' (white) or 'dark'
            $textTheme = (($_POST['textTheme'] ?? '') === 'dark') ? 'dark' : 'light';
            $chkTheme = mysqli_query($con, "SHOW COLUMNS FROM `banner` LIKE 'text_theme'");
            if($chkTheme && mysqli_num_rows($chkTheme) == 0){
                mysqli_query($con, "ALTER TABLE `banner` ADD `text_theme` VARCHAR(10) NOT NULL DEFAULT 'light'");
            }

            $bannerType=$_POST['bannerType'] ?? null;
            $category=$_POST['category'] ?? null;
            $subCategory=$_POST['subCategory'] ?? null;
            $base64Image=$_POST['base64Image'];
            $imageExtension=$_POST['fileExtension'];
            $device=$_POST['device'];
            $date=date("Y-m-d H:i:s");
           
            $img_nm = date('Ymdhis').".$imageExtension";

            $imgurl = 'api/uploads/'.$img_nm;
            $image = base64_to_jpeg( $base64Image , 'uploads/'.$img_nm);
        
            $query ="INSERT INTO `banner`(`type`, `img_path`, `device`, `under_category`, `uder_subcategory`, `status`, `date`, `text_theme`) VALUES ('$bannerType','$imgurl','$device','$category','$subCategory','true','$date','$textTheme')";
            $run=mysqli_query($con,$query);
            if($run){
                echo "success";
            }else{
                echo "error";
            }
        }

        else if($type =='loadBanner'){

            $query="SELECT DISTINCT b.*, c.name AS category_name, s.name AS subcategory_name FROM banner b LEFT JOIN category c ON b.under_category = c.id LEFT JOIN subcategory s ON b.uder_subcategory = s.id WHERE  b.under_category IS NOT NULL  OR b.uder_subcategory IS NOT NULL ORDER BY b.b_id DESC";
        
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

            else if($type=='updateBanner'){
                $rawCol = trim((string)($_POST['typeStatus'] ?? 'status'));
                $allowedCols = ['status', 'type', 'text_theme'];
                $col = in_array($rawCol, $allowedCols, true) ? $rawCol : 'status';
                $id = mysqli_real_escape_string($con, trim((string)($_POST['id'] ?? '')));
                $statusText = mysqli_real_escape_string($con, trim((string)($_POST['statusText'] ?? '')));
                if($col === 'text_theme'){
                    $statusText = ($statusText === 'dark') ? 'dark' : 'light';
                    $chkTheme = mysqli_query($con, "SHOW COLUMNS FROM `banner` LIKE 'text_theme'");
                    if($chkTheme && mysqli_num_rows($chkTheme) == 0){
                        mysqli_query($con, "ALTER TABLE `banner` ADD `text_theme` VARCHAR(10) NOT NULL DEFAULT 'light'");
                    }
                }
                $query = "UPDATE `banner` SET `$col`='$statusText' WHERE b_id ='$id'";
                $run = mysqli_query($con, $query);
                if($run){
                    echo "success";
                }else{
                    echo "error";
                }
            }

            else if($type=='deleteBanber'){
                $b_id = mysqli_real_escape_string($con, trim((string)($_POST['b_id'] ?? '')));
                $query = "DELETE FROM `banner` WHERE `b_id`='$b_id'";
                $run = mysqli_query($con, $query);
                if($run){
                    echo "success";
                }else{
                    echo "error";
                }
            }
            
            else if($type=='loadAllUser'){
                // $b_id=$_POST['b_id'];
                
                $query ="SELECT * FROM `user` ORDER BY `user_id` DESC";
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
            
            else if($type=='loadAllPosUser'){
                // $b_id=$_POST['b_id'];
                
                $query ="SELECT * FROM `pos_user` ORDER BY `id` DESC";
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
            
            else if($type=='loadOrder'){
                $rows = [];
                $query ="SELECT o.*, 
                                adm.date AS delivery_date, 
                                adm.time AS delivery_time,
                                COALESCE(u.full_name, pu.username, CASE WHEN o.order_source = 'POS' THEN 'Walk-in Customer' ELSE 'Customer' END) AS customer_name,
                                COALESCE(u.mobile, pu.mobile_number, CASE WHEN o.order_source = 'POS' THEN 'Walk-in' ELSE o.user_id END) AS customer_mobile,
                                (SELECT COUNT(*) FROM `cart` WHERE `idfr` = o.idfr AND (`p_id` LIKE 'basket%' OR `product_type` = 'basket' OR `name` LIKE '%basket%' OR `name` LIKE '%hamper%')) AS basket_count
                         FROM `order` AS o 
                         LEFT JOIN `user` AS u ON (o.user_id = u.user_id OR o.user_id = u.mobile)
                         LEFT JOIN `pos_user` AS pu ON (o.user_id = pu.mobile_number OR o.user_id = pu.id)
                         LEFT JOIN (SELECT order_id, MAX(date) AS date, MAX(time) AS time FROM `assigned_delivery_man` GROUP BY order_id) AS adm ON o.id = adm.order_id 
                         ORDER BY o.id DESC"; 
                $run=mysqli_query($con,$query);
                if($run && mysqli_num_rows($run)>0){
                    while($row=mysqli_fetch_assoc($run)){
                        $rows[]=$row;
                    }; 	
                    echo json_encode($rows);
                }else{
                    echo "error";
                }
            }
            
            // else if($type=='loadAllUser'){
            //     // $b_id=$_POST['b_id'];
                
            //     $query ="SELECT * FROM `user` ORDER BY `id` DESC"; 
            //     $run=mysqli_query($con,$query);
            //     if(mysqli_num_rows($run)>0){
            //         while($row=mysqli_fetch_assoc($run)){
            //             $rows[]=$row;
            //         }; 	
            //         echo json_encode($rows);
            //     }else{
            //         echo "error";
            //     }
            // }
            
            else if($type=='viewOrderDetails'){
                $idfr = mysqli_real_escape_string($con, $_POST['idfr'] ?? ''); 
                $rows = [];
                $query = "SELECT c.*, 
                                 b.items AS basket_default_items, 
                                 b.name AS basket_def_name, 
                                 b.description AS basket_description, 
                                 b.weight AS basket_weight 
                          FROM `cart` AS c
                          LEFT JOIN `baskets` AS b ON (c.p_id = CONCAT('basket_', b.id) COLLATE utf8mb4_unicode_ci OR c.p_id = CAST(b.id AS CHAR) COLLATE utf8mb4_unicode_ci)
                          WHERE c.status = 'false' AND c.idfr = '$idfr'";
                $run = mysqli_query($con, $query);
                if($run && mysqli_num_rows($run) > 0){
                    while($row = mysqli_fetch_assoc($run)){
                        $rows[] = $row;
                    } 	
                    echo json_encode($rows);
                } else {
                    echo "error";
                }
            }
            
            else if($type=='viewOrderUserDetails'){
                $user_id = mysqli_real_escape_string($con, strip_tags($_POST['user_id'] ?? '')); 
                $address_id = mysqli_real_escape_string($con, strip_tags($_POST['address_id'] ?? '')); 
                
                // 1. Fetch user by user_id or mobile
                $userQuery = "SELECT * FROM `user` WHERE `user_id` = '$user_id' OR `mobile` = '$user_id' LIMIT 1"; 
                $userRun = mysqli_query($con, $userQuery);
                $userData = ($userRun && mysqli_num_rows($userRun) > 0) ? mysqli_fetch_assoc($userRun) : [];
                
                // 2. Fetch location
                $locData = null;
                // If address_id is a valid numeric ID, lookup by location.id
                if (!empty($address_id) && is_numeric($address_id)) {
                    $locQuery = "SELECT * FROM `location` WHERE `id` = '$address_id' LIMIT 1";
                    $locRun = mysqli_query($con, $locQuery);
                    if ($locRun && mysqli_num_rows($locRun) > 0) {
                        $locData = mysqli_fetch_assoc($locRun);
                    }
                }
                
                // If location not found by ID, lookup by user reference (mobile or id)
                if (!$locData) {
                    $uMobile = $userData['mobile'] ?? $user_id;
                    $uId = $userData['id'] ?? ($userData['user_id'] ?? $user_id);
                    $locQuery = "SELECT * FROM `location` WHERE `user_id` = '$uId' OR `user_id` = '$uMobile' ORDER BY `id` DESC LIMIT 1";
                    $locRun = mysqli_query($con, $locQuery);
                    if ($locRun && mysqli_num_rows($locRun) > 0) {
                        $locData = mysqli_fetch_assoc($locRun);
                    }
                }
                
                // 3. Combine user and location info
                $result = array_merge($userData ?: [], $locData ?: []);
                
                // If address_id is a textual address string, ensure it is preserved
                if (!empty($address_id) && !is_numeric($address_id)) {
                    if (empty($result['street']) && empty($result['full_address'])) {
                        $result['full_address'] = $address_id;
                        $result['street'] = $address_id;
                    }
                }
                
                // Ensure name, mobile, and email have fallbacks
                if (empty($result['full_name'])) {
                    $result['full_name'] = $result['o_username'] ?? 'Customer';
                }
                if (empty($result['mobile'])) {
                    $result['mobile'] = $result['o_mobile'] ?? $user_id;
                }
                if (empty($result['email'])) {
                    $result['email'] = 'N/A';
                }
                
                echo json_encode([$result]);
            }
            
            //  edit category
//           else if($type == 'editCategoryWithImage'){
//     $cat_id = $_POST['cat_id']; 
//     $categoryName = mysqli_real_escape_string($con, $_POST['categoryName']); 
//     $categoryImage = $_POST['categoryImage']; 
//     $imageExtension = $_POST['imageExtension']; 

//     $date = date("Y-m-d H:i:s");

//     $img_nm = date('Ymdhis') . ".$imageExtension";
//     $imgurlbase64 = $categoryImage;
//     $imgurl = 'api/uploads/' . $img_nm;
//     $image = base64_to_jpeg($imgurlbase64, 'uploads/' . $img_nm);

//     $query = "UPDATE `category` SET `name`='$categoryName', `image_path`='$imgurl' WHERE `id` = '$cat_id'";
//     $run = mysqli_query($con, $query);

//     if($run){
//         echo "success";
//     } else {
//         echo "error: " . mysqli_error($con); // error debugging
//     }
// }
            
            else if($type == 'editCategoryWithImage'){
            $cat_id = $_POST['cat_id']; 
            $categoryName = mysqli_real_escape_string($con, $_POST['categoryName']); 
            $categoryImage = $_POST['categoryImage']; 
            $imageExtension = $_POST['imageExtension']; 
        
            $date = date("Y-m-d H:i:s");
        
            // 🔹 Step 1: Purani image ka path nikal lo
            $getOldImg = mysqli_query($con, "SELECT image_path FROM category WHERE id='$cat_id'");
            if ($getOldImg && mysqli_num_rows($getOldImg) > 0) {
                $row = mysqli_fetch_assoc($getOldImg);
                $oldImgPath = $row['image_path']; // e.g. api/uploads/20250906150000.png
        
                // "api/" ko remove karo aur full path banao
                $oldFilePath = __DIR__ . "/" . preg_replace('#^api/#', '', $oldImgPath);
        
                // Agar purani file exist hai to delete karo
                if (file_exists($oldFilePath)) {
                    unlink($oldFilePath);
                }
            }
        
            // 🔹 Step 2: Nayi image save karo
            $img_nm = date('Ymdhis') . ".$imageExtension";
            $imgurlbase64 = $categoryImage;
            $imgurl = 'api/uploads/' . $img_nm;
            $image = base64_to_jpeg($imgurlbase64, 'uploads/' . $img_nm);
        
            // 🔹 Step 3: DB update karo
            $query = "UPDATE `category` 
                      SET `name`='$categoryName', `image_path`='$imgurl' 
                      WHERE `id` = '$cat_id'";
            $run = mysqli_query($con, $query);
        
            if($run){
                echo "success";
            } else {
                echo "error: " . mysqli_error($con); // debugging ke liye
            }
        }


            
          else if($type == 'editCategoryName'){
    $cat_id = $_POST['cat_id']; 
    $categoryName = mysqli_real_escape_string($con, $_POST['categoryName']); // Safe against quotes

    $query = "UPDATE `category` SET `name`='$categoryName' WHERE `id` = '$cat_id'";
    $run = mysqli_query($con, $query);

    if($run){
        echo "success";
    } else {
        echo "error: " . mysqli_error($con); // Helpful for debugging
    }
}


                //  edit subcategory
            else if($type == 'editSubCategoryWithImage'){
    $cat_id = $_POST['cat_id']; 
    $categoryName = mysqli_real_escape_string($con, $_POST['categoryName']); 
    $categoryImage = $_POST['categoryImage']; 
    $imageExtension = $_POST['imageExtension']; 
    $under_category = mysqli_real_escape_string($con, $_POST['under_category']); 

    $date = date("Y-m-d H:i:s");

    $img_nm = date('Ymdhis') . ".$imageExtension";
    $imgurlbase64 = $categoryImage;
    $imgurl = 'api/uploads/' . $img_nm;
    $image = base64_to_jpeg($imgurlbase64, 'uploads/' . $img_nm);

    $query = "UPDATE `subcategory` SET `under_category`='$under_category', `name`='$categoryName', `image_path`='$imgurl' WHERE `id`='$cat_id'";
    $run = mysqli_query($con, $query);

    if($run){
        echo "success";
    } else {
        echo "error: " . mysqli_error($con); // helpful for debugging
    }
}

            
          else if($type == 'editSubCategoryName'){
    $cat_id = $_POST['cat_id']; 
    $categoryName = mysqli_real_escape_string($con, $_POST['categoryName']); 
    $under_category = mysqli_real_escape_string($con, $_POST['under_category']); 

    $query = "UPDATE `subcategory` SET `under_category`='$under_category', `name`='$categoryName' WHERE `id`='$cat_id'";
    $run = mysqli_query($con, $query);

    if($run){
        echo "success";
    } else {
        echo "error: " . mysqli_error($con); // Optional debugging
    }
}

            
            
                //  edit brand
            else if($type == 'editBrandWithLogo') {
    $brand_id = $_POST['brand_id'];  
    $brandName = $_POST['brandName']; 
    $brandDesc = $_POST['brandDesc']; 

    $brandLogo = $_POST['brandLogo'] ?? null; 
    $imageExtension = $_POST['imageExtension'] ?? null;

    $productPhoto = $_POST['productPhoto'] ?? null;
    $imageExtension2 = $_POST['imageExtension2'] ?? null;

    $updateFields = "`name`='$brandName', `description`='$brandDesc'";

    // Handle logo
    if ($brandLogo && $imageExtension) {
        $img_nm1 = date('YmdHis') . rand(1000, 9999) . ".$imageExtension";
        $imgurl1 = 'api/uploads/' . $img_nm1;
        base64_to_jpeg($brandLogo, 'uploads/' . $img_nm1);
        $updateFields .= ", `logo_path`='$imgurl1'";
    }

    // Handle product photo
    if ($productPhoto && $imageExtension2) {
        $img_nm2 = date('YmdHis') . rand(1000, 9999) . ".$imageExtension2";
        $imgurl2 = 'api/uploads/' . $img_nm2;
        base64_to_jpeg($productPhoto, 'uploads/' . $img_nm2);
        $updateFields .= ", `product_path`='$imgurl2'";
    }

    // Final SQL query
    $query = "UPDATE `brands` SET $updateFields WHERE `id` = '$brand_id'";
    $run = mysqli_query($con, $query);

    if ($run) {
        echo "success";
    } else {
        echo "error: " . mysqli_error($con);
    }
}

            
         else if($type == 'editBrand') {
    $brand_id = mysqli_real_escape_string($con, $_POST['brand_id']);  
    $brandName = mysqli_real_escape_string($con, $_POST['brandName']); 
    $brandDesc = mysqli_real_escape_string($con, $_POST['brandDesc']); 

    $query = "UPDATE `brands` SET `name`='$brandName', `description`='$brandDesc' WHERE `id`='$brand_id'";
    $run = mysqli_query($con, $query);

    if ($run) {
        echo "success";
    } else {
        echo "error: " . mysqli_error($con);
    }
}

            
            
//     else if($type == 'updateProduct') {
//     $p_id = mysqli_real_escape_string($con, $_POST['p_id']);
//     $category = mysqli_real_escape_string($con, $_POST['category']);
//     $subCategory = mysqli_real_escape_string($con, $_POST['subCategory']);
//     $brandName = mysqli_real_escape_string($con, $_POST['brandName']);
//     $productName = mysqli_real_escape_string($con, $_POST['productName']);
//     $mrp = mysqli_real_escape_string($con, $_POST['mrp']);
//     $sellingPrice = mysqli_real_escape_string($con, $_POST['sellingPrice']);
//     $purchasePrice = mysqli_real_escape_string($con, $_POST['purchasePrice']);
//     $stock = mysqli_real_escape_string($con, $_POST['stock']);
//     $quantity = mysqli_real_escape_string($con, $_POST['quantity']);
//     $unit = mysqli_real_escape_string($con, $_POST['unit']);
//     $review = mysqli_real_escape_string($con, $_POST['review']);
//     $reviewNop = mysqli_real_escape_string($con, $_POST['reviewNop']);
//     $skuNumber = mysqli_real_escape_string($con, $_POST['skuNumber']);

//     $base64Image = $_POST['base64Image'] ?? null;
//     $fileExtension = $_POST['fileExtension'] ?? null;
    
//     if ($base64Image) {
//         $img_nm = date('Ymdhis') . ".$fileExtension";
//         $imgurl = 'api/uploads/' . $img_nm;
//         base64_to_jpeg($base64Image, 'uploads/' . $img_nm);

//         $query = "UPDATE `product` SET 
//                     `name`='$productName',
//                     `image_path`='$imgurl',
//                     `under_category`='$category',
//                     `under_subcategory`='$subCategory',
//                     `brand_name`='$brandName',
//                     `mrp`='$mrp',
//                     `selling_price`='$sellingPrice',
//                     `purchase_price`='$purchasePrice',
//                     `stock`='$stock',
//                     `quantity`='$quantity',
//                     `unit`='$unit',
//                     `review_val`='$review',
//                     `review_nop`='$reviewNop',
//                     `sku_number`='$skuNumber'
//                 WHERE `p_id`='$p_id'";

//         $query2 = "SELECT img_id FROM `product_img` WHERE product_id = '$p_id' ORDER BY img_id ASC LIMIT 1";
//         $run2 = mysqli_query($con, $query2);

//         if (mysqli_num_rows($run2) > 0) {
//             $row = mysqli_fetch_assoc($run2);
//             $img_id = $row['img_id'];
//             $query3 = "UPDATE `product_img` SET `image_path`='$imgurl' WHERE `img_id`='$img_id'";
//             mysqli_query($con, $query3);
//         }
//     } else {
//         $query = "UPDATE `product` SET 
//                     `name`='$productName',
//                     `under_category`='$category',
//                     `under_subcategory`='$subCategory',
//                     `brand_name`='$brandName',
//                     `mrp`='$mrp',
//                     `selling_price`='$sellingPrice',
//                     `purchase_price`='$purchasePrice',
//                     `stock`='$stock',
//                     `quantity`='$quantity',
//                     `unit`='$unit',
//                     `review_val`='$review',
//                     `review_nop`='$reviewNop',
//                     `sku_number`='$skuNumber'
//                 WHERE `p_id`='$p_id'";
//     }

//     $run = mysqli_query($con, $query);
//     echo $run ? "success" : "error";
// }
            
            else if($type == 'updateProduct') {
    $p_id = mysqli_real_escape_string($con, $_POST['p_id']);
    $category = mysqli_real_escape_string($con, $_POST['category']);
    $subCategory = mysqli_real_escape_string($con, $_POST['subCategory']);
    $brandName = mysqli_real_escape_string($con, $_POST['brandName']);
    $productName = mysqli_real_escape_string($con, $_POST['productName']);
    $mrp = mysqli_real_escape_string($con, $_POST['mrp']);
    $sellingPrice = mysqli_real_escape_string($con, $_POST['sellingPrice']);
    $purchasePrice = mysqli_real_escape_string($con, $_POST['purchasePrice']);
    $stock = mysqli_real_escape_string($con, $_POST['stock']);
    $quantity = mysqli_real_escape_string($con, $_POST['quantity']);
    $unit = mysqli_real_escape_string($con, $_POST['unit']);
    $review = mysqli_real_escape_string($con, $_POST['review']);
    $reviewNop = mysqli_real_escape_string($con, $_POST['reviewNop']);
    $skuNumber = mysqli_real_escape_string($con, $_POST['skuNumber']);

    $base64Image = $_POST['base64Image'] ?? null;
    $fileExtension = $_POST['fileExtension'] ?? null;
    
    if ($base64Image) {
        // 🔹 Step 1: Purani image ka path nikal lo
        $getOldImg = mysqli_query($con, "SELECT image_path FROM product WHERE p_id='$p_id'");
        if ($getOldImg && mysqli_num_rows($getOldImg) > 0) {
            $row = mysqli_fetch_assoc($getOldImg);
            $oldImgPath = $row['image_path']; // e.g. api/uploads/20250906150000.png

            // "api/" ko remove karo aur file delete karo
            $oldFilePath = __DIR__ . "/" . preg_replace('#^api/#', '', $oldImgPath);
            if (file_exists($oldFilePath)) {
                unlink($oldFilePath);
            }
        }

        // 🔹 Step 2: Nayi image save karo
        $img_nm = date('Ymdhis') . ".$fileExtension";
        $imgurl = 'api/uploads/' . $img_nm;
        base64_to_jpeg($base64Image, 'uploads/' . $img_nm);

        // 🔹 Step 3: Product update with new image
        $query = "UPDATE `product` SET 
                    `name`='$productName',
                    `image_path`='$imgurl',
                    `under_category`='$category',
                    `under_subcategory`='$subCategory',
                    `brand_name`='$brandName',
                    `mrp`='$mrp',
                    `selling_price`='$sellingPrice',
                    `purchase_price`='$purchasePrice',
                    `stock`='$stock',
                    `quantity`='$quantity',
                    `unit`='$unit',
                    `review_val`='$review',
                    `review_nop`='$reviewNop',
                    `sku_number`='$skuNumber'
                WHERE `p_id`='$p_id'";

        // 🔹 Step 4: Agar product_img me entry hai toh usko bhi update karo
        $query2 = "SELECT img_id FROM `product_img` WHERE product_id = '$p_id' ORDER BY img_id ASC LIMIT 1";
        $run2 = mysqli_query($con, $query2);

        if ($run2 && mysqli_num_rows($run2) > 0) {
            $row2 = mysqli_fetch_assoc($run2);
            $img_id = $row2['img_id'];
            $query3 = "UPDATE `product_img` SET `image_path`='$imgurl' WHERE `img_id`='$img_id'";
            mysqli_query($con, $query3);
        }

    } else {
        // 🔹 Agar image nahi aayi toh sirf details update karo
        $query = "UPDATE `product` SET 
                    `name`='$productName',
                    `under_category`='$category',
                    `under_subcategory`='$subCategory',
                    `brand_name`='$brandName',
                    `mrp`='$mrp',
                    `selling_price`='$sellingPrice',
                    `purchase_price`='$purchasePrice',
                    `stock`='$stock',
                    `quantity`='$quantity',
                    `unit`='$unit',
                    `review_val`='$review',
                    `review_nop`='$reviewNop',
                    `sku_number`='$skuNumber'
                WHERE `p_id`='$p_id'";
    }

    // 🔹 Final query run
    $run = mysqli_query($con, $query);
    echo $run ? "success" : "error";
}

            
            else if($type == 'updateVarient'){   
                
                $vid=$_POST['vid'];  
                $vquantity=$_POST['vquantity']; 
                $vunit=$_POST['vunit']; 
                $vmrp=$_POST['vmrp']; 
                $vsellingPrice=$_POST['vsellingPrice']; 
                $vpurchasePrice=$_POST['vpurchasePrice']; 
                $vstock=$_POST['vstock']; 
                
               
               $query ="UPDATE `varient` SET `v_mrp`='$vmrp',`v_seliing_price`='$vsellingPrice',`v_purchase_price`='$vpurchasePrice',`v_stock`='$vstock',`v_quantity`='$vquantity',`v_unit`='$vunit' WHERE `vid` = '$vid'"; 
                $run=mysqli_query($con,$query); 
                   
                if($run){
                    echo "success"; 
                }else{
                    echo "error";
                }
            }
            
            else if($type == 'deleteVarient'){   
                
                $vid=$_POST['vid'];  
               
               $query ="DELETE FROM `varient` WHERE vid ='$vid'";  
                $run=mysqli_query($con,$query);
                if($run){
                    echo "success"; 
                }else{
                    echo "error";
                }
            } 
           
            
            else if($type == 'addMoreVarient'){   
                
                $lastId=$_POST['p_id'];  
               
             $variantData = isset($_POST['addvarientData']) ? json_encode($_POST['addvarientData'], true) : [];
                
                 if (isset($_POST['addvarientData'])) {
                    $variantData = json_decode($_POST['addvarientData'], true); // Decode JSON as associative array
                
                    if (is_array($variantData)) {
                        foreach ($variantData as $variant) {
                            // Extract values
                            $quantity = $variant['quantity'] ?? null;
                            $unit = $variant['unit'] ?? null;
                            $mrp = $variant['mrp'] ?? null;
                            $sellingPrice = $variant['sellingPrice'] ?? null;
                            $purchasePrice = $variant['purchasePrice'] ?? null;
                            $stock = $variant['stock'] ?? null;
                
                            // Debug to ensure variables are scalar
                            if (is_array($quantity) || is_array($unit) || is_array($mrp) || 
                                is_array($sellingPrice) || is_array($purchasePrice) || is_array($stock)) {
                                echo "One of the variables is an array. Please check your input.";
                                exit;
                            }
                
                            // SQL query
                            $addVariant = "INSERT INTO `varient`(`v_mrp`, `product_id`, `v_seliing_price`, `v_purchase_price`, `v_stock`, `v_quantity`, `v_unit`) 
                                           VALUES ('$mrp', '$lastId', '$sellingPrice', '$purchasePrice', '$stock', '$quantity', '$unit')";
                
                            // Execute query
                            $run1 = mysqli_query($con, $addVariant);  
                
                            if (!$run1) {
                                echo "Error inserting variant: " . mysqli_error($con);
                                exit;
                            }
                        }
                        echo "success"; 
                    } else {
                        echo "Invalid variant data format.";
                    }
                } else {
                    echo "variantData not found.";
                }
                
                
                
            } 
            
          else if($type == 'loadAllData'){   
              
            //   echo 'hello' ; die(); 
            $data = [];
        
            // Fetch from product table
            $query = "SELECT * FROM `product`";  
            $run = mysqli_query($con, $query);
            if($run){
                while($row = mysqli_fetch_assoc($run)){
                    $data['products'][] = $row;
                }
            }
        
            // Fetch from order table
            $query = "SELECT * FROM `order`";  
            $run = mysqli_query($con, $query); 
            if($run){
                while($row = mysqli_fetch_assoc($run)){
                    $data['orders'][] = $row;
                }
            }
        
            // Fetch from user table
            $query = "SELECT * FROM `user`";  
            $run = mysqli_query($con, $query);
            if($run){
                while($row = mysqli_fetch_assoc($run)){
                    $data['users'][] = $row;
                }
            }
        
            echo json_encode($data);
        }
        
        
         else if($type =='addDeliveryMan'){
            
            $full_name = mysqli_real_escape_string($con, $_POST['full_name'] ?? '');
            $last_name = mysqli_real_escape_string($con, $_POST['last_name'] ?? '');
            $identity_type = mysqli_real_escape_string($con, $_POST['identity_type'] ?? '');
            $identity_number = mysqli_real_escape_string($con, $_POST['identity_number'] ?? '');
            $email = mysqli_real_escape_string($con, $_POST['email'] ?? '');
            $mobile = mysqli_real_escape_string($con, $_POST['mobile'] ?? '');
            $password = mysqli_real_escape_string($con, $_POST['password'] ?? '');
            $cpassword = mysqli_real_escape_string($con, $_POST['cpassword'] ?? '');
            $device_id = mysqli_real_escape_string($con, $_POST['device_id'] ?? '');
            $deliveryman_image = $_POST['deliveryman_image'] ?? '';
            $imageExtension = $_POST['imageExtension'] ?? 'jpg';
            
            $imageFiles = isset($_POST['imageFiles']) ? json_encode($_POST['imageFiles'], true) : [];
            
            $date=date("Y-m-d H:i:s");
            
            $imgurl = '';
            if (!empty($deliveryman_image)) {
                $img_nm = date('YmdHis')."_".rand(100,999).".$imageExtension";
                $imgurl = 'api/uploads/'.$img_nm;
                base64_to_jpeg($deliveryman_image, 'uploads/'.$img_nm);
            }
            
            $uploadedImages = [];
             
            if (!empty($_POST['imageFiles'])) {
                $imageData = json_decode($_POST['imageFiles'], true);
                if (is_array($imageData)) {
                    foreach ($imageData as $index => $imageFile) {
                        if (!empty($imageFile['data'])) {
                            $fileName = $imageFile['name'] ?? "image_$index.jpg";
                            $base64Data = $imageFile['data'];
                            $imgExtension = $imageFile['imgExtentsion'] ?? 'jpg';

                            // Generate a unique filename
                            $uniqueFileName = "image_" . time() . "_$index.$imgExtension";

                            // Save the image using the base64_to_image function
                            $imgurl1 = 'api/uploads/' . $uniqueFileName;
                            base64_to_jpeg($base64Data, 'uploads/'.$uniqueFileName);
                            $uploadedImages[] = $imgurl1;
                        }
                    }
                }
            }
            
            $imagesData = json_encode($uploadedImages);    
            
            // Auto-heal device_id column definition safely without throwing in strict MySQL modes
            try {
                mysqli_query($con, "ALTER TABLE `delivery_man` MODIFY COLUMN `device_id` VARCHAR(1000) NULL DEFAULT ''");
            } catch (Throwable $e) {
                try {
                    mysqli_query($con, "ALTER TABLE `delivery_man` MODIFY COLUMN `device_id` TEXT NULL");
                } catch (Throwable $e2) {}
            }
            
            $sql ="INSERT INTO `delivery_man`(`first_name`, `last_name`, `image_path`, `identity_type`, `identity_image`, `identity_number`, `email`, `mobile_number`, `password`, `confirm_password`,`status`, `device_id`, `dor`) VALUES ('$full_name','$last_name','$imgurl','$identity_type','$imagesData','$identity_number','$email','$mobile','$password','$cpassword','true','$device_id','$date')";
            $run = mysqli_query($con, $sql);
             
            if($run){
                echo 'success';
            }else{
                echo 'error: ' . mysqli_error($con);
            } 
        }
            
            else if($type == 'loadDeliveryMan'){
                // Auto-heal device_id column definition safely
                try {
                    mysqli_query($con, "ALTER TABLE `delivery_man` MODIFY COLUMN `device_id` VARCHAR(1000) NULL DEFAULT ''");
                } catch (Throwable $e) {
                    try {
                        mysqli_query($con, "ALTER TABLE `delivery_man` MODIFY COLUMN `device_id` TEXT NULL");
                    } catch (Throwable $e2) {}
                }
                
                $query = "SELECT * FROM `delivery_man`";  
                $run = mysqli_query($con, $query);
                if($run){
                while($row = mysqli_fetch_assoc($run)){
                    $data[] = $row;
                } 
                  } 
        
                 echo json_encode($data);
                
                 }
                 
            else if($type=='updateDeliveryMan'){
                $typeStatus=$_POST['typeStatus'];
                $id=$_POST['id'];
                $statusText=$_POST['statusText'];
                $query ="UPDATE `delivery_man` SET $typeStatus='$statusText' WHERE id ='$id'";
                $run=mysqli_query($con,$query);
                if($run){
                    echo "success";
                }else{
                    echo "error";
                }
             }
             
             
               else if ($type == 'updateDeliveryManDetails') {
        $deliveryman_id = $_POST['deliveryman_id'];
        $full_name = $_POST['full_name'];
        $last_name = $_POST['last_name'];
        $identity_type = $_POST['identity_type'];
        $identity_number = $_POST['identity_number'];
        $email = $_POST['email'];
        $mobile = $_POST['mobile'];
        $password = $_POST['password'];
        $cpassword = $_POST['cpassword'];
    
        // profile image
        $deliveryman_image = $_POST['deliveryman_image'] ?? '';
        $imageExtension = $_POST['imageExtension'] ?? '';
    
        $profileImageQuery = "";
        $identityImageQuery = "";
    
        // ✅ Step 1: agar deliveryman_image bheja gaya hai to update kare
        if (!empty($deliveryman_image) && !empty($imageExtension)) {
            $img_nm = date('YmdHis') . ".$imageExtension";
            $imgurl = 'api/uploads/' . $img_nm;
            base64_to_jpeg($deliveryman_image, 'uploads/' . $img_nm);
    
            // query part add kare
            $profileImageQuery = ", `image_path`='$imgurl'";
        }
    
        // ✅ Step 2: agar identity images (multiple) aaye hain to upload kare
        $uploadedImages = [];
    
        if (!empty($_POST['imageFiles'])) {
            $imageData = json_decode($_POST['imageFiles'], true);
            if (is_array($imageData)) {
                foreach ($imageData as $index => $imageFile) {
                    $fileName = $imageFile['name'];
                    $base64Data = $imageFile['data'];
                    $imgExtension = $imageFile['imgExtentsion'];
    
                    // unique filename
                    $uniqueFileName = "identity_" . time() . "_$index.$imgExtension";
                    $imgurl1 = 'api/uploads/' . $uniqueFileName;
    
                    // convert base64 to jpeg
                    base64_to_jpeg($base64Data, 'uploads/' . $uniqueFileName);
    
                    $uploadedImages[] = $imgurl1;
                }
            }
        }
    
        // ✅ Step 3: agar identity image aayi hai to update kare
        if (!empty($uploadedImages)) {
            $imagesData = json_encode($uploadedImages);
            $identityImageQuery = ", `identity_image`='$imagesData'";
        }
    
        // ✅ Step 4: final query
        $query = "UPDATE `delivery_man` 
                  SET 
                    `first_name`='$full_name',
                    `last_name`='$last_name',
                    `identity_type`='$identity_type',
                    `identity_number`='$identity_number', 
                    `email`='$email', 
                    `mobile_number`='$mobile',
                    `password`='$password',
                    `confirm_password`='$cpassword'
                    $profileImageQuery
                    $identityImageQuery
                  WHERE `id`='$deliveryman_id'";
    
        $run = mysqli_query($con, $query);
    
        if ($run) {
            echo "success";
        } else {
            echo "error";
        }
    }
             
            else if($type=='deleteDeliveryMan'){
                    $id=$_POST['id']; 
                    $query ="DELETE FROM `delivery_man` WHERE `id`='$id'";
                    $run=mysqli_query($con,$query); 
                    if($run){
                        echo "success";
                    }else{
                        echo "error";
                    }
             }

            // ============================================================
            // EMPLOYEE & STAFF MANAGEMENT API
            // ============================================================
            else if ($type == 'loadEmployees') {
                ensureEmployeeTable($con);

                $data = [];
                $query = "SELECT * FROM `employee` ORDER BY `id` DESC";
                $run = mysqli_query($con, $query);
                if ($run) {
                    while ($row = mysqli_fetch_assoc($run)) {
                        $data[] = $row;
                    }
                }
                echo json_encode($data);
            }

            else if ($type == 'addEmployee') {
                ensureEmployeeTable($con);

                $f_name = mysqli_real_escape_string($con, $_POST['f_name'] ?? '');
                $l_name = mysqli_real_escape_string($con, $_POST['l_name'] ?? '');
                $phone = mysqli_real_escape_string($con, $_POST['phone'] ?? '');
                $email = mysqli_real_escape_string($con, $_POST['email'] ?? '');
                $role = mysqli_real_escape_string($con, $_POST['role'] ?? 'Cashier');
                $identity_type = mysqli_real_escape_string($con, $_POST['identity_type'] ?? 'Aadhaar Card');
                $identity_number = mysqli_real_escape_string($con, $_POST['identity_number'] ?? '');
                $salary = mysqli_real_escape_string($con, $_POST['salary'] ?? '');
                $joining_date = mysqli_real_escape_string($con, $_POST['joining_date'] ?? date('Y-m-d'));
                $password = mysqli_real_escape_string($con, $_POST['password'] ?? '');
                $status = mysqli_real_escape_string($con, $_POST['status'] ?? 'true');
                $date = date("Y-m-d H:i:s");

                $employee_image = $_POST['employee_image'] ?? '';
                $imageExtension = $_POST['imageExtension'] ?? 'jpg';
                $imgurl = '';
                if (!empty($employee_image)) {
                    $img_nm = "emp_" . date('YmdHis') . "_" . rand(100, 999) . ".$imageExtension";
                    $imgurl = 'api/uploads/' . $img_nm;
                    base64_to_jpeg($employee_image, 'uploads/' . $img_nm);
                }

                $uploadedImages = [];
                if (!empty($_POST['imageFiles'])) {
                    $imageData = json_decode($_POST['imageFiles'], true);
                    if (is_array($imageData)) {
                        foreach ($imageData as $index => $imageFile) {
                            if (!empty($imageFile['data'])) {
                                $imgExtension = $imageFile['imgExtentsion'] ?? 'jpg';
                                $uniqueFileName = "emp_doc_" . time() . "_$index.$imgExtension";
                                $imgurl1 = 'api/uploads/' . $uniqueFileName;
                                base64_to_jpeg($imageFile['data'], 'uploads/' . $uniqueFileName);
                                $uploadedImages[] = $imgurl1;
                            }
                        }
                    }
                }
                $imagesData = json_encode($uploadedImages);

                $sql = "INSERT INTO `employee` (`f_name`, `l_name`, `phone`, `email`, `role`, `identity_type`, `identity_number`, `identity_image`, `image_path`, `salary`, `joining_date`, `password`, `status`, `date`)
                        VALUES ('$f_name', '$l_name', '$phone', '$email', '$role', '$identity_type', '$identity_number', '$imagesData', '$imgurl', '$salary', '$joining_date', '$password', '$status', '$date')";
                $run = mysqli_query($con, $sql);
                if ($run) {
                    echo 'success';
                } else {
                    echo 'error: ' . mysqli_error($con);
                }
            }

            else if ($type == 'updateEmployee') {
                ensureEmployeeTable($con);
                $id = mysqli_real_escape_string($con, $_POST['id'] ?? '');
                $typeStatus = mysqli_real_escape_string($con, $_POST['typeStatus'] ?? 'status');
                $statusText = mysqli_real_escape_string($con, $_POST['statusText'] ?? 'true');
                $query = "UPDATE `employee` SET `$typeStatus`='$statusText' WHERE `id`='$id'";
                $run = mysqli_query($con, $query);
                if ($run) {
                    echo "success";
                } else {
                    echo "error: " . mysqli_error($con);
                }
            }

            else if ($type == 'updateEmployeeDetails') {
                ensureEmployeeTable($con);
                $id = mysqli_real_escape_string($con, $_POST['employee_id'] ?? '');
                $f_name = mysqli_real_escape_string($con, $_POST['f_name'] ?? '');
                $l_name = mysqli_real_escape_string($con, $_POST['l_name'] ?? '');
                $phone = mysqli_real_escape_string($con, $_POST['phone'] ?? '');
                $email = mysqli_real_escape_string($con, $_POST['email'] ?? '');
                $role = mysqli_real_escape_string($con, $_POST['role'] ?? 'Cashier');
                $identity_type = mysqli_real_escape_string($con, $_POST['identity_type'] ?? 'Aadhaar Card');
                $identity_number = mysqli_real_escape_string($con, $_POST['identity_number'] ?? '');
                $salary = mysqli_real_escape_string($con, $_POST['salary'] ?? '');
                $joining_date = mysqli_real_escape_string($con, $_POST['joining_date'] ?? '');
                $status = mysqli_real_escape_string($con, $_POST['status'] ?? 'true');

                $passwordQuery = "";
                if (!empty($_POST['password'])) {
                    $pass = mysqli_real_escape_string($con, $_POST['password']);
                    $passwordQuery = ", `password`='$pass'";
                }

                $profileImageQuery = "";
                $employee_image = $_POST['employee_image'] ?? '';
                $imageExtension = $_POST['imageExtension'] ?? 'jpg';
                if (!empty($employee_image) && !empty($imageExtension)) {
                    $img_nm = "emp_" . date('YmdHis') . "_" . rand(100, 999) . ".$imageExtension";
                    $imgurl = 'api/uploads/' . $img_nm;
                    base64_to_jpeg($employee_image, 'uploads/' . $img_nm);
                    $profileImageQuery = ", `image_path`='$imgurl'";
                }

                $uploadedImages = [];
                if (!empty($_POST['updateIdentityImageFiles'])) {
                    $existingDocs = json_decode($_POST['updateIdentityImageFiles'], true);
                    if (is_array($existingDocs)) {
                        $uploadedImages = $existingDocs;
                    }
                }
                if (!empty($_POST['imageFiles'])) {
                    $newDocs = json_decode($_POST['imageFiles'], true);
                    if (is_array($newDocs)) {
                        foreach ($newDocs as $index => $imageFile) {
                            if (!empty($imageFile['data'])) {
                                $imgExtension = $imageFile['imgExtentsion'] ?? 'jpg';
                                $uniqueFileName = "emp_doc_" . time() . "_$index.$imgExtension";
                                $imgurl1 = 'api/uploads/' . $uniqueFileName;
                                base64_to_jpeg($imageFile['data'], 'uploads/' . $uniqueFileName);
                                $uploadedImages[] = $imgurl1;
                            }
                        }
                    }
                }
                $imagesData = json_encode($uploadedImages);

                $query = "UPDATE `employee`
                          SET `f_name`='$f_name',
                              `l_name`='$l_name',
                              `phone`='$phone',
                              `email`='$email',
                              `role`='$role',
                              `identity_type`='$identity_type',
                              `identity_number`='$identity_number',
                              `identity_image`='$imagesData',
                              `salary`='$salary',
                              `joining_date`='$joining_date',
                              `status`='$status'
                              $passwordQuery
                              $profileImageQuery
                          WHERE `id`='$id'";
                $run = mysqli_query($con, $query);
                if ($run) {
                    echo "success";
                } else {
                    echo "error: " . mysqli_error($con);
                }
            }

            else if ($type == 'deleteEmployee') {
                $id = mysqli_real_escape_string($con, $_POST['id'] ?? '');
                $query = "DELETE FROM `employee` WHERE `id`='$id'";
                $run = mysqli_query($con, $query);
                if ($run) {
                    echo "success";
                } else {
                    echo "error: " . mysqli_error($con);
                }
            }
             
             
            else if($type=='updateOrderStatus'){
                
                $id = mysqli_real_escape_string($con, strip_tags($_POST['id'] ?? '')); 
                $status = mysqli_real_escape_string($con, strip_tags($_POST['status'] ?? ''));

                if (empty($id) || empty($status)) {
                    echo "error";
                    exit();
                }

                // Check existing status in DB to prevent sending duplicate notifications on page refresh / re-open
                $checkQ = mysqli_query($con, "SELECT * FROM `order` WHERE `id` = '$id' LIMIT 1");
                $orderRow = ($checkQ && mysqli_num_rows($checkQ) > 0) ? mysqli_fetch_assoc($checkQ) : null;
                $currentStatus = $orderRow ? trim((string)($orderRow['status'] ?? '')) : '';

                // If status has not changed, do nothing and return success immediately
                if (strtolower($currentStatus) === strtolower($status)) {
                    echo "success";
                    exit();
                }

                $query = "UPDATE `order` SET `status`='$status' WHERE `id` ='$id'";
                $run = mysqli_query($con, $query);
                if($run){
                    if ($orderRow && in_array(strtolower(trim($status)), ['cancelled', 'canceled'], true)) {
                        fm_refund_order_wallet_if_needed($con, $orderRow);
                    }
                    // Automatically send professional English push notification only when status ACTUALLY changed
                    @include_once __DIR__ . '/app/fcm_service.php';
                    if (function_exists('sendOrderPushNotification') && function_exists('getOrderNotificationEnglish')) {
                        $content = getOrderNotificationEnglish($status, $id);
                        sendOrderPushNotification($id, $content['title'], $content['body'], $con);
                    }
                    echo "success";
                }else{
                    echo "error";
                }
             }
             
            else if($type=='fetchOrderStatus'){
                
                $id=$_POST['id']; 
             
                $query ="SELECT status FROM `order` WHERE id='$id'";
                $run=mysqli_query($con,$query);
                if($run){
                    $row = mysqli_fetch_assoc($run);
                    echo json_encode($row);
                }else{
                    echo "error";
                }
                
             }
             
            else if($type=='setDelvieryCharge'){
                
                $deliveryCharge=$_POST['deliveryCharge']; 
                $minAmount=$_POST['minAmount']; 
             
                $query ="INSERT INTO `delivery_charge`(`amount`, `min_amount`) VALUES ('$deliveryCharge','$minAmount')";
                $run=mysqli_query($con,$query);
                if($run){
                    echo "success";
                }else{
                    echo "error";
                }
                
             }
             
              else if($type=='loadDeliveryCharge'){
                
                $query ="SELECT * FROM `delivery_charge`";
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
            
              else if($type=='loadHandlingCharge'){
                 
                $query ="SELECT * FROM `other` WHERE type = 'handling_charge'";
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
            
              else if($type=='loadMinOrderValue'){
                 
                $query ="SELECT * FROM `other` WHERE type = 'min_order_value'";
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
            
              else if($type=='loadGiftProduct'){
                 
                $query ="SELECT * FROM `gift` ORDER BY `id` DESC";  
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
            
                
            else if($type=='deleteDelCharge'){
                
                $id=$_POST['id'];
                $query ="DELETE FROM `delivery_charge` WHERE `id`='$id'"; 
                $run=mysqli_query($con,$query);
                if($run){
                    echo "success";
                }else{
                    echo "error";
                }
             }
            
             
            else if($type=='setHandlingCharge'){
                
                $handlingCharge=$_POST['handlingCharge'];
                
                $query ="UPDATE `other` SET `min_amount`='$handlingCharge' WHERE type = 'handling_charge'"; 
                
                $run=mysqli_query($con,$query); 
                if($run){
                    echo "success";
                }else{
                    echo "error";
                }
             }
             
            else if($type=='setMinOrderValue'){
                if (fm_is_fruitmandi_client()) {
                    $minOrderValue = mysqli_real_escape_string($con, trim((string)($_POST['minOrderValue'] ?? '')));
                    $chk = mysqli_query($con, "SELECT `id` FROM `other` WHERE `type` = 'min_order_value' LIMIT 1");
                    if ($chk && mysqli_num_rows($chk) > 0) {
                        $query = "UPDATE `other` SET `min_amount`='$minOrderValue' WHERE type = 'min_order_value'";
                    } else {
                        $safeDate = mysqli_real_escape_string($con, (string)($date ?? date('d-m-Y')));
                        $query = "INSERT INTO `other`(`type`, `min_amount`, `date`) VALUES ('min_order_value', '$minOrderValue', '$safeDate')";
                    }
                    $run = mysqli_query($con, $query);
                    echo $run ? "success" : "error";
                } else {
                    $minOrderValue=$_POST['minOrderValue'];
                    $query ="UPDATE `other` SET `min_amount`='$minOrderValue' WHERE type = 'min_order_value'"; 
                    $run=mysqli_query($con,$query); 
                    if($run){
                        echo "success";
                    }else{
                        echo "error";
                    }
                }
             }
             
            else if($type=='addGiftProduct'){
                if (fm_is_fruitmandi_client()) {
                    try {
                        // Widen legacy VARCHAR(10) columns safely so normal product names, units, and quantities save cleanly
                        @mysqli_query($con, "ALTER TABLE `gift` MODIFY COLUMN `name` VARCHAR(255) NOT NULL, MODIFY COLUMN `unit` VARCHAR(64) NOT NULL, MODIFY COLUMN `quantity` VARCHAR(64) NOT NULL");
                    } catch (Throwable $e) {}

                    $productName = mysqli_real_escape_string($con, trim((string)($_POST['productName'] ?? '')));
                    $unit = mysqli_real_escape_string($con, trim((string)($_POST['unit'] ?? '')));
                    $giftProductQty = mysqli_real_escape_string($con, trim((string)($_POST['giftProductQty'] ?? '')));
                    $base64Image = (string)($_POST['categoryImage'] ?? '');
                    $rawExt = strtolower(preg_replace('/[^a-z0-9]/i', '', (string)($_POST['imageExtension'] ?? 'jpg')));
                    $allowedExt = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
                    $imageExtension = in_array($rawExt, $allowedExt, true) ? $rawExt : 'jpg';

                    $img_nm = date('Ymdhis') . '_' . mt_rand(100, 999) . ".$imageExtension";
                    $imgurl = 'api/uploads/' . $img_nm;
                    $saved = base64_to_jpeg($base64Image, 'uploads/' . $img_nm);
                    if (!$saved) {
                        echo "error";
                    } else {
                        $query = "INSERT INTO `gift`(`name`, `image_path`, `unit`, `quantity`) VALUES ('$productName','$imgurl','$unit','$giftProductQty')";
                        $run = @mysqli_query($con, $query);
                        echo $run ? "success" : "error";
                    }
                } else {
                    $productName=$_POST['productName'];
                    $unit=$_POST['unit'];
                    $giftProductQty=$_POST['giftProductQty'];
                    $base64Image=$_POST['categoryImage'];
                    $imageExtension=$_POST['imageExtension'];
                    
                    
                    $img_nm = date('Ymdhis').".$imageExtension";
                    $imgurl = 'api/uploads/'.$img_nm;
                    $image = base64_to_jpeg( $base64Image , 'uploads/'.$img_nm);
                    
                    $query ="INSERT INTO `gift`(`name`, `image_path`, `unit`, `quantity`) VALUES ('$productName','$imgurl','$unit','$giftProductQty')";  
                    
                    $run=mysqli_query($con,$query); 
                    if($run){
                        echo "success";
                    }else{
                        echo "error";
                    }
                }
             }
            
            else if($type=='deleteGiftProduct'){
                
                $id=$_POST['id'];
                
                $query ="DELETE FROM `gift` WHERE `id`='$id'"; 
                $run=mysqli_query($con,$query);
                if($run){
                    echo "success";
                }else{
                    echo "error";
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
        
            // coupon section
            
             else if($type =='addCoupon'){
                 
                   $coupon_type=$_POST['coupon_type'];
                   $coupon_title = mysqli_real_escape_string($con, $_POST['coupon_title'] ?? '');
                   $coupon_desc = mysqli_real_escape_string($con, $_POST['coupon_desc'] ?? '');
                   $coupon_code=$_POST['coupon_code'];
                   $coupon_limit=$_POST['coupon_limit'];
                   $discount_type=$_POST['discount_type'];
                   $discount_amount=$_POST['discount_amount'];
                   $minimum_purchase=$_POST['minimum_purchase'];
                   $start_date=$_POST['start_date'];
                   $end_date=$_POST['end_date'];
                   $date = date("Y-m-d H:i:s");
            
                $query ="INSERT INTO `coupon`(`type`, `title`, `description`, `code`, `limit`, `discount_type`, `amount`, `minimum_purchase`, `start_date`, `end_date`, `dor`) VALUES ('$coupon_type','$coupon_title','$coupon_desc','$coupon_code','$coupon_limit','$discount_type','$discount_amount','$minimum_purchase','$start_date','$end_date','$date')";
                $run=mysqli_query($con,$query);
                if($run){
                    echo "success";
                }else{
                    echo "error";
                }
             }
             
             else if($type =='updateCoupon'){
                 
                   $coupon_type=$_POST['coupon_type'];
                   $coupon_title = mysqli_real_escape_string($con, $_POST['coupon_title'] ?? '');
                   $coupon_desc = mysqli_real_escape_string($con, $_POST['coupon_desc'] ?? '');
                   $coupon_code=$_POST['coupon_code'];
                   $coupon_limit=$_POST['coupon_limit'];
                   $discount_type=$_POST['discount_type'];
                   $discount_amount=$_POST['discount_amount'];
                   $minimum_purchase=$_POST['minimum_purchase'];
                   $start_date=$_POST['start_date'];
                   $end_date=$_POST['end_date'];
                   $id=$_POST['id'];
                  
            
                $query ="UPDATE `coupon` SET `type`='$coupon_type',`title`='$coupon_title',`description`='$coupon_desc',`code`='$coupon_code',`limit`='$coupon_limit',`discount_type`='$discount_type',`amount`='$discount_amount',`minimum_purchase`='$minimum_purchase',`start_date`='$start_date',`end_date`='$end_date' WHERE id ='$id'";
                $run=mysqli_query($con,$query);
                if($run){
                    echo "success";
                }else{
                    echo "error";
                }
             }
             
             else if($type =='loadCoupon'){
            
                $query="SELECT * FROM `coupon` ORDER BY `id` DESC";
            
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
             
             else if($type=='deleteCoupon'){
                $id=$_POST['id'];
                $query ="DELETE FROM `coupon` WHERE `id`='$id'";
                $run=mysqli_query($con,$query);
                if($run){
                    echo "success";
                }else{
                    echo "error";
                }
             }
            
            //   delivery boy SELECT
            
               else if($type == 'deliveryBoyList'){
                
                $query = "SELECT * FROM `delivery_man`";  
                $run = mysqli_query($con, $query);
                if($run){
                while($row = mysqli_fetch_assoc($run)){
                    $data[] = $row;
                } 
                 echo json_encode($data);
                  } else{
                      echo 'error'; 
                  }
        
                
                 }
                 
                 
               else if($type == 'assignOrder'){
                   
                $orderid = mysqli_real_escape_string($con, strip_tags($_POST['orderid'] ?? '')); 
                $driver_id = mysqli_real_escape_string($con, strip_tags($_POST['driver_id'] ?? ''));
                $delivery_date = mysqli_real_escape_string($con, strip_tags($_POST['delivery_date'] ?? ''));
                $delivery_time = mysqli_real_escape_string($con, strip_tags($_POST['delivery_time'] ?? ''));
              
                $checkOrderAssign = "SELECT * FROM `assigned_delivery_man` WHERE `order_id` = '$orderid'";
                $orderAssignResult = mysqli_query($con, $checkOrderAssign);
            
                if(mysqli_num_rows($orderAssignResult) > 0) {
                    $query = "UPDATE `assigned_delivery_man` SET `driver_id` = '$driver_id', `date` = '$delivery_date', `time` = '$delivery_time' WHERE `order_id` = '$orderid'";
                } else {
                    $query = "INSERT INTO `assigned_delivery_man`(`driver_id`, `order_id`, `date`, `time`) VALUES ('$driver_id','$orderid','$delivery_date','$delivery_time')";  
                }
                
                $run = mysqli_query($con, $query);
                if($run){
                    echo "success";
                } else {
                    echo "Something went wrong.";
                }
                 }
                 
                 else if($type == 'updateDeliverySchedule'){
                    $orderid = mysqli_real_escape_string($con, strip_tags($_POST['orderid'] ?? ''));
                    $delivery_date = mysqli_real_escape_string($con, strip_tags($_POST['delivery_date'] ?? ''));
                    $delivery_time = mysqli_real_escape_string($con, strip_tags($_POST['delivery_time'] ?? ''));

                    if(empty($orderid)){
                        echo "Order ID required";
                        exit();
                    }

                    // If date and time are both empty, remove placeholder row or clear fields
                    if (empty($delivery_date) && empty($delivery_time)) {
                        mysqli_query($con, "DELETE FROM `assigned_delivery_man` WHERE `order_id` = '$orderid' AND (`driver_id` = '0' OR `driver_id` IS NULL OR `driver_id` = '')");
                        mysqli_query($con, "UPDATE `assigned_delivery_man` SET `date` = '', `time` = '' WHERE `order_id` = '$orderid'");
                        echo "success";
                        exit();
                    }

                    // Check if assigned_delivery_man row exists
                    $check = mysqli_query($con, "SELECT id FROM `assigned_delivery_man` WHERE `order_id` = '$orderid'");
                    if ($check && mysqli_num_rows($check) > 0) {
                        mysqli_query($con, "UPDATE `assigned_delivery_man` SET `date` = '$delivery_date', `time` = '$delivery_time' WHERE `order_id` = '$orderid'");
                    } else {
                        mysqli_query($con, "INSERT INTO `assigned_delivery_man` (`driver_id`, `order_id`, `date`, `time`) VALUES ('0', '$orderid', '$delivery_date', '$delivery_time')");
                    }

                    echo "success";
                      exit();
                 }
                 
                 else if($type == 'assignedDeliveryBoy'){
                   
                $orderid=$_POST['order_id']; 
               
               $checkOrderAssign = "SELECT * FROM `assigned_delivery_man` AS a LEFT JOIN delivery_man AS b ON a.driver_id=b.id WHERE a.order_id = '$orderid'";
               $orderAssignResult = mysqli_query($con, $checkOrderAssign);
            
                if(mysqli_num_rows($orderAssignResult)>0){
                    while($row=mysqli_fetch_assoc($orderAssignResult)){
                        $rows[]=$row;
                    }; 	
                    echo json_encode($rows);
                }else{ 
                    echo "error";
                }
              
        
                
                 }
                 
                else if($type=='loadBillingDetails'){
                 
                $query ="SELECT * FROM `billing_address`";
                $run=mysqli_query($con,$query);
                $appName = function_exists('getAppEnv') ? getAppEnv('APP_NAME', 'MTN Fresh') : 'MTN Fresh';
                $rows = [];
                if($run && mysqli_num_rows($run)>0){
                    while($row=mysqli_fetch_assoc($run)){
                        $row['app_name'] = $appName;
                        $row['store_name'] = $appName;
                        $rows[]=$row;
                    }; 	
                    echo json_encode($rows);
                }else{
                    echo json_encode([[
                        'id' => 1,
                        'address' => '',
                        'phone_number' => '',
                        'gst_number' => '',
                        'app_name' => $appName,
                        'store_name' => $appName
                    ]]);
                }
                 }
                 
                 else if($type == 'setBillingAddress'){
                      $billing_addresss=mysqli_real_escape_string($con, $_POST['billing_addresss'] ?? ($_POST['address'] ?? '')); 
                      $billing_number=mysqli_real_escape_string($con, $_POST['billing_number'] ?? ($_POST['phone_number'] ?? '')); 
                      $gst_number=mysqli_real_escape_string($con, $_POST['gst_number'] ?? ''); 
                      
                      $check = mysqli_query($con, "SELECT id FROM `billing_address` WHERE id ='1'");
                      if($check && mysqli_num_rows($check) > 0){
                          $query ="UPDATE `billing_address` SET `address`='$billing_addresss',`phone_number`='$billing_number',`gst_number`='$gst_number' WHERE id ='1'"; 
                      } else {
                          $query ="INSERT INTO `billing_address` (`id`, `address`, `phone_number`, `gst_number`) VALUES ('1', '$billing_addresss', '$billing_number', '$gst_number')";
                      }
                      $run=mysqli_query($con,$query);
                      if($run){
                          echo "success";
                      }else{
                          echo "error";
                      }
                 }
                 
                 else if($type == 'posPlaceOrder' || $type == 'addToCart'){
                     $customerId = mysqli_real_escape_string($con, strip_tags($_POST['customerId'] ?? '0'));
                     $customerName = mysqli_real_escape_string($con, strip_tags($_POST['customerName'] ?? 'Walk-in Customer'));
                     $customerMobile = mysqli_real_escape_string($con, strip_tags($_POST['customerMobile'] ?? 'Walk-in'));
                     $paymentMethod = mysqli_real_escape_string($con, strip_tags($_POST['paymentMethod'] ?? 'Cash'));
                     $delCharge = !empty($_POST['delCharge']) ? (float)$_POST['delCharge'] : 0.0;
                     $discountAmount = !empty($_POST['discountAmount']) ? (float)$_POST['discountAmount'] : 0.0;
                     $total = !empty($_POST['total']) ? (float)$_POST['total'] : 0.0;

                     $rawCart = $_POST['cartData'] ?? '[]';
                     $cartData = is_array($rawCart) ? $rawCart : json_decode($rawCart, true);

                     if (empty($cartData) || !is_array($cartData)) {
                         echo json_encode(["status" => "error", "message" => "POS Cart is empty"]);
                         exit;
                     }

                     // If walk-in or 0, store '0' so loadOrder can resolve to Walk-in Customer
                     $userId = ($customerId === '0' || empty($customerId) || strtolower($customerId) === 'walk-in') ? '0' : $customerId;

                     // Generate a unique 6-digit numeric idfr
                     $idfr = (string)rand(100000, 999999);
                     for ($attempt = 0; $attempt < 10; $attempt++) {
                         $checkOrder = mysqli_query($con, "SELECT id FROM `order` WHERE idfr = '$idfr' LIMIT 1");
                         if ($checkOrder && mysqli_num_rows($checkOrder) == 0) {
                             break;
                         }
                         $idfr = (string)rand(100000, 999999);
                     }

                     $curDate = date('Y-m-d');
                     $curTime = date('H:i:s');
                     $dor = date('Y-m-d H:i:s');

                     $orderSql = "INSERT INTO `order` (
                         `user_id`, `idfr`, `address_id`, `total`, `date`, `time`, 
                         `order_type`, `payment_methode`, `order_source`, `status`, 
                         `dor`, `del_charge`, `handling_charge`, `coupon_id`, `coupon_amount`, 
                         `new_order`, `delivery_type`, `delivery_date`, `delivery_slot`, `distance_km`
                     ) VALUES (
                         '$userId', '$idfr', 'Counter / Walk-in Sale', '$total', '$curDate', '$curTime', 
                         'All Products', '$paymentMethod', 'POS', 'Delivered', 
                         '$dor', '$delCharge', '0', '0', '$discountAmount', 
                         'false', 'Counter Sale', '$curDate', 'Immediate', '0'
                     )";

                     $orderRun = mysqli_query($con, $orderSql);
                     if (!$orderRun) {
                         echo json_encode(["status" => "error", "message" => mysqli_error($con)]);
                         exit;
                     }

                     $lastOrderId = mysqli_insert_id($con);

                     // Insert items into cart table and decrement stock
                     foreach ($cartData as $item) {
                         $p_id = mysqli_real_escape_string($con, strval($item['p_id'] ?? ''));
                         $name = mysqli_real_escape_string($con, strval($item['name'] ?? ''));
                         $image_path = mysqli_real_escape_string($con, strval($item['image_path'] ?? ''));
                         $quantity = mysqli_real_escape_string($con, strval($item['qty'] ?? ($item['quantity'] ?? '1')));
                         $unit = mysqli_real_escape_string($con, strval($item['unit'] ?? ''));
                         $nop = (int)($item['nop'] ?? 1);
                         $purchase_price = (float)($item['purchase_price'] ?? 0);
                         $selling_price = (float)($item['selling_price'] ?? 0);
                         $mrp = (float)($item['mrp'] ?? 0);
                         $vid = mysqli_real_escape_string($con, strval($item['v_id'] ?? ($item['vid'] ?? '0')));
                         $isvarient = (!empty($vid) && $vid != '0') ? 'true' : 'false';

                         $cartSql = "INSERT INTO `cart` (
                             `user_id`, `idfr`, `p_id`, `name`, `image_path`, `quantity`, 
                             `unit`, `nop`, `purchase_price`, `selling_price`, `mrp`, 
                             `isvarient`, `status`, `date`, `vid`, `product_type`
                         ) VALUES (
                             '$userId', '$idfr', '$p_id', '$name', '$image_path', '$quantity', 
                             '$unit', '$nop', '$purchase_price', '$selling_price', '$mrp', 
                             '$isvarient', 'false', '$dor', '$vid', 'pos'
                         )";
                         mysqli_query($con, $cartSql);

                         // Stock update: deduct nop from product or variant stock
                         if (empty($vid) || $vid == '0') {
                             if (is_numeric($p_id)) {
                                 mysqli_query($con, "UPDATE `product` SET stock = stock - $nop WHERE p_id = '$p_id'");
                             }
                         } else if (is_numeric($vid)) {
                             mysqli_query($con, "UPDATE `varient` SET v_stock = v_stock - $nop WHERE vid = '$vid'");
                         }
                     }

                     header('Content-Type: application/json; charset=utf-8');
                     echo json_encode([
                         "status" => "success",
                         "message" => "POS Order placed successfully",
                         "orderId" => $lastOrderId,
                         "orderNumber" => $idfr,
                         "date" => $dor,
                         "paymentMethod" => $paymentMethod,
                         "customerName" => $customerName,
                         "customerMobile" => $customerMobile,
                         "total" => $total
                     ]);
                     exit;
                 }
                 
                  else if($type=='addNewCustomer'){
                        $full_name=$_POST['full_name'];
                        $email=$_POST['email'];
                        $phone=$_POST['phone'];
                         $date = date("Y-m-d H:i:s");
                         
                        $query ="INSERT INTO `pos_user`(`username`, `mobile_number`, `email`, `dor`) VALUES ('$full_name','$phone','$email','$date')";
                        $run=mysqli_query($con,$query);
                        if($run){
                            echo "success";
                        }else{
                            echo "error";
                        } 
                    }
                    
                    
                               //  get brands of the day
          else if ($type =='getBrandsOfTheDay'){  
           
            $query="SELECT * FROM `brands` AS a INNER JOIN `other` AS b ON a.id = b.min_amount WHERE b.type ='brands_of_the_day'"; 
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
             
            //  set brands of the day
          else if ($type =='setBrandsOfTheWay'){  
           
           $brand_id=$_POST['id'];
            $query="UPDATE `other` SET `min_amount`='$brand_id' WHERE type='brands_of_the_day'"; 
            $run=mysqli_query($con,$query); 
            
             if($run){ 
               echo 'success';
             }else{
                 echo 'error'; 
                }
             }
             
             
            //  check new order status
        //   else if ($type =='checkForNewOrder'){  
           
        //     $query="SELECT * FROM `order` WHERE `new_order`='true' LIMIT 1"; 
        //     $run=mysqli_query($con,$query); 
            
        //      if(mysqli_num_rows($run)>0){ 
        //         while($row=mysqli_fetch_assoc($run)){ 
        //             $rows[]=$row;
        //         }; 	
        //         echo json_encode($rows); 
        //      }else{
        //     echo 'error'; 
        //         }
        //      }
             
        //   else if ($type =='updateNewOrderStatus'){  
           
        //     $query="SELECT * FROM `order` WHERE `new_order`='true' LIMIT 1"; 
        //     $run=mysqli_query($con,$query); 
            
        //      if(mysqli_num_rows($run)>0){ 
        //         while($row=mysqli_fetch_assoc($run)){ 
        //             $rows[]=$row;
        //         }; 	
        //         echo json_encode($rows); 
        //      }else{
        //     echo 'error'; 
        //         }
        //      }
             
          else if ($type =='checkForNewOrder'){  
            $lastOrderId = isset($_POST['lastOrderId']) ? (int)$_POST['lastOrderId'] : 0;
            $query = "SELECT * FROM `order` WHERE `new_order`='true' LIMIT 1";
            $run = mysqli_query($con, $query);
             
            if ($run && mysqli_num_rows($run) > 0) {
                $rows = [];
                while ($row = mysqli_fetch_assoc($run)) { 
                    $rows[] = $row;
                    $order_id = $row['id'];
                    mysqli_query($con, "UPDATE `order` SET `new_order`='false' WHERE `id`='$order_id'");
                }
                echo json_encode(['newOrder' => true, 'data' => $rows]);
            } else {
                if ($lastOrderId > 0) {
                    $newer = mysqli_query($con, "SELECT * FROM `order` WHERE id > $lastOrderId AND order_source != 'POS' ORDER BY id DESC LIMIT 1");
                    if ($newer && mysqli_num_rows($newer) > 0) {
                        $nRow = mysqli_fetch_assoc($newer);
                        echo json_encode(['newOrder' => true, 'data' => [$nRow]]);
                        exit;
                    }
                }
                $maxQ = mysqli_query($con, "SELECT MAX(id) AS max_id FROM `order`");
                $maxId = ($maxQ && $mRow = mysqli_fetch_assoc($maxQ)) ? (int)$mRow['max_id'] : 0;
                echo json_encode(['newOrder' => false, 'latestOrderId' => $maxId]);
            }
          }
             
               //  change password 
               else if($type == 'changePassword'){
                
                $current =$_POST['current'];
                $newPass =$_POST['newPass'];
                
                $query = "SELECT * FROM `admin`";  
                $run = mysqli_query($con, $query);
                if($run){
                $row = mysqli_fetch_assoc($run);
                
                if($current==$row['password']){
                    $queryPassword ="UPDATE `admin` SET `password`='$newPass' WHERE id ='1'";
                    $run1 = mysqli_query($con, $queryPassword);
                        if($run1){
                             echo 'success';
                        }
                }else{
                     echo 'password does not match';
                }
                  
                 }else{
                     echo 'something went wrong';
                 }
                  
               }
               
               
            //   time slot
               else if($type =='loadTimeSlot'){
        // $categoryid=$_POST['categoryid'];
                $query="SELECT * FROM `time_slot`";
            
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
              
              
               else if($type =='setTimeSlot'){
                if (fm_is_fruitmandi_client()) {
                    try {
                        @mysqli_query($con, "ALTER TABLE `time_slot` MODIFY COLUMN `slot` VARCHAR(100) NOT NULL");
                    } catch (Throwable $e) {}
                    $slot = mysqli_real_escape_string($con, trim((string)($_POST['slot'] ?? '')));
                    if ($slot === '') {
                        echo "error";
                    } else {
                        // Include NOT NULL columns (amount, dor) so MySQL strict mode never fails
                        $query = "INSERT INTO `time_slot`(`slot`, `amount`, `dor`) VALUES ('$slot', '', '')";
                        $run = @mysqli_query($con, $query);
                        echo $run ? "success" : "error";
                    }
                } else {
                    $slot=$_POST['slot'];
                    $query ="INSERT INTO `time_slot`(`slot`) VALUES ('$slot')"; 
                    $run=mysqli_query($con,$query);
                    if($run){
                        echo "success";
                    }else{
                        echo "error";
                    }
                }
              }
              
              else if($type=='deleteTimeSlot'){
                $id=$_POST['id'];
                $query ="DELETE FROM `time_slot` WHERE `id`='$id'";
                $run=mysqli_query($con,$query);
                if($run){
                    echo "success";
                }else{ 
                    echo "error"; 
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
                    $settings = [
                        'store_name' => 'MTN Fresh Main Store',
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

              else if ($type == 'updateDeliverySlotSettings') {
                header('Content-Type: application/json');
                $storeName = mysqli_real_escape_string($con, strip_tags($_POST['store_name'] ?? 'MTN Fresh Main Store'));
                $storeAddress = mysqli_real_escape_string($con, strip_tags($_POST['store_address'] ?? ''));
                $storeLat = (float)($_POST['store_lat'] ?? 25.5940950);
                $storeLng = (float)($_POST['store_lng'] ?? 85.1375660);
                $quickEnabled = isset($_POST['quick_delivery_enabled']) ? (int)$_POST['quick_delivery_enabled'] : 1;
                $quickMaxKm = (float)($_POST['quick_delivery_max_km'] ?? 5.0);
                $quickTimeText = mysqli_real_escape_string($con, strip_tags($_POST['quick_delivery_time_text'] ?? '10 - 15 Mins'));
                $schedEnabled = isset($_POST['scheduled_delivery_enabled']) ? (int)$_POST['scheduled_delivery_enabled'] : 1;
                $schedMaxKm = (float)($_POST['scheduled_delivery_max_km'] ?? 15.0);
                $roadFactor = (float)($_POST['road_factor'] ?? 1.25);
                $openTime = mysqli_real_escape_string($con, strip_tags($_POST['store_open_time'] ?? '07:00 AM'));
                $closeTime = mysqli_real_escape_string($con, strip_tags($_POST['store_close_time'] ?? '10:00 PM'));

                $chk = mysqli_query($con, "SELECT `id` FROM `delivery_slot_settings` ORDER BY `id` ASC LIMIT 1");
                if ($chk && mysqli_num_rows($chk) > 0) {
                    $row = mysqli_fetch_assoc($chk);
                    $sid = $row['id'];
                    $upd = "UPDATE `delivery_slot_settings` SET 
                        `store_name` = '$storeName',
                        `store_address` = '$storeAddress',
                        `store_lat` = '$storeLat',
                        `store_lng` = '$storeLng',
                        `quick_delivery_enabled` = '$quickEnabled',
                        `quick_delivery_max_km` = '$quickMaxKm',
                        `quick_delivery_time_text` = '$quickTimeText',
                        `scheduled_delivery_enabled` = '$schedEnabled',
                        `scheduled_delivery_max_km` = '$schedMaxKm',
                        `road_factor` = '$roadFactor',
                        `store_open_time` = '$openTime',
                        `store_close_time` = '$closeTime'
                        WHERE `id` = '$sid'";
                    $ok = mysqli_query($con, $upd);
                } else {
                    $ins = "INSERT INTO `delivery_slot_settings` (`store_name`, `store_address`, `store_lat`, `store_lng`, `quick_delivery_enabled`, `quick_delivery_max_km`, `quick_delivery_time_text`, `scheduled_delivery_enabled`, `scheduled_delivery_max_km`, `road_factor`, `store_open_time`, `store_close_time`)
                        VALUES ('$storeName', '$storeAddress', '$storeLat', '$storeLng', '$quickEnabled', '$quickMaxKm', '$quickTimeText', '$schedEnabled', '$schedMaxKm', '$roadFactor', '$openTime', '$closeTime')";
                    $ok = mysqli_query($con, $ins);
                }

                if ($ok) {
                    echo json_encode(['success' => true, 'message' => 'Delivery settings saved successfully']);
                } else {
                    echo json_encode(['success' => false, 'message' => mysqli_error($con)]);
                }
                exit();
              }
                 
                   //  load sales report
              else if($type=='loadSalesReport'){
                    $query="SELECT 
                        cart.*, 
                        `order`.dor,  
                        `order`.status AS order_status
                    FROM 
                        cart
                    JOIN 
                        `order` ON cart.idfr = `order`.idfr
                    WHERE 
                        cart.status = 'false'
                    ";
                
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
                 
              else if($type=='updateEmail'){
                  
                  $user_id = $_POST['user_id'];
                    $email = $_POST['email'];
                    
                    // Check if email already exists for a different user
                    $checkQuery = "SELECT * FROM `user` WHERE `email` = '$email' AND `user_id` != '$user_id'";
                    $checkRun = mysqli_query($con, $checkQuery);
                    
                    if (mysqli_num_rows($checkRun) > 0) {
                        echo "email already exists"; // Email already used by another user
                    } else {
                        // Proceed to update
                        $updateQuery = "UPDATE `user` SET `email`='$email' WHERE `user_id`='$user_id'";
                        $updateRun = mysqli_query($con, $updateQuery);
                    
                        if ($updateRun) {
                            echo "success";
                        } else {
                            echo "error: " . mysqli_error($con);
                        }
                    }
                 }

                 else if($type=='updateUserStatus'){
                     $user_id = mysqli_real_escape_string($con, $_POST['user_id'] ?? '');
                     $rawStatus = $_POST['status'] ?? 'true';
                     $status = ($rawStatus === 'active' || $rawStatus === 'true' || $rawStatus === '1') ? 'true' : 'false';
                     if(!empty($user_id)){
                         $query = "UPDATE `user` SET `status` = '$status' WHERE `user_id` = '$user_id'";
                         $run = mysqli_query($con, $query);
                         if($run){
                             echo "success";
                         }else{
                             echo "error: " . mysqli_error($con);
                         }
                     }else{
                         echo "invalid_user_id";
                     }
                 }

                 else if($type=='addCustomerFund'){
                     $rawUserId = trim((string)($_POST['user_id'] ?? ''));
                     $amount = round(floatval($_POST['amount'] ?? 0), 2);
                     $remarks = strip_tags(trim((string)($_POST['remarks'] ?? '')));
                     if($amount > 0 && !empty($rawUserId)){
                         fm_ensure_user_wallet_column($con);
                         $uRow = fm_find_user_row($con, $rawUserId);
                         $targetUid = $uRow ? (string)$uRow['user_id'] : $rawUserId;
                         $targetUidEsc = mysqli_real_escape_string($con, $targetUid);
                         $query = "UPDATE `user` SET `wallet_balance` = ROUND(CAST(COALESCE(NULLIF(TRIM(`wallet_balance`), ''), '0') AS DECIMAL(10,2)) + $amount, 2) WHERE `user_id` = '$targetUidEsc'";
                         $run = mysqli_query($con, $query);
                         if($run && ($uRow || mysqli_affected_rows($con) > 0)){
                             if (fm_is_fruitmandi_client()) {
                                 $txDesc = !empty($remarks) ? $remarks : 'Added by Store Admin';
                                 fm_record_wallet_tx($con, $targetUid, 'credit', 'admin_fund', $amount, 'Wallet Credited by Admin', $txDesc);
                             }
                             echo "success";
                         }else{
                             echo "error: " . (mysqli_error($con) ?: "user_not_found");
                         }
                     }else{
                         echo "invalid_data";
                     }
                 }
                 
                  else if($type =='loadTitle'){
        // $categoryid=$_POST['categoryid'];
                $query="SELECT * FROM `header_title`";  
            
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
              
                  else if($type =='loadMainTitle'){
        // $categoryid=$_POST['categoryid'];
                $query="SELECT * FROM `main_header`";  
            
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
              
              // ==========================================
              // DYNAMIC SECTION HEADERS & SHORT DESCRIPTIONS
              // ==========================================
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
                      ['grocery_kitchen', 'Grocery & Kitchen', 'Grocery & Kitchen', 'Essential pantry items, kitchen supplies & everyday groceries'],
                      ['fresh_vegetables', 'Fresh Vegetables', 'Fresh Vegetables', 'Farm fresh greens, crispy veggies & daily staples'],
                      ['fresh_fruits', 'Fresh Fruits', 'Fresh Fruits', 'Sweet, juicy & handpicked seasonal fruits'],
                      ['summer_specials', 'Summer Specials', 'Summer Specials', 'Cool down with refreshing drinks, juicy fruits & chilled treats'],
                      ['check_this_out', 'Check This Out', 'Check This Out', 'Trending favorites, premium treats & irresistible picks'],
                      ['everyday_essentials', 'Everyday Essentials', 'Everyday Essentials', 'Daily milk, fresh bread, butter, eggs, atta & dal'],
                      ['ready_to_eat', 'Ready to Eat', 'Ready to Eat', 'Instant noodles, frozen snacks, ready meals & curries'],
                      ['special_deals', 'Special Deals', 'Special Deals', 'Exclusive discounts & hot daily picks curated for you'],
                      ['trending_picks', 'Purely Picked', 'Purely Picked', 'Popular choices, seasonal highlights & customer must-haves'],
                      ['eat_today', 'What’ll you eat today?', 'What’ll you eat today?', 'Ready-to-cook meal ideas, fresh ingredients & easy recipes'],
                      ['supper_deals', 'Supper Deals', 'Supper Deals', 'Super value deals & irresistible discounts on subcategories'],
                      ['discover_new_finds', 'Discover New Finds', 'Discover New Finds', 'Pooja specials, daily essentials & fresh farm collections'],
                      ['timer', 'Deal of the Day (Timer)', 'Deal of the Day', 'Limited time flash deals & exclusive discounts']
                  ];

                  foreach ($defaults as $item) {
                      $k = mysqli_real_escape_string($con, $item[0]);
                      $name = mysqli_real_escape_string($con, $item[1]);
                      $title = mysqli_real_escape_string($con, $item[2]);
                      $sub = mysqli_real_escape_string($con, $item[3]);
                      mysqli_query($con, "INSERT IGNORE INTO `home_section_headers` (`section_key`, `section_name`, `title`, `subtitle`) VALUES ('$k', '$name', '$title', '$sub')");
                  }

                  // Sync top_product titles from header_title table if populated
                  $topQ = mysqli_query($con, "SELECT `title1`,`title2`,`title3`,`title4`,`title5`,`title6` FROM `header_title` WHERE `title_type`='top_product' LIMIT 1");
                  if ($topQ && mysqli_num_rows($topQ) > 0) {
                      $topRow = mysqli_fetch_assoc($topQ);
                      $tMaps = [
                          'summer_specials' => trim($topRow['title1'] ?? ''),
                          'check_this_out' => trim($topRow['title2'] ?? ''),
                          'everyday_essentials' => trim($topRow['title3'] ?? ''),
                          'ready_to_eat' => trim($topRow['title4'] ?? ''),
                          'special_deals' => trim($topRow['title5'] ?? ''),
                          'trending_picks' => trim($topRow['title6'] ?? ''),
                      ];
                      foreach ($tMaps as $tKey => $tVal) {
                          if (!empty($tVal)) {
                              $tValEsc = mysqli_real_escape_string($con, $tVal);
                              mysqli_query($con, "UPDATE `home_section_headers` SET `title`='$tValEsc' WHERE `section_key`='$tKey'");
                          }
                      }
                  }

                  // Sync top_subcategory titles from header_title table if populated
                  $subQ = mysqli_query($con, "SELECT `title1`,`title2`,`title3`,`title4`,`title5`,`title6` FROM `header_title` WHERE `title_type`='top_subcategory' LIMIT 1");
                  if ($subQ && mysqli_num_rows($subQ) > 0) {
                      $subRow = mysqli_fetch_assoc($subQ);
                      $sMaps = [
                          'best_discount' => trim($subRow['title1'] ?? ''),
                          'grocery_kitchen' => trim($subRow['title2'] ?? ''),
                          'fresh_vegetables' => trim($subRow['title3'] ?? ''),
                          'fresh_fruits' => trim($subRow['title4'] ?? ''),
                          'eat_today' => trim($subRow['title5'] ?? ''),
                          'supper_deals' => trim($subRow['title6'] ?? ''),
                      ];
                      foreach ($sMaps as $sKey => $sVal) {
                          if (!empty($sVal)) {
                              $sValEsc = mysqli_real_escape_string($con, $sVal);
                              mysqli_query($con, "UPDATE `home_section_headers` SET `title`='$sValEsc' WHERE `section_key`='$sKey'");
                          }
                      }
                  }

                  // Sync new_finds title from header_title table if populated
                  $nfQ = mysqli_query($con, "SELECT `title1` FROM `header_title` WHERE `title_type`='new_finds' LIMIT 1");
                  if ($nfQ && mysqli_num_rows($nfQ) > 0) {
                      $nfRow = mysqli_fetch_assoc($nfQ);
                      $nfTitle = trim($nfRow['title1'] ?? '');
                      if (!empty($nfTitle)) {
                          $nfEsc = mysqli_real_escape_string($con, $nfTitle);
                          mysqli_query($con, "UPDATE `home_section_headers` SET `title`='$nfEsc' WHERE `section_key`='discover_new_finds'");
                      }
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

                  $up = mysqli_query($con, "UPDATE `home_section_headers` SET `title`='$title', `subtitle`='$subtitle' WHERE `section_key`='$section_key'");
                  
                  // Keep main_header and header_title in sync
                  if ($section_key === 'best_selling' && !empty($title)) {
                      mysqli_query($con, "UPDATE `main_header` SET `title`='$title' WHERE `header_type`='best_selling'");
                  } else if ($section_key === 'top_product' && !empty($title)) {
                      mysqli_query($con, "UPDATE `main_header` SET `title`='$title' WHERE `header_type`='top_product'");
                  } else if ($section_key === 'recently_viewed' && !empty($title)) {
                      mysqli_query($con, "UPDATE `main_header` SET `title`='$title' WHERE `header_type`='suggestion'");
                  } else if ($section_key === 'summer_specials' && !empty($title)) {
                      mysqli_query($con, "UPDATE `header_title` SET `title1`='$title' WHERE `title_type`='top_product'");
                  } else if ($section_key === 'check_this_out' && !empty($title)) {
                      mysqli_query($con, "UPDATE `header_title` SET `title2`='$title' WHERE `title_type`='top_product'");
                  } else if ($section_key === 'everyday_essentials' && !empty($title)) {
                      mysqli_query($con, "UPDATE `header_title` SET `title3`='$title' WHERE `title_type`='top_product'");
                  } else if ($section_key === 'ready_to_eat' && !empty($title)) {
                      mysqli_query($con, "UPDATE `header_title` SET `title4`='$title' WHERE `title_type`='top_product'");
                  } else if ($section_key === 'special_deals' && !empty($title)) {
                      mysqli_query($con, "UPDATE `header_title` SET `title5`='$title' WHERE `title_type`='top_product'");
                  } else if ($section_key === 'trending_picks' && !empty($title)) {
                      mysqli_query($con, "UPDATE `header_title` SET `title6`='$title' WHERE `title_type`='top_product'");
                  } else if ($section_key === 'best_discount' && !empty($title)) {
                      mysqli_query($con, "UPDATE `header_title` SET `title1`='$title' WHERE `title_type`='top_subcategory'");
                  } else if ($section_key === 'grocery_kitchen' && !empty($title)) {
                      mysqli_query($con, "UPDATE `header_title` SET `title2`='$title' WHERE `title_type`='top_subcategory'");
                  } else if ($section_key === 'fresh_vegetables' && !empty($title)) {
                      mysqli_query($con, "UPDATE `header_title` SET `title3`='$title' WHERE `title_type`='top_subcategory'");
                  } else if ($section_key === 'fresh_fruits' && !empty($title)) {
                      mysqli_query($con, "UPDATE `header_title` SET `title4`='$title' WHERE `title_type`='top_subcategory'");
                  } else if ($section_key === 'eat_today' && !empty($title)) {
                      mysqli_query($con, "UPDATE `header_title` SET `title5`='$title' WHERE `title_type`='top_subcategory'");
                  } else if ($section_key === 'supper_deals' && !empty($title)) {
                      mysqli_query($con, "UPDATE `header_title` SET `title6`='$title' WHERE `title_type`='top_subcategory'");
                  } else if ($section_key === 'timer' && !empty($title)) {
                      mysqli_query($con, "UPDATE `main_header` SET `title`='$title' WHERE `header_type`='timer'");
                  }

                  if ($up) {
                      echo json_encode(["status" => "success", "message" => "Section header updated successfully"]);
                  } else {
                      echo json_encode(["status" => "error", "message" => mysqli_error($con)]);
                  }
              }

                  else if($type =='saveTitle'){
                      $headline = mysqli_real_escape_string($con, $_POST['headline']);
                      $title = mysqli_real_escape_string($con, $_POST['title']);
                      $header_title = mysqli_real_escape_string($con, $_POST['header_title']);
                      $header_subtitle = isset($_POST['header_subtitle']) ? mysqli_real_escape_string($con, $_POST['header_subtitle']) : null;
                      
                      $updateQuery = "UPDATE `header_title` SET `$title`='$header_title' WHERE `title_type`='$headline'";
                      $updateRun = mysqli_query($con, $updateQuery);
                      
                      // Also sync to home_section_headers if mapped
                      $secKey = '';
                      if ($headline === 'top_product') {
                          if ($title === 'title1') $secKey = 'summer_specials';
                          else if ($title === 'title2') $secKey = 'check_this_out';
                          else if ($title === 'title3') $secKey = 'everyday_essentials';
                          else if ($title === 'title4') $secKey = 'ready_to_eat';
                          else if ($title === 'title5') $secKey = 'special_deals';
                          else if ($title === 'title6') $secKey = 'trending_picks';
                      } else if ($headline === 'top_subcategory') {
                          if ($title === 'title1') $secKey = 'best_discount';
                          else if ($title === 'title2') $secKey = 'grocery_kitchen';
                          else if ($title === 'title3') $secKey = 'fresh_vegetables';
                          else if ($title === 'title4') $secKey = 'fresh_fruits';
                          else if ($title === 'title5') $secKey = 'eat_today';
                          else if ($title === 'title6') $secKey = 'supper_deals';
                      } else if ($headline === 'new_finds') {
                          $secKey = 'discover_new_finds';
                      } else if ($headline === 'best_selling') {
                          $secKey = '';
                      }

                      if (!empty($secKey)) {
                          if ($header_subtitle !== null) {
                              mysqli_query($con, "UPDATE `home_section_headers` SET `title`='$header_title', `subtitle`='$header_subtitle' WHERE `section_key`='$secKey'");
                          } else {
                              mysqli_query($con, "UPDATE `home_section_headers` SET `title`='$header_title' WHERE `section_key`='$secKey'");
                          }
                      }

                      if ($updateRun) {
                          echo "success";
                      } else {
                          echo "error: " . mysqli_error($con);
                      }
                  }
                  
                  else if($type =='saveMainHeader'){
                      $header = mysqli_real_escape_string($con, $_POST['header']);
                      $main_header = mysqli_real_escape_string($con, $_POST['main_header']);
                      $main_subtitle = isset($_POST['main_subtitle']) ? mysqli_real_escape_string($con, $_POST['main_subtitle']) : null;
                     
                      $updateQuery = "UPDATE `main_header` SET `title`='$main_header' WHERE `header_type`='$header'";
                      $updateRun = mysqli_query($con, $updateQuery);
                      
                      // Also sync to home_section_headers
                      $secKey = '';
                      if ($header === 'best_selling') $secKey = 'best_selling';
                      else if ($header === 'suggestion') $secKey = 'recently_viewed';

                      if (!empty($secKey)) {
                          if ($main_subtitle !== null) {
                              mysqli_query($con, "UPDATE `home_section_headers` SET `title`='$main_header', `subtitle`='$main_subtitle' WHERE `section_key`='$secKey'");
                          } else {
                              mysqli_query($con, "UPDATE `home_section_headers` SET `title`='$main_header' WHERE `section_key`='$secKey'");
                          }
                      }

                      if ($updateRun) {
                          echo "success";
                      } else {
                          echo "error: " . mysqli_error($con);
                      }
                  }
             
             else if($type=='saveHeroBanner'){
            // $categoryName = mysqli_real_escape_string($con, $_POST['categoryName']);
            $category_id=$_POST['category_id'];
            $categoryImage=$_POST['image_base64'];
            $imageExtension=$_POST['image_ext'];
            $date=date("Y-m-d H:i:s");
           
            $img_nm = date('Ymdhis').".$imageExtension";
            $imgurlbase64 = $categoryImage;
            $imgurl = 'api/uploads/'.$img_nm;
            $image = base64_to_jpeg( $imgurlbase64 , 'uploads/'.$img_nm);
        
            $query ="INSERT INTO `hero_banner`( `under_category`, `image_path`) VALUES ('$category_id','$imgurl')";
            $run=mysqli_query($con,$query);
            if($run){
                echo "success";
            }else{
                echo "error";
            }

              }
              
                else if($type =='loadHeroBanner'){
        // $categoryid=$_POST['categoryid'];
                $query="SELECT a.id, a.image_path, a.under_category AS category_id, b.name
                FROM hero_banner AS a
                INNER JOIN category AS b ON a.under_category = b.id";  
            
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

                //  else if($type=='deleteHeroBanner'){
                // $id=$_POST['id'];
                // $query ="DELETE FROM `hero_banner` WHERE `id`='$id'";
                // $run=mysqli_query($con,$query);
                // if($run){
                //     echo "success";
                // }else{
                //     echo "error";
                // }
                //  }
                
            else if($type=='deleteHeroBanner'){
                $id = $_POST['id'];
            
                // Step 1: DB se image_path nikal lo
                $getImg = mysqli_query($con, "SELECT image_path FROM hero_banner WHERE id='$id'");
                if ($getImg && mysqli_num_rows($getImg) > 0) {
                    $row = mysqli_fetch_assoc($getImg);
                    $imgPath = $row['image_path']; // e.g. api/uploads/20250906032330.png
            
                    // Step 2: "api/" ko remove karo sirf file deletion ke liye
                    $filePath = __DIR__ . "/" . preg_replace('#^api/#', '', $imgPath); // uploads/20250906032330.png
            
                    // Step 3: Agar file exist karti hai to delete karo
                    if (file_exists($filePath)) {
                        unlink($filePath);
                    }
                }
            
                // Step 4: DB se row delete karo
                $query = "DELETE FROM hero_banner WHERE id='$id'";
                $run = mysqli_query($con, $query);
            
                if ($run) {
                    echo "success";
                } else {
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
                    $defaultTopics = json_encode([
                      [
                        "id" => "1",
                        "icon" => "cube-outline",
                        "title" => "Order Status & Tracking",
                        "subtitle" => "Track your live delivery or report missing items",
                        "message" => "Hello MTN Fresh Support! I need help with my recent order status."
                      ],
                      [
                        "id" => "2",
                        "icon" => "gift-outline",
                        "title" => "Custom Fruit Basket Order",
                        "subtitle" => "Corporate gifting & personalized fruit arrangements",
                        "message" => "Hello MTN Fresh! I would like to customize a premium gift basket."
                      ],
                      [
                        "id" => "3",
                        "icon" => "cash-refund",
                        "title" => "Refunds & Returns",
                        "subtitle" => "Instant resolution for damaged or unsatisfied items",
                        "message" => "Hello MTN Fresh! I would like to request assistance regarding a return/refund.",
                        "isMaterial" => true
                      ],
                      [
                        "id" => "4",
                        "icon" => "chatbubbles-outline",
                        "title" => "General Inquiries & Feedback",
                        "subtitle" => "Ask about product availability, suggestions or offers",
                        "message" => "Hello MTN Fresh! I have an inquiry regarding your products and delivery."
                      ]
                    ], JSON_UNESCAPED_SLASHES);
                    $escapedTopics = mysqli_real_escape_string($con, $defaultTopics);
                    $defaultHeroSub = "Direct line: +91 92627 09660 • Get superfast replies from our dedicated MTN Fresh care team within 2–5 minutes.";
                    $escapedHeroSub = mysqli_real_escape_string($con, $defaultHeroSub);
                    $defaultMsg = "Hello MTN Fresh! I would like to chat with customer support.";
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

                // Ensure columns exist in case table was created with older schema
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

                // Ensure columns exist in case table was created with older schema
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
                    $defaultFaqs = json_encode([
                        [
                            "id" => "1",
                            "q" => "How fast will my order arrive?",
                            "a" => "MTN Fresh delivers farm-fresh fruits, vegetables, and daily essentials quickly and safely right to your doorstep in active service zones."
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
                            "a" => "Refunds are credited instantly to your MTN Wallet or to your original payment mode within 2 hours."
                        ]
                    ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
                    $escapedFaqs = mysqli_real_escape_string($con, $defaultFaqs);

                    mysqli_query($con, "INSERT INTO `support_faqs_settings` (`id`, `phone_number`, `phone_raw`, `phone_timing`, `email_address`, `email_timing`, `faqs_json`, `store_address`, `social_facebook`, `social_instagram`, `social_twitter`, `social_youtube`, `social_whatsapp`) VALUES (1, '+91 92627 09660', '919262709660', '7 Days a Week (6 AM - 11 PM)', 'support@fresh.mtechnova.in', 'Avg response ~15 mins', '$escapedFaqs', 'MTN Fresh Hub, Kankarbagh Main Road, Patna, Bihar - 800020', 'https://facebook.com', 'https://instagram.com', 'https://twitter.com', 'https://youtube.com', '+91 92627 09660')");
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

            // =========================================================
            // Push Notification Admin: Broadcast Notification to Users
            // =========================================================
            else if ($type == 'sendMarketingPush') {
                @include_once __DIR__ . '/app/fcm_service.php';

                $title = strip_tags($_POST['title'] ?? $_POST['titlePush'] ?? '');
                $message = strip_tags($_POST['message'] ?? $_POST['body'] ?? '');

                if (empty($title) || empty($message)) {
                    echo json_encode(['success' => false, 'message' => 'Notification title and message are required.']);
                    exit();
                }

                $imageUrl = null;

                // Handle image upload from file input
                if (isset($_FILES['image']) && $_FILES['image']['error'] === UPLOAD_ERR_OK) {
                    $tmpFile = $_FILES['image']['tmp_name'];
                    $fileExt = strtolower(pathinfo($_FILES['image']['name'], PATHINFO_EXTENSION));
                    $allowed = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
                    if (in_array($fileExt, $allowed)) {
                        $uploadDir = __DIR__ . '/uploads/';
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
                }

                if (function_exists('sendMarketingBroadcastPush')) {
                    $result = sendMarketingBroadcastPush($title, $message, $imageUrl, $con);
                    echo json_encode($result);
                } else {
                    echo json_encode(['success' => false, 'message' => 'FCM push notification service not available.']);
                }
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

            // =========================================================
            // Firebase Config: Admin uploads Service Account + google-services.json
            // =========================================================
            else if ($type == 'saveFirebaseConfig') {
                $createTable = "CREATE TABLE IF NOT EXISTS `firebase_config` (
                    `id` INT AUTO_INCREMENT PRIMARY KEY,
                    `credentials_json` LONGTEXT NOT NULL,
                    `google_services_json` LONGTEXT NULL,
                    `project_id` VARCHAR(100) NULL,
                    `client_email` VARCHAR(255) NULL,
                    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";
                @mysqli_query($con, $createTable);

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
                if (($cred['type'] ?? '') !== 'service_account') {
                    echo json_encode(['success' => false, 'message' => 'File must be a Firebase Service Account JSON (type: service_account)']);
                    exit();
                }
                if (!empty($gsRaw)) {
                    $gs = json_decode($gsRaw, true);
                    if (!$gs || empty($gs['project_info']['project_id'])) {
                        echo json_encode(['success' => false, 'message' => 'Invalid google-services.json format']);
                        exit();
                    }
                    if ($gs['project_info']['project_id'] !== $cred['project_id']) {
                        echo json_encode(['success' => false, 'message' => "Project ID mismatch! Service Account: '{$cred['project_id']}' vs google-services.json: '{$gs['project_info']['project_id']}'. Both must be from the same Firebase project."]);
                        exit();
                    }
                }
                $projectId   = mysqli_real_escape_string($con, $cred['project_id']);
                $clientEmail = mysqli_real_escape_string($con, $cred['client_email']);
                $safeCredRaw = mysqli_real_escape_string($con, $credRaw);
                $safeGsRaw   = !empty($gsRaw) ? ("'" . mysqli_real_escape_string($con, $gsRaw) . "'") : "NULL";

                $existing = mysqli_query($con, "SELECT id FROM `firebase_config` LIMIT 1");
                if ($existing && mysqli_num_rows($existing) > 0) {
                    $erow = mysqli_fetch_assoc($existing);
                    $run = mysqli_query($con, "UPDATE `firebase_config` SET `credentials_json`='$safeCredRaw', `google_services_json`=$safeGsRaw, `project_id`='$projectId', `client_email`='$clientEmail', `updated_at`=NOW() WHERE `id`={$erow['id']}");
                } else {
                    $run = mysqli_query($con, "INSERT INTO `firebase_config` (`credentials_json`,`google_services_json`,`project_id`,`client_email`) VALUES ('$safeCredRaw',$safeGsRaw,'$projectId','$clientEmail')");
                }

                if ($run) {
                    // Backup to file so fcm_service.php file-fallback also works
                    @file_put_contents(__DIR__ . '/app/firebase_credentials.json', $credRaw);
                    echo json_encode(['success' => true, 'message' => 'Firebase configuration saved!', 'project_id' => $cred['project_id'], 'has_google_services' => !empty($gsRaw)]);
                } else {
                    echo json_encode(['success' => false, 'message' => 'DB save failed: ' . mysqli_error($con)]);
                }
                exit();
            }

            else if ($type == 'getFirebaseConfig') {
                @mysqli_query($con, "CREATE TABLE IF NOT EXISTS `firebase_config` (`id` INT AUTO_INCREMENT PRIMARY KEY, `credentials_json` LONGTEXT NOT NULL, `google_services_json` LONGTEXT NULL, `project_id` VARCHAR(100) NULL, `client_email` VARCHAR(255) NULL, `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
                $res = mysqli_query($con, "SELECT `project_id`, `client_email`, `updated_at`, (`google_services_json` IS NOT NULL AND `google_services_json` != '') AS has_google_services FROM `firebase_config` ORDER BY `id` DESC LIMIT 1");
                if ($res && $row = mysqli_fetch_assoc($res)) {
                    echo json_encode(['success' => true, 'configured' => true, 'project_id' => $row['project_id'], 'client_email' => $row['client_email'], 'has_google_services' => (bool)$row['has_google_services'], 'updated_at' => $row['updated_at']]);
                } else {
                    echo json_encode(['success' => true, 'configured' => false, 'message' => 'No Firebase config uploaded yet']);
                }
                exit();
            }

            else if ($type == 'getGoogleServicesJson') {
                $res = mysqli_query($con, "SELECT `google_services_json` FROM `firebase_config` WHERE `google_services_json` IS NOT NULL AND `google_services_json` != '' LIMIT 1");
                if ($res && $row = mysqli_fetch_assoc($res)) {
                    header('Content-Type: application/json');
                    header('Content-Disposition: attachment; filename="google-services.json"');
                    echo $row['google_services_json'];
                } else {
                    echo json_encode(['success' => false, 'message' => 'No google-services.json stored yet']);
                }
                exit();
            }

            // ==========================================
            // MY BASKET (CURATED PRE-MADE BASKETS) APIS
            // ==========================================
            if (!function_exists('normalize_basket_media_url')) {
                function normalize_basket_media_url($img, $baseUrl) {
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

            if (!function_exists('format_basket_row')) {
                function format_basket_row($row, $con, $baseUrl) {
                    $row['image'] = normalize_basket_media_url($row['image'] ?? '', $baseUrl);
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

                        $itemImg = normalize_basket_media_url($itemImg, $baseUrl);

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
                        $baskets[] = format_basket_row($row, $con, $baseUrl);
                    }
                }
                echo json_encode(['success' => true, 'data' => $baskets]);
                exit();
            }

            if ($type == 'fetch_all_baskets') {
                header('Content-Type: application/json');
                $protocol = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on') ? "https" : "http";
                $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
                $reqUri = $_SERVER['REQUEST_URI'] ?? '';
                $subPath = (strpos($reqUri, '/DBI-project/MTN_Fresh/') !== false || strpos($reqUri, '/DBI-project/MTN-Fresh/') !== false) ? '/DBI-project/MTN_Fresh/dashboard/' : '/dashboard/';
                $baseUrl = $protocol . '://' . $host . $subPath;

                $sql = "SELECT * FROM `baskets` ORDER BY `id` DESC";
                $result = mysqli_query($con, $sql);
                $baskets = [];
                if ($result) {
                    while ($row = mysqli_fetch_assoc($result)) {
                        $baskets[] = format_basket_row($row, $con, $baseUrl);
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
                    $row = format_basket_row($row, $con, $baseUrl);
                    echo json_encode(['success' => true, 'data' => $row]);
                } else {
                    echo json_encode(['success' => false, 'message' => 'Basket not found']);
                }
                exit();
            }

            if ($type == 'search_products_for_basket') {
                header('Content-Type: application/json');
                $q = mysqli_real_escape_string($con, trim($_POST['q'] ?? $_GET['q'] ?? ''));
                $cat = mysqli_real_escape_string($con, trim($_POST['category'] ?? $_GET['category'] ?? 'All'));

                $where = [];
                if (!empty($q)) {
                    $where[] = "p.`name` LIKE '%$q%'";
                }

                if (!empty($cat) && strtolower($cat) !== 'all') {
                    $catLower = strtolower($cat);
                    if (is_numeric($cat)) {
                        $where[] = "p.`under_category` = '$cat'";
                    } else if (strpos($catLower, 'vege') !== false || strpos($catLower, 'sabzi') !== false) {
                        $where[] = "(c.`name` LIKE '%vege%' OR p.`under_category` = '1')";
                    } else if (strpos($catLower, 'dry') !== false || strpos($catLower, 'nut') !== false) {
                        $where[] = "(c.`name` LIKE '%dry%' OR c.`name` LIKE '%nut%' OR p.`under_category` IN ('4', '6', '7', '9', '10'))";
                    } else if (strpos($catLower, 'fruit') !== false || strpos($catLower, 'berr') !== false) {
                        $where[] = "(c.`name` LIKE '%fruit%' OR p.`under_category` = '2')";
                    } else if (strpos($catLower, 'organic') !== false) {
                        $where[] = "(c.`name` LIKE '%organic%' OR p.`under_category` = '3')";
                    } else if (strpos($catLower, 'wedding') !== false || strpos($catLower, 'sagan') !== false || strpos($catLower, 'festival') !== false || strpos($catLower, 'puja') !== false) {
                        $where[] = "(p.`under_category` IN ('2', '4', '6', '7', '9', '10') OR c.`name` LIKE '%fruit%' OR c.`name` LIKE '%dry%')";
                    } else if (strpos($catLower, 'health') !== false || strpos($catLower, 'immunity') !== false || strpos($catLower, 'guest') !== false || strpos($catLower, 'family') !== false) {
                        $where[] = "(p.`under_category` IN ('1', '2', '3') OR c.`name` LIKE '%vege%' OR c.`name` LIKE '%fruit%')";
                    } else {
                        $where[] = "(c.`name` LIKE '%$cat%' OR c.`id` = '$cat' OR p.`under_category` = '$cat')";
                    }
                }

                $whereSql = count($where) > 0 ? "WHERE " . implode(" AND ", $where) : "";
                $limit = !empty($q) ? 40 : 80;
                $sql = "SELECT p.`p_id`, p.`name`, p.`image_path`, p.`quantity`, p.`unit`, p.`selling_price`, p.`mrp`, p.`under_category`, c.`name` as category_name 
                        FROM `product` p 
                        LEFT JOIN `category` c ON p.`under_category` = c.`id` 
                        $whereSql 
                        ORDER BY p.`name` ASC 
                        LIMIT $limit";

                $result = mysqli_query($con, $sql);
                $products = [];
                if ($result) {
                    $protocol = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on') ? "https" : "http";
                    $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
                    $reqUri = $_SERVER['REQUEST_URI'] ?? '';
                    $subPath = (strpos($reqUri, '/DBI-project/MTN_Fresh/') !== false || strpos($reqUri, '/DBI-project/MTN-Fresh/') !== false) ? '/DBI-project/MTN_Fresh/dashboard/' : '/dashboard/';
                    $baseUrl = $protocol . '://' . $host . $subPath;

                    while ($row = mysqli_fetch_assoc($result)) {
                        $imgPath = $row['image_path'] ?? '';
                        if (!empty($imgPath) && strpos($imgPath, 'http') !== 0) {
                            $imgPath = $baseUrl . ltrim($imgPath, '/');
                        }
                        $products[] = [
                            'p_id' => $row['p_id'],
                            'name' => $row['name'],
                            'image' => $imgPath,
                            'default_qty' => trim(($row['quantity'] ?? '') . ' ' . ($row['unit'] ?? '')),
                            'unit' => $row['unit'] ?? '',
                            'catalog_qty' => $row['quantity'] ?? '',
                            'selling_price' => (float)$row['selling_price'],
                            'mrp' => (float)$row['mrp'],
                            'category_name' => $row['category_name'] ?? 'General'
                        ];
                    }
                }
                echo json_encode(['success' => true, 'category' => $cat, 'data' => $products]);
                exit();
            }

            if ($type == 'add_basket') {
                header('Content-Type: application/json');
                $name = mysqli_real_escape_string($con, trim($_POST['name'] ?? ''));
                $occasion = mysqli_real_escape_string($con, trim($_POST['occasion'] ?? 'General'));
                $selling_price = (float)($_POST['selling_price'] ?? 0);
                $mrp = (float)($_POST['mrp'] ?? $selling_price);
                $weight = mysqli_real_escape_string($con, trim($_POST['weight'] ?? ''));
                $description = mysqli_real_escape_string($con, trim($_POST['description'] ?? ''));
                $allow_customization = isset($_POST['allow_customization']) && ($_POST['allow_customization'] === '1' || $_POST['allow_customization'] === 1 || $_POST['allow_customization'] === 'true') ? 1 : 0;
                
                $items = $_POST['items'] ?? [];
                if (is_string($items)) {
                    $decoded = json_decode($items, true);
                    $itemsArr = is_array($decoded) ? $decoded : [];
                } else {
                    $itemsArr = is_array($items) ? $items : [];
                }

                foreach ($itemsArr as &$it) {
                    if (is_string($it)) {
                        $it = ['name' => $it, 'quantity' => '1 pack', 'image' => '', 'p_id' => null];
                    }
                    if (empty($it['image']) && !empty($it['name'])) {
                        $cleanN = mysqli_real_escape_string($con, $it['name']);
                        $simpleN = mysqli_real_escape_string($con, trim(preg_replace('/\s*\(.*?\)\s*/', '', $it['name'])));
                        $pq = mysqli_query($con, "SELECT `image_path`, `p_id` FROM `product` WHERE `name` LIKE '%$cleanN%' OR `name` LIKE '%$simpleN%' LIMIT 1");
                        if ($pq && $prow = mysqli_fetch_assoc($pq)) {
                            $it['image'] = $prow['image_path'];
                            if (empty($it['p_id'])) $it['p_id'] = $prow['p_id'];
                        }
                    }
                }
                unset($it);
                $items_json = mysqli_real_escape_string($con, json_encode($itemsArr));

                $image = 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80';
                if (!empty($_POST['image_base64'])) {
                    $uploadDir = __DIR__ . '/uploads/';
                    if (!is_dir($uploadDir)) @mkdir($uploadDir, 0777, true);
                    $fileName = 'basket_' . date('YmdHis') . '_' . rand(1000, 9999) . '.jpg';
                    if (base64_to_jpeg($_POST['image_base64'], $uploadDir . $fileName)) {
                        $image = 'api/uploads/' . $fileName;
                    }
                } else if (isset($_FILES['image']) && $_FILES['image']['error'] === UPLOAD_ERR_OK) {
                    $tmpFile = $_FILES['image']['tmp_name'];
                    $fileExt = strtolower(pathinfo($_FILES['image']['name'], PATHINFO_EXTENSION));
                    $allowed = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
                    if (in_array($fileExt, $allowed)) {
                        $uploadDir = __DIR__ . '/uploads/';
                        if (!is_dir($uploadDir)) @mkdir($uploadDir, 0777, true);
                        $fileName = 'basket_' . date('YmdHis') . '_' . rand(1000, 9999) . '.' . $fileExt;
                        if (move_uploaded_file($tmpFile, $uploadDir . $fileName)) {
                            $image = 'api/uploads/' . $fileName;
                        }
                    }
                } else if (!empty($_POST['image'])) {
                    $cleanImg = preg_replace('#^https?://[^/]+/DBI-project/MTN_Fresh/dashboard/#', '', trim($_POST['image']));
                    $image = mysqli_real_escape_string($con, $cleanImg);
                }

                $sql = "INSERT INTO `baskets` (`name`, `occasion`, `selling_price`, `mrp`, `weight`, `image`, `description`, `items`, `status`, `allow_customization`) 
                        VALUES ('$name', '$occasion', $selling_price, $mrp, '$weight', '$image', '$description', '$items_json', 1, $allow_customization)";
                if (mysqli_query($con, $sql)) {
                    $new_id = mysqli_insert_id($con);
                    echo json_encode(['success' => true, 'message' => 'Basket created successfully', 'id' => $new_id]);
                } else {
                    echo json_encode(['success' => false, 'message' => mysqli_error($con)]);
                }
                exit();
            }

            if ($type == 'update_basket') {
                header('Content-Type: application/json');
                $id = (int)($_POST['id'] ?? 0);
                if (!$id) {
                    echo json_encode(['success' => false, 'message' => 'Invalid Basket ID']);
                    exit();
                }
                $name = mysqli_real_escape_string($con, trim($_POST['name'] ?? ''));
                $occasion = mysqli_real_escape_string($con, trim($_POST['occasion'] ?? 'General'));
                $selling_price = (float)($_POST['selling_price'] ?? 0);
                $mrp = (float)($_POST['mrp'] ?? $selling_price);
                $weight = mysqli_real_escape_string($con, trim($_POST['weight'] ?? ''));
                $description = mysqli_real_escape_string($con, trim($_POST['description'] ?? ''));

                $update_fields = [
                    "`name` = '$name'",
                    "`occasion` = '$occasion'",
                    "`selling_price` = $selling_price",
                    "`mrp` = $mrp",
                    "`weight` = '$weight'",
                    "`description` = '$description'"
                ];

                if (isset($_POST['allow_customization'])) {
                    $allow_cust = ($_POST['allow_customization'] === '1' || $_POST['allow_customization'] === 1 || $_POST['allow_customization'] === 'true') ? 1 : 0;
                    $update_fields[] = "`allow_customization` = $allow_cust";
                }

                if (isset($_POST['items'])) {
                    $items = $_POST['items'];
                    if (is_string($items)) {
                        $decoded = json_decode($items, true);
                        $itemsArr = is_array($decoded) ? $decoded : [];
                    } else {
                        $itemsArr = is_array($items) ? $items : [];
                    }

                    foreach ($itemsArr as &$it) {
                        if (is_string($it)) {
                            $it = ['name' => $it, 'quantity' => '1 pack', 'image' => '', 'p_id' => null];
                        }
                        if (empty($it['image']) && !empty($it['name'])) {
                            $cleanN = mysqli_real_escape_string($con, $it['name']);
                            $simpleN = mysqli_real_escape_string($con, trim(preg_replace('/\s*\(.*?\)\s*/', '', $it['name'])));
                            $pq = mysqli_query($con, "SELECT `image_path`, `p_id` FROM `product` WHERE `name` LIKE '%$cleanN%' OR `name` LIKE '%$simpleN%' LIMIT 1");
                            if ($pq && $prow = mysqli_fetch_assoc($pq)) {
                                $it['image'] = $prow['image_path'];
                                if (empty($it['p_id'])) $it['p_id'] = $prow['p_id'];
                            }
                        }
                    }
                    unset($it);
                    $items_json = mysqli_real_escape_string($con, json_encode($itemsArr));
                    $update_fields[] = "`items` = '$items_json'";
                }

                if (!empty($_POST['image_base64'])) {
                    $uploadDir = __DIR__ . '/uploads/';
                    if (!is_dir($uploadDir)) @mkdir($uploadDir, 0777, true);
                    $fileName = 'basket_' . date('YmdHis') . '_' . rand(1000, 9999) . '.jpg';
                    if (base64_to_jpeg($_POST['image_base64'], $uploadDir . $fileName)) {
                        $img_url = 'api/uploads/' . $fileName;
                        $update_fields[] = "`image` = '$img_url'";
                    }
                } else if (isset($_FILES['image']) && $_FILES['image']['error'] === UPLOAD_ERR_OK) {
                    $tmpFile = $_FILES['image']['tmp_name'];
                    $fileExt = strtolower(pathinfo($_FILES['image']['name'], PATHINFO_EXTENSION));
                    $allowed = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
                    if (in_array($fileExt, $allowed)) {
                        $uploadDir = __DIR__ . '/uploads/';
                        if (!is_dir($uploadDir)) @mkdir($uploadDir, 0777, true);
                        $fileName = 'basket_' . date('YmdHis') . '_' . rand(1000, 9999) . '.' . $fileExt;
                        if (move_uploaded_file($tmpFile, $uploadDir . $fileName)) {
                            $img_url = 'api/uploads/' . $fileName;
                            $update_fields[] = "`image` = '$img_url'";
                        }
                    }
                } else if (!empty($_POST['image'])) {
                    $cleanImg = preg_replace('#^https?://[^/]+/DBI-project/MTN_Fresh/dashboard/#', '', trim($_POST['image']));
                    $img_url = mysqli_real_escape_string($con, $cleanImg);
                    $update_fields[] = "`image` = '$img_url'";
                }

                $sql = "UPDATE `baskets` SET " . implode(', ', $update_fields) . " WHERE `id` = $id";
                if (mysqli_query($con, $sql)) {
                    echo json_encode(['success' => true, 'message' => 'Basket updated successfully']);
                } else {
                    echo json_encode(['success' => false, 'message' => mysqli_error($con)]);
                }
                exit();
            }

            if ($type == 'toggle_basket_status') {
                header('Content-Type: application/json');
                $id = (int)($_POST['id'] ?? 0);
                $status = isset($_POST['status']) && ($_POST['status'] === 'true' || $_POST['status'] === true || $_POST['status'] == 1) ? 1 : 0;
                $sql = "UPDATE `baskets` SET `status` = $status WHERE `id` = $id";
                if (mysqli_query($con, $sql)) {
                    echo json_encode(['success' => true, 'message' => 'Basket status updated', 'status' => $status]);
                } else {
                    echo json_encode(['success' => false, 'message' => mysqli_error($con)]);
                }
                exit();
            }

            if ($type == 'toggle_basket_customization') {
                header('Content-Type: application/json');
                $id = (int)($_POST['id'] ?? 0);
                $allow = isset($_POST['allow_customization']) && ($_POST['allow_customization'] === 'true' || $_POST['allow_customization'] === true || $_POST['allow_customization'] == 1) ? 1 : 0;
                $sql = "UPDATE `baskets` SET `allow_customization` = $allow WHERE `id` = $id";
                if (mysqli_query($con, $sql)) {
                    echo json_encode(['success' => true, 'message' => 'Basket customization permission updated', 'allow_customization' => $allow]);
                } else {
                    echo json_encode(['success' => false, 'message' => mysqli_error($con)]);
                }
                exit();
            }

            if ($type == 'delete_basket') {
                header('Content-Type: application/json');
                $id = (int)($_POST['id'] ?? 0);
                $sql = "DELETE FROM `baskets` WHERE `id` = $id";
                if (mysqli_query($con, $sql)) {
                    echo json_encode(['success' => true, 'message' => 'Basket deleted successfully']);
                } else {
                    echo json_encode(['success' => false, 'message' => mysqli_error($con)]);
                }
                exit();
            }

            // ==========================================
            // CLIENT CONFIG & ADMIN WISHLIST MANAGEMENT
            // ==========================================
            if ($type == 'getClientConfig') {
                header('Content-Type: application/json');
                $slug = fm_resolve_client_slug();
                $defaultAppName = ($slug === 'fruitmandi') ? 'Fruit Mandi' : 'MTN Fresh';
                $appName = function_exists('getAppEnv') ? getAppEnv('APP_NAME', $defaultAppName) : $defaultAppName;
                echo json_encode([
                    'status' => 'success',
                    'client_slug' => $slug,
                    'app_name' => (string)$appName,
                ]);
                exit();
            }

            if ($type == 'loadAdminWishlist') {
                header('Content-Type: application/json');
                mysqli_query($con, "CREATE TABLE IF NOT EXISTS `wishlist` (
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
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

                $sql = "SELECT w.*, 
                               u.full_name AS customer_name, 
                               u.mobile AS customer_mobile, 
                               u.email AS customer_email,
                               p.mrp AS live_mrp,
                               p.selling_price AS live_selling_price,
                               p.image_path AS live_image_path
                        FROM `wishlist` w
                        LEFT JOIN `user` u ON (
                            w.user_id = CAST(u.user_id AS CHAR)
                            OR w.user_id = u.mobile
                            OR (LENGTH(u.mobile) >= 10 AND RIGHT(REPLACE(w.user_id, '+', ''), 10) = RIGHT(REPLACE(u.mobile, '+', ''), 10))
                        )
                        LEFT JOIN `product` p ON w.product_id = CAST(p.p_id AS CHAR)
                        ORDER BY w.id DESC";

                $run = mysqli_query($con, $sql);
                $items = [];
                $uniqueUsers = [];
                $productCounts = [];

                if ($run) {
                    while ($row = mysqli_fetch_assoc($run)) {
                        $items[] = $row;
                        $uKey = trim((string)($row['user_id'] ?? ''));
                        if ($uKey !== '') {
                            $uniqueUsers[$uKey] = true;
                        }
                        $pid = trim((string)($row['product_id'] ?? ''));
                        $pName = trim((string)($row['product_name'] ?? 'Product'));
                        if ($pid !== '') {
                            if (!isset($productCounts[$pid])) {
                                $productCounts[$pid] = [
                                    'product_id' => $pid,
                                    'product_name' => $pName,
                                    'image' => $row['live_image_path'] ?: $row['image'],
                                    'count' => 0,
                                ];
                            }
                            $productCounts[$pid]['count']++;
                        }
                    }
                }

                usort($productCounts, function ($a, $b) {
                    return $b['count'] <=> $a['count'];
                });
                $topProducts = array_slice($productCounts, 0, 5);

                echo json_encode([
                    'status' => 'success',
                    'items' => $items,
                    'stats' => [
                        'total_entries' => count($items),
                        'unique_users' => count($uniqueUsers),
                        'unique_products' => count($productCounts),
                        'top_product_name' => !empty($topProducts) ? $topProducts[0]['product_name'] : '—',
                        'top_product_count' => !empty($topProducts) ? $topProducts[0]['count'] : 0,
                    ],
                    'top_products' => $topProducts,
                ]);
                exit();
            }

            if ($type == 'deleteAdminWishlist') {
                header('Content-Type: application/json');
                $id = (int)($_POST['id'] ?? 0);
                if ($id <= 0) {
                    echo json_encode(['status' => 'error', 'message' => 'Invalid wishlist ID']);
                    exit();
                }
                if (mysqli_query($con, "DELETE FROM `wishlist` WHERE `id` = $id")) {
                    echo json_encode(['status' => 'success', 'message' => 'Wishlist item removed']);
                } else {
                    echo json_encode(['status' => 'error', 'message' => mysqli_error($con)]);
                }
                exit();
            }

            if ($type == 'getReferralSettings') {
                header('Content-Type: application/json');
                fm_ensure_wallet_and_referral_tables($con);
                $res = mysqli_query($con, "SELECT `referrer_reward`, `referee_discount`, `invite_title`, `invite_subtitle` FROM `referral_settings` WHERE `id` = 1 LIMIT 1");
                if ($res && mysqli_num_rows($res) > 0) {
                    $row = mysqli_fetch_assoc($res);
                    echo json_encode([
                        'status' => 'success',
                        'referrer_reward' => (float)$row['referrer_reward'],
                        'referee_discount' => (float)$row['referee_discount'],
                        'invite_title' => (string)($row['invite_title'] ?? ''),
                        'invite_subtitle' => (string)($row['invite_subtitle'] ?? ''),
                    ]);
                } else {
                    mysqli_query($con, "INSERT IGNORE INTO `referral_settings`(`id`, `referrer_reward`, `referee_discount`, `invite_title`, `invite_subtitle`) VALUES (1, 150.00, 100.00, '', '')");
                    echo json_encode([
                        'status' => 'success',
                        'referrer_reward' => 150,
                        'referee_discount' => 100,
                        'invite_title' => '',
                        'invite_subtitle' => '',
                    ]);
                }
                exit();
            }

            if ($type == 'saveReferralSettings') {
                header('Content-Type: application/json');
                if (!fm_is_fruitmandi_client()) {
                    echo json_encode(['status' => 'error', 'message' => 'Only available for Fruit Mandi']);
                    exit();
                }
                fm_ensure_wallet_and_referral_tables($con);
                $referrerReward = max(0, floatval($_POST['referrer_reward'] ?? 150));
                $refereeDiscount = max(0, floatval($_POST['referee_discount'] ?? 100));
                $inviteTitle = mysqli_real_escape_string($con, strip_tags(trim($_POST['invite_title'] ?? '')));
                $inviteSubtitle = mysqli_real_escape_string($con, strip_tags(trim($_POST['invite_subtitle'] ?? '')));
                $now = date('Y-m-d H:i:s');
                $sql = "INSERT INTO `referral_settings`(`id`, `referrer_reward`, `referee_discount`, `invite_title`, `invite_subtitle`, `updated_at`)
                        VALUES (1, $referrerReward, $refereeDiscount, '$inviteTitle', '$inviteSubtitle', '$now')
                        ON DUPLICATE KEY UPDATE `referrer_reward` = $referrerReward, `referee_discount` = $refereeDiscount, `invite_title` = '$inviteTitle', `invite_subtitle` = '$inviteSubtitle', `updated_at` = '$now'";
                if (mysqli_query($con, $sql)) {
                    echo json_encode([
                        'status' => 'success',
                        'referrer_reward' => $referrerReward,
                        'referee_discount' => $refereeDiscount,
                        'invite_title' => stripslashes($inviteTitle),
                        'invite_subtitle' => stripslashes($inviteSubtitle),
                    ]);
                } else {
                    echo json_encode(['status' => 'error', 'message' => mysqli_error($con)]);
                }
                exit();
            }

?>