<?php
date_default_timezone_set("Asia/Kolkata");
header("Access-Control-Allow-Origin:*"); 

// Echo your API key
// echo "AIzaSyDJKoiS9DfTuOqzN7WQo3l9zXCjuVICz-o"; // Replace with your actual key
$apiKey = 'AIzaSyDJKoiS9DfTuOqzN7WQo3l9zXCjuVICz-o';  

echo json_encode([
    'success' => true,
    'key' => $apiKey
]);

?>