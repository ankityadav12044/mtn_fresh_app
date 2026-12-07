-- MySQL dump 10.13  Distrib 8.0.35, for Linux (x86_64)
--
-- Host: localhost    Database: fresh_mtnfresh
-- ------------------------------------------------------
-- Server version	8.0.35

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `admin`
--

DROP TABLE IF EXISTS `admin`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `admin` (
  `id` int NOT NULL AUTO_INCREMENT,
  `username` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admin`
--

LOCK TABLES `admin` WRITE;
/*!40000 ALTER TABLE `admin` DISABLE KEYS */;
INSERT INTO `admin` VALUES (1,'admin','admin123@');
/*!40000 ALTER TABLE `admin` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `assigned_delivery_man`
--

DROP TABLE IF EXISTS `assigned_delivery_man`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `assigned_delivery_man` (
  `id` int NOT NULL AUTO_INCREMENT,
  `driver_id` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `order_id` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `date` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `time` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `assigned_delivery_man`
--

LOCK TABLES `assigned_delivery_man` WRITE;
/*!40000 ALTER TABLE `assigned_delivery_man` DISABLE KEYS */;
INSERT INTO `assigned_delivery_man` VALUES (1,'4','1','',''),(3,'0','8','2026-10-04','23:42'),(4,'0','17','2026-10-07','12:00'),(5,'0','23','','15:06'),(6,'0','24','2026-10-10','17:50');
/*!40000 ALTER TABLE `assigned_delivery_man` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `banner`
--

DROP TABLE IF EXISTS `banner`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `banner` (
  `b_id` int NOT NULL AUTO_INCREMENT,
  `type` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `img_path` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `device` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `under_category` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `uder_subcategory` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `date` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`b_id`)
) ENGINE=InnoDB AUTO_INCREMENT=118 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `banner`
--

LOCK TABLES `banner` WRITE;
/*!40000 ALTER TABLE `banner` DISABLE KEYS */;
INSERT INTO `banner` VALUES (60,'website_bannner','api/uploads/20250717011652.webp','mobile','1','','false','2025-07-17 13:16:52'),(64,'last','api/uploads/20250824042613.png','mobile','','','true','2025-08-24 16:26:13'),(83,'main','api/uploads/20250930060628.webp','mobile','1','','false','2025-09-30 18:06:28'),(84,'main','api/uploads/20250930060832.webp','mobile','2','','false','2025-09-30 18:08:32'),(85,'main','api/uploads/20250930060946.webp','mobile','2','','true','2025-09-30 18:09:46'),(86,'upper','api/uploads/20251001010741.webp','mobile','','5','true','2025-10-01 01:07:41'),(88,'mid','api/uploads/20251007071458.webp','mobile','','9','true','2025-10-07 07:14:58'),(89,'mid','api/uploads/20251007071516.webp','mobile','','10','true','2025-10-07 07:15:16'),(90,'mid','api/uploads/20251007071533.webp','mobile','','7','true','2025-10-07 07:15:33'),(91,'lower','api/uploads/20251007072146.webp','mobile','','5','true','2025-10-07 07:21:46'),(92,'lower','api/uploads/20251007072836.webp','mobile','','5','true','2025-10-07 07:28:36'),(93,'lower','api/uploads/20251007073926.webp','mobile','','6','true','2025-10-07 07:39:26'),(94,'main','api/uploads/20260826054003.jpeg','mobile','2','','true','2026-08-26 17:40:03'),(107,'website_bannner','api/uploads/20261012070908.jpg','mobile','1','','false','2026-10-12 19:09:08'),(115,'main','api/uploads/20261025011313.jpg','mobile','1','','true','2026-10-25 13:13:13'),(116,'website_bannner','api/uploads/20261028064833.jpg','mobile','1','','true','2026-10-28 18:48:33'),(117,'website_bannner','api/uploads/20261028064916.jpg','mobile','1','','true','2026-10-28 18:49:16');
/*!40000 ALTER TABLE `banner` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `baskets`
--

DROP TABLE IF EXISTS `baskets`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `baskets` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `occasion` varchar(100) DEFAULT 'General',
  `selling_price` decimal(10,2) NOT NULL,
  `mrp` decimal(10,2) NOT NULL,
  `weight` varchar(100) DEFAULT '',
  `image` text,
  `description` text,
  `items` longtext,
  `status` tinyint(1) DEFAULT '1',
  `allow_customization` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `baskets`
--

LOCK TABLES `baskets` WRITE;
/*!40000 ALTER TABLE `baskets` DISABLE KEYS */;
INSERT INTO `baskets` VALUES (1,'Daily Kitchen Essentials Veggie Basket','Daily Vegetables',199.00,260.00,'3.5 kg Box','api/uploads/daily_veggie_basket.jpg','','[{\"name\":\"Farm Fresh Potatoes (Aalu)\",\"quantity\":\"1 kg\",\"price\":30,\"image\":\"api\\/uploads\\/20250930012142.webp\",\"p_id\":\"11\"},{\"name\":\"Nashik Red Onions (Pyaaz)\",\"quantity\":\"1 kg\",\"price\":45,\"image\":\"api\\/uploads\\/20250930013130.webp\",\"p_id\":\"12\"},{\"name\":\"Ripe Hybrid Tomatoes (Tamatar)\",\"quantity\":\"1 kg\",\"price\":40,\"image\":\"api\\/uploads\\/20250930054112.webp\"},{\"name\":\"Fresh Green Chillies (Hari Mirch)\",\"quantity\":\"100 g\",\"price\":15,\"image\":\"api\\/uploads\\/20250930012142.webp\"},{\"name\":\"Pahadi Fresh Ginger (Adrak)\",\"quantity\":\"100 g\",\"price\":20,\"image\":\"api\\/uploads\\/20250930013537.webp\",\"p_id\":\"14\"},{\"name\":\"Fragrant Green Coriander (Dhaniya)\",\"quantity\":\"1 bunch\",\"price\":15,\"image\":\"api\\/uploads\\/20261003032356.jpg\",\"p_id\":\"82\"},{\"name\":\"Juicy Fresh Lemons (Nimbu)\",\"quantity\":\"4 pcs\",\"price\":20,\"image\":\"api\\/uploads\\/20250930042246.webp\",\"p_id\":\"44\"}]',1,1,'2026-10-18 16:34:52','2026-10-22 06:04:20'),(2,'Weekly Family Green Super Basket','Daily Vegetables',449.00,599.00,'6.5 kg Box','api/uploads/daily_veggie_basket.jpg','Comprehensive weekly supply of green and seasonal vegetables for a family of 4-5 members.','[{\"name\":\"Crisp Cauliflower (Phool Gobhi)\",\"quantity\":\"1 pc (700g)\",\"price\":45},{\"name\":\"Tender Lady Finger (Bhindi)\",\"quantity\":\"500 g\",\"price\":40},{\"name\":\"Green Bell Pepper (Shimla Mirch)\",\"quantity\":\"500 g\",\"price\":45,\"image\":\"api\\/uploads\\/20250930010103.webp\"},{\"name\":\"Farm Green Peas (Matar)\",\"quantity\":\"500 g\",\"price\":50,\"image\":\"api\\/uploads\\/20250930022130.webp\",\"p_id\":\"31\"},{\"name\":\"Tender Fresh Spinach (Palak)\",\"quantity\":\"250 g\",\"price\":25,\"image\":\"api\\/uploads\\/20250930120809.webp\",\"p_id\":\"1\"},{\"name\":\"Farm Red Carrots (Gajar)\",\"quantity\":\"500 g\",\"price\":35,\"image\":\"api\\/uploads\\/20250930013704.webp\",\"p_id\":\"15\"},{\"name\":\"Round Purple Brinjal (Gol Baingan)\",\"quantity\":\"500 g\",\"price\":30},{\"name\":\"Fresh Sweet Corn\",\"quantity\":\"2 pcs\",\"price\":40,\"image\":\"api\\/uploads\\/20250930012142.webp\"},{\"name\":\"Potatoes & Onions Pack\",\"quantity\":\"2 kg\",\"price\":75,\"image\":\"api\\/uploads\\/20250930012142.webp\",\"p_id\":\"11\"}]',1,0,'2026-10-18 16:34:52','2026-10-22 06:04:20'),(3,'Royal Daily Fresh Fruit Basket','Fresh Farm Fruits',389.00,499.00,'4.2 kg Basket','api/uploads/festive_shagun_hamper.jpg','Juicy, sweet, naturally ripened vitamin-rich fruits for daily breakfast and healthy snacking.','[{\"name\":\"Kashmiri Shimla Royal Apples\",\"quantity\":\"1 kg (4-5 pcs)\",\"price\":120,\"image\":\"api\\/uploads\\/20250930072052.webp\",\"p_id\":\"71\"},{\"name\":\"Robusta Golden Bananas\",\"quantity\":\"1 Dozen (12 pcs)\",\"price\":60,\"image\":\"api\\/uploads\\/20250930050222.webp\"},{\"name\":\"Nagpur Sweet Oranges (Santra)\",\"quantity\":\"1 kg\",\"price\":85,\"image\":\"api\\/uploads\\/20250930041747.webp\"},{\"name\":\"Sweet Taiwan Papaya (Papita)\",\"quantity\":\"1 pc (1.2 kg)\",\"price\":65,\"image\":\"api\\/uploads\\/20250930051335.webp\",\"p_id\":\"56\"},{\"name\":\"Kandhari Sweet Pomegranate (Anar)\",\"quantity\":\"500 g (2 pcs)\",\"price\":90,\"image\":\"api\\/uploads\\/20260928020226.webp\",\"p_id\":\"78\"}]',1,1,'2026-10-18 16:34:52','2026-10-22 06:04:20'),(4,'Immunity Booster & Exotic Hamper','Health & Immunity',699.00,899.00,'2.8 kg Gourmet Box','https://images.unsplash.com/photo-1509358271058-acd22cc93898?auto=format&fit=crop&w=600&q=80','Antioxidant-dense power basket with imported fruits, berries, and superfoods recommended by nutritionists.','[{\"name\":\"Zespri Green Kiwi\",\"quantity\":\"3 pcs pack\",\"price\":120},{\"name\":\"Peruvian Hass Avocado\",\"quantity\":\"1 pc\",\"price\":160},{\"name\":\"Pink Dragonfruit\",\"quantity\":\"1 pc (350g)\",\"price\":110},{\"name\":\"Fresh Blueberries Box\",\"quantity\":\"125 g\",\"price\":190,\"image\":\"api\\/uploads\\/20250930012142.webp\"},{\"name\":\"Red Globe Seedless Grapes\",\"quantity\":\"500 g\",\"price\":80,\"image\":\"api\\/uploads\\/20250930025255.webp\"},{\"name\":\"Sweet Valencia Mosambi\",\"quantity\":\"1 kg\",\"price\":80,\"image\":\"api\\/uploads\\/20250930041955.webp\",\"p_id\":\"43\"}]',1,0,'2026-10-18 16:34:52','2026-10-22 06:04:20'),(5,'Wedding & Festive Shagun Fruit Hamper','Festivals & Puja',1299.00,1699.00,'6.0 kg Handcrafted Basket','api/uploads/festive_shagun_hamper.jpg','Luxurious decorative cane basket with ribbon wrapping and premium hand-selected fruits for auspicious celebrations.','[{\"name\":\"Royal Delicious Apples\",\"quantity\":\"1.5 kg\",\"image\":\"api\\/uploads\\/20250930055103.webp\",\"p_id\":\"69\"},{\"name\":\"Premium Kandhari Anar\",\"quantity\":\"1 kg\",\"image\":\"api\\/uploads\\/20260928020226.webp\",\"p_id\":\"78\"},{\"name\":\"Imported Nagpur Sweet Malta\",\"quantity\":\"1 kg\",\"image\":\"api\\/uploads\\/20250930042713.webp\"},{\"name\":\"Fresh Green Coconut (Nariyal)\",\"quantity\":\"1 pc\",\"image\":\"api\\/uploads\\/20250930012142.webp\"},{\"name\":\"Sweet Queen Pineapple (Ananas)\",\"quantity\":\"1 pc\",\"image\":\"api\\/uploads\\/20250930050222.webp\",\"p_id\":\"53\"},{\"name\":\"Crisp Imported Pears (Nashpati)\",\"quantity\":\"1 kg\",\"image\":\"api\\/uploads\\/20250930073246.webp\",\"p_id\":\"75\"},{\"name\":\"Premium Dry Fruits Pack (Almonds & Cashews)\",\"quantity\":\"200 g\",\"image\":\"api\\/uploads\\/20250930042713.webp\",\"p_id\":\"45\"}]',1,1,'2026-10-18 16:34:52','2026-10-22 06:04:20'),(6,'sagan','Fresh Farm Fruits',899.00,950.00,'8 kg','http://localhost/DBI-project/MTN_Fresh/dashboard/api/uploads/basket_20261022111231_6416.webp','this is sagan weeding function fruits','[{\"name\":\"test\",\"quantity\":\"1 kg\",\"image\":\"http:\\/\\/localhost\\/DBI-project\\/MTN_Fresh\\/dashboard\\/api\\/uploads\\/20260511034050.webp\",\"p_id\":null},{\"name\":\"Banana Robusta\",\"quantity\":\"6 piece\",\"image\":\"http:\\/\\/localhost\\/DBI-project\\/MTN_Fresh\\/dashboard\\/api\\/uploads\\/20250930050222.webp\",\"p_id\":null},{\"name\":\"Papaya\",\"quantity\":\"1 piece\",\"image\":\"http:\\/\\/localhost\\/DBI-project\\/MTN_Fresh\\/dashboard\\/api\\/uploads\\/20250930051335.webp\",\"p_id\":null},{\"name\":\"Guava\",\"quantity\":\"500 gm\",\"image\":\"http:\\/\\/localhost\\/DBI-project\\/MTN_Fresh\\/dashboard\\/api\\/uploads\\/20250930052130.webp\",\"p_id\":null},{\"name\":\"Watermelon - Striped, Large, 1 pc 3 kg - 5 kg\",\"quantity\":\"1 pieces\",\"image\":\"http:\\/\\/localhost\\/DBI-project\\/MTN_Fresh\\/dashboard\\/api\\/uploads\\/20250930054112.webp\",\"p_id\":null}]',1,0,'2026-10-22 05:42:31','2026-10-22 07:17:04'),(7,'dry fruits packet','DRY FRUITS',750.00,850.00,'2.25 kg Box','http://localhost/DBI-project/MTN_Fresh/dashboard/api/uploads/basket_20261022162914_9708.jpg','best organic dry fruits','[{\"name\":\"Almonds (Badam): Rich in vitamin E, protein, and magnesium for brain and skin health\",\"quantity\":\"2 kg\",\"image\":\"http:\\/\\/localhost\\/DBI-project\\/MTN_Fresh\\/dashboard\\/api\\/uploads\\/20260928035506.png\",\"p_id\":\"81\"},{\"name\":\"Cashew W-240\",\"quantity\":\"250 gm\",\"image\":\"http:\\/\\/localhost\\/DBI-project\\/MTN_Fresh\\/dashboard\\/api\\/uploads\\/20261005052824.jpg\",\"p_id\":\"83\"}]',1,0,'2026-10-22 10:56:56','2026-10-22 10:59:14');
/*!40000 ALTER TABLE `baskets` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `billing_address`
--

DROP TABLE IF EXISTS `billing_address`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `billing_address` (
  `id` int NOT NULL AUTO_INCREMENT,
  `address` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone_number` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `gst_number` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `billing_address`
--

LOCK TABLES `billing_address` WRITE;
/*!40000 ALTER TABLE `billing_address` DISABLE KEYS */;
INSERT INTO `billing_address` VALUES (1,'Khasra no 73 Kunda partapur meerut 250103','9927991498','');
/*!40000 ALTER TABLE `billing_address` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `brands`
--

DROP TABLE IF EXISTS `brands`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `brands` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `logo_path` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `product_path` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `date` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `brands`
--

LOCK TABLES `brands` WRITE;
/*!40000 ALTER TABLE `brands` DISABLE KEYS */;
/*!40000 ALTER TABLE `brands` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cart`
--

DROP TABLE IF EXISTS `cart`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cart` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `idfr` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `p_id` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `vid` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `image_path` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `quantity` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `unit` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `nop` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `purchase_price` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `selling_price` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `mrp` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `isvarient` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `product_type` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `bundle_items` text COLLATE utf8mb4_unicode_ci,
  `status` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `date` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=137 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cart`
--

LOCK TABLES `cart` WRITE;
/*!40000 ALTER TABLE `cart` DISABLE KEYS */;
INSERT INTO `cart` VALUES (1,'9927991498','1790225055483','43','','Mosambi','api/uploads/20250930041955.webp','1','kg','1','35','48','65','false','',NULL,'false','2026-09-24 10:14:15'),(2,'9927991498','1790235363434','65','','Watermelon - Striped, Large, 1 pc 3 kg - 5 kg','api/uploads/20250930054112.webp','1','pieces','1','70','110','175','false','',NULL,'false','2026-09-24 13:06:03'),(3,'9927991498','1790256692000','71','','Apple Shimla','api/uploads/20250930072052.webp','4','piece','1','150','165','180','false','',NULL,'false','2026-09-24 19:01:32'),(4,'9927991498','1790256692000','43','','Mosambi','api/uploads/20250930041955.webp','1','kg','1','35','48','65','false','',NULL,'false','2026-09-25 08:21:49'),(5,'9876543210','','76','','test','api/uploads/20260511034050.webp','1','kg','3','123','199','200','','pos',NULL,'true','2026-09-26 11:04:51'),(6,'9876543210','','74','','Fuji, Regular, 4 pcs Approx .550 g - 650 g','api/uploads/20250930072931.webp','4','piece','1','160','194','230','','pos',NULL,'true','2026-09-26 11:04:51'),(7,'9876543210','','72','','Apple Granny Smith','api/uploads/20250930072346.webp','2','piece','1','90','112','134','','pos',NULL,'true','2026-09-26 11:04:51'),(8,'9876543210','','71','','Apple Shimla','api/uploads/20250930072052.webp','4','piece','1','150','165','180','','pos',NULL,'true','2026-09-26 11:04:51'),(9,'5','TEST_ORDER_002','1','','Fresh Shimla Apple','https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6','500g','g','1','80','119','160','false','',NULL,'false','2026-09-30 18:05:08'),(10,'5','DBI-99123','1','','Fresh Farm Tomatoes','https://images.unsplash.com/photo-1592924357228-91a4daadcfea','1 kg','unit','2','28','40','50','false','regular',NULL,'false','2026-09-30 18:07:39'),(11,'5','DBI-99123','2','','Fresh Spinach (Palak)','https://images.unsplash.com/photo-1576045057995-568f588f82fb','250 g','unit','1','14','20','30','false','regular',NULL,'false','2026-09-30 18:07:39'),(12,'8','DBI-40412','82_v5','','Coriander Bunch (Dhaniya Patta)','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20261003032356.jpg','200 gm','unit','1','61.6','88','120','false','regular',NULL,'false','2026-10-03 16:20:16'),(13,'8','DBI-85941','82','','Coriander Bunch (Dhaniya Patta)','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20261003032356.jpg','100 gm','unit','1','30.8','44','56','false','regular',NULL,'false','2026-10-03 16:24:42'),(14,'8','DBI-85941','rec2','','Green Kiwi (Imported Pack)','https://images.unsplash.com/photo-1585059895524-72359e06133a?auto=format&fit=crop&w=300&q=80','3 pcs pack','unit','1','69.3','99','130','false','regular',NULL,'false','2026-10-03 16:24:42'),(15,'8','DBI-85941','rec1','','Fresh Nagpur Oranges (Santra)','https://images.unsplash.com/photo-1582979512210-99b6a53386f9?auto=format&fit=crop&w=300&q=80','1 kg','unit','1','59.5','85','110','false','regular',NULL,'false','2026-10-03 16:24:42'),(16,'8','DBI-85941','rec3','','Fresh Mint Leaves (Pudina)','https://images.unsplash.com/photo-1628556270448-4d4e4148e1b1?auto=format&fit=crop&w=300&q=80','100 g','unit','1','10.5','15','20','false','regular',NULL,'false','2026-10-03 16:24:42'),(17,'6','DBI-53437','1','','Spinach - Cleaned, without roots','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930120809.webp','500 gm','unit','1','24.5','35','40','false','regular',NULL,'false','2026-10-04 12:42:17'),(31,'8','active_cart','82','0','Coriander Bunch (Dhaniya Patta)','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20261003032356.jpg','100 gm','100 gm','6','44','44','56','false','',NULL,'true','2026-10-04 16:03:28'),(32,'8','active_cart','82','5','Coriander Bunch (Dhaniya Patta)','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20261003032356.jpg','200 gm','200 gm','3','88','88','120','true','',NULL,'true','2026-10-04 16:03:29'),(34,'1','DBI-37877','2','','Coriander leaves','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930122825.webp','100 gm','unit','1','16.8','24','30','false','regular',NULL,'false','2026-10-04 16:45:47'),(35,'1','DBI-37877','rec2','','Green Kiwi (Imported Pack)','https://images.unsplash.com/photo-1585059895524-72359e06133a?auto=format&fit=crop&w=300&q=80','3 pcs pack','unit','1','69.3','99','130','false','regular',NULL,'false','2026-10-04 16:45:47'),(36,'1','DBI-37877','rec1','','Fresh Nagpur Oranges (Santra)','https://images.unsplash.com/photo-1582979512210-99b6a53386f9?auto=format&fit=crop&w=300&q=80','1 kg','unit','1','59.5','85','110','false','regular',NULL,'false','2026-10-04 16:45:47'),(49,'1','DBI-96713','65','0','Watermelon - Striped, Large, 1 pc 3 kg - 5 kg','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930054112.webp','1 pieces','1 pieces','1','110','110','175','false','',NULL,'false','2026-10-05 10:36:32'),(50,'1','DBI-96713','65','','Watermelon - Striped, Large, 1 pc 3 kg - 5 kg','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930054112.webp','1 pieces','unit','1','77','110','175','false','regular',NULL,'false','2026-10-05 10:36:58'),(51,'9','DBI-45409','6','0','Amaranthus Green (Chaulai)','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930010103.webp','250 gm','250 gm','8','42','42','60','false','',NULL,'false','2026-10-05 10:45:42'),(52,'9','DBI-45409','6','','Amaranthus Green (Chaulai)','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930010103.webp','250 gm','unit','8','29.4','42','60','false','regular',NULL,'false','2026-10-05 10:46:26'),(53,'9','active_cart','6','0','Amaranthus Green (Chaulai)','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930010103.webp','250 gm 250 gm','250 gm 250 gm','16','42','42','60','false','',NULL,'true','2026-10-05 10:46:43'),(54,'9','active_cart','32','0','Broccoli, 1 pc (Approx. 200 - 350 g)','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930023951.webp','1 piece','1 piece','1','35','35','49','false','',NULL,'true','2026-10-05 12:58:09'),(55,'9','active_cart','33','0','Zucchini - Yellow, 1 pc','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930024359.webp','1 piece','1 piece','2','38','38','49','false','',NULL,'true','2026-10-05 12:58:11'),(57,'5','DBI-62949','82','0','Coriander Bunch (Dhaniya Patta)','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20261003032356.jpg','100 gm','100 gm','1','44','44','56','false','',NULL,'false','2026-10-05 16:39:56'),(58,'5','DBI-62949','82','','Coriander Bunch (Dhaniya Patta)','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20261003032356.jpg','100 gm','unit','1','30.8','44','56','false','regular',NULL,'false','2026-10-05 16:40:08'),(59,'5','DBI-30189','78','0','anar','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20260928020226.webp','1 kg','1 kg','1','150','150','200','false','',NULL,'false','2026-10-05 16:40:31'),(60,'5','DBI-30189','78','','anar','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20260928020226.webp','1 kg','unit','1','105','150','200','false','regular',NULL,'false','2026-10-05 16:40:48'),(61,'9769881102','','81','','Almonds (Badam): Rich in vitamin E, protein, and magnesium for brain and skin health','api/uploads/20260928035506.png','2','kg','1','300','450','500','','pos',NULL,'true','2026-10-05 17:04:16'),(62,'9876543210','','81','','Almonds (Badam): Rich in vitamin E, protein, and magnesium for brain and skin health','api/uploads/20260928035506.png','2','kg','1','300','450','500','','pos',NULL,'true','2026-10-05 17:05:08'),(63,'9876543210','','81','','Almonds (Badam): Rich in vitamin E, protein, and magnesium for brain and skin health','api/uploads/20260928035506.png','2','kg','1','300','450','500','','pos',NULL,'true','2026-10-05 17:06:01'),(64,'5','DBI-48211','78','0','anar','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20260928020226.webp','1 kg','1 kg','1','150','150','200','false','',NULL,'false','2026-10-05 18:13:58'),(65,'5','DBI-48211','82','0','Coriander Bunch (Dhaniya Patta)','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20261003032356.jpg','100 gm','100 gm','1','44','44','56','false','',NULL,'false','2026-10-05 21:56:44'),(67,'5','DBI-48211','2','0','Coriander leaves','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930122825.webp','100 gm','100 gm','1','24','24','30','false','',NULL,'false','2026-10-05 21:56:50'),(68,'5','DBI-48211','1','0','Spinach - Cleaned, without roots','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930120809.webp','500 gm','500 gm','20','35','35','40','false','',NULL,'false','2026-10-05 22:22:13'),(69,'5','DBI-48211','60','0','Strawberry','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930052413.webp','200 gm','200 gm','13','125','125','165','false','',NULL,'false','2026-10-05 22:30:41'),(70,'5','DBI-48211','1','','Spinach - Cleaned, without roots','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930120809.webp','500 gm','unit','20','24.5','35','40','false','regular',NULL,'false','2026-10-05 23:58:41'),(71,'5','DBI-48211','2','','Coriander leaves','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930122825.webp','100 gm','unit','1','16.8','24','30','false','regular',NULL,'false','2026-10-05 23:58:41'),(72,'5','DBI-48211','60','','Strawberry','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930052413.webp','200 gm','unit','13','87.5','125','165','false','regular',NULL,'false','2026-10-05 23:58:41'),(73,'5','DBI-48211','78','','anar','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20260928020226.webp','1 kg','unit','1','105','150','200','false','regular',NULL,'false','2026-10-05 23:58:41'),(74,'5','DBI-48211','82','','Coriander Bunch (Dhaniya Patta)','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20261003032356.jpg','100 gm','unit','1','30.8','44','56','false','regular',NULL,'false','2026-10-05 23:58:41'),(86,'5','DBI-53770','76','0','test','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20260511034050.webp','1 kg','1 kg','1','199','199','200','false','',NULL,'false','2026-10-06 17:45:39'),(89,'5','DBI-53770','76','','test','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20260511034050.webp','1 kg','unit','1','139.3','199','200','false','regular',NULL,'false','2026-10-06 18:55:49'),(94,'5','DBI-70496','19','0','Bottle Gourd (Lauki)','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930014648.webp','1 piece','1 piece','9','30','30','50','false','',NULL,'false','2026-10-06 22:42:50'),(97,'5','DBI-70496','19','','Bottle Gourd (Lauki)','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930014648.webp','1 piece','unit','9','21','30','50','false','regular',NULL,'false','2026-10-07 02:56:17'),(98,'5','68896','1','0','Spinach - Cleaned, without roots','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930120809.webp','500 gm','500 gm','1','35','35','40','false','',NULL,'false','2026-10-07 03:47:29'),(99,'5','68896','1','','Spinach - Cleaned, without roots','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930120809.webp','500 gm','unit','1','24.5','35','40','false','regular',NULL,'false','2026-10-07 03:47:31'),(100,'5','18206','2','0','Coriander leaves','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930122825.webp','100 gm','100 gm','1','24','24','30','false','',NULL,'false','2026-10-07 03:48:37'),(101,'5','18206','2','','Coriander leaves','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930122825.webp','100 gm','unit','1','16.8','24','30','false','regular',NULL,'false','2026-10-07 03:48:42'),(102,'5','70075','2','0','Coriander leaves','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930122825.webp','100 gm','100 gm','1','24','24','30','false','',NULL,'false','2026-10-07 04:06:27'),(103,'5','70075','2','','Coriander leaves','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930122825.webp','100 gm','unit','1','16.8','24','30','false','regular',NULL,'false','2026-10-07 04:06:41'),(104,'5','49133','1','0','Spinach - Cleaned, without roots','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930120809.webp','500 gm','500 gm','1','35','35','40','false','',NULL,'false','2026-10-07 04:09:39'),(105,'5','49133','1','','Spinach - Cleaned, without roots','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930120809.webp','500 gm','unit','1','24.5','35','40','false','regular',NULL,'false','2026-10-07 04:09:54'),(122,'1','67444','11','','Fresh Potato','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930012142.webp','1 kg','unit','1','35','50','60','false','regular',NULL,'false','2026-10-10 10:50:43'),(124,'5','56374','1','','Spinach - Cleaned, without roots','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930120809.webp','500 gm','unit','1','24.5','35','40','false','regular',NULL,'false','2026-10-10 13:59:54'),(125,'5','56374','2','','Coriander leaves','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930122825.webp','100 gm','unit','1','16.8','24','30','false','regular',NULL,'false','2026-10-10 13:59:54'),(128,'14','91045','1','','Spinach - Cleaned, without roots','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930120809.webp','500 gm','unit','1','24.5','35','40','false','regular',NULL,'false','2026-10-10 14:55:19'),(129,'14','91045','2','','Coriander leaves','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930122825.webp','100 gm','unit','1','16.8','24','30','false','regular',NULL,'false','2026-10-10 14:55:19'),(130,'6','39837','1','','Spinach - Cleaned, without roots','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930120809.webp','500 gm','unit','3','24.5','35','40','false','regular',NULL,'false','2026-10-10 18:24:49'),(131,'14','active_cart','2','0','Coriander leaves','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930122825.webp','100 gm','100 gm','10','24','24','30','false','',NULL,'true','2026-10-11 21:04:16'),(132,'14','active_cart','1','0','Spinach - Cleaned, without roots','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930120809.webp','500 gm','500 gm','1','35','35','40','false','',NULL,'true','2026-10-11 21:04:23'),(135,'1','676481','10','','Basil Leaves (Tulsi)','http://localhost/DBI-project/MTN_Fresh/dashboard/api/uploads/20250930011446.webp','100 gm','unit','1','31.5','45','60','false','regular',NULL,'false','2026-10-23 17:57:33'),(136,'22','74574','1','','Spinach - Cleaned, without roots','http://192.168.1.16/DBI-project/MTN_Fresh/dashboard/api/uploads/20250930120809.webp','500 gm','unit','1','24.5','35','40','false','regular',NULL,'false','2026-10-25 14:01:15');
/*!40000 ALTER TABLE `cart` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `category`
--

DROP TABLE IF EXISTS `category`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `category` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `image_path` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `date` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `category`
--

LOCK TABLES `category` WRITE;
/*!40000 ALTER TABLE `category` DISABLE KEYS */;
INSERT INTO `category` VALUES (1,'Fresh Vegetables','api/uploads/20250930095855.webp','true','2025-09-30 09:58:55'),(2,'Fresh Fruits ','api/uploads/20250930101323.webp','true','2025-09-30 10:13:23'),(3,'Organic Produce ','api/uploads/20250930102422.webp','true','2025-09-30 10:24:22'),(4,'DRY FRUITS','api/uploads/20260924010455.webp','true','2025-09-30 10:28:37'),(5,'Seasonal Specials ','api/uploads/20250930103740.webp','true','2025-09-30 10:37:40'),(6,'MIX DRY FRUITAS','api/uploads/20260924023033.webp','false','2026-09-24 14:30:33'),(7,'MIX DRY FRUITs','api/uploads/20260924023033.webp','true','2026-09-24 14:30:33'),(8,'test','api/uploads/20260926112928.jpeg','true','2026-09-26 11:29:28'),(9,'Nuts','api/uploads/20260928041851.png','false','2026-09-28 16:18:51'),(10,'Nuts ','api/uploads/20260928042421.png','true','2026-09-28 16:24:21'),(11,'Coriander Bunch (Dhaniya Patta)','api/uploads/20261003030302.jpg','true','2026-10-03 15:03:02'),(12,'mix fruite','api/uploads/20261028065706.jpg','true','2026-10-28 18:57:06');
/*!40000 ALTER TABLE `category` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `color_code`
--

DROP TABLE IF EXISTS `color_code`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `color_code` (
  `id` int NOT NULL AUTO_INCREMENT,
  `main` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `secoundry` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `product_bg_clr` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `txt_color` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `color_code`
--

LOCK TABLES `color_code` WRITE;
/*!40000 ALTER TABLE `color_code` DISABLE KEYS */;
INSERT INTO `color_code` VALUES (1,'#FFB700','#ffb70097','#fff','#000');
/*!40000 ALTER TABLE `color_code` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `contact_info`
--

DROP TABLE IF EXISTS `contact_info`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `contact_info` (
  `id` int NOT NULL AUTO_INCREMENT,
  `contact_type` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `contact_info` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `contact_info`
--

LOCK TABLES `contact_info` WRITE;
/*!40000 ALTER TABLE `contact_info` DISABLE KEYS */;
INSERT INTO `contact_info` VALUES (1,'phone_no','919262709660'),(2,'whatsapp_no','919262709660'),(3,'gmail','support@fresh.mtechnova.in'),(4,'instagram','');
/*!40000 ALTER TABLE `contact_info` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `coupon`
--

DROP TABLE IF EXISTS `coupon`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `coupon` (
  `id` int NOT NULL AUTO_INCREMENT,
  `type` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `code` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `limit` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `discount_type` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `amount` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `minimum_purchase` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `start_date` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `end_date` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `dor` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `coupon`
--

LOCK TABLES `coupon` WRITE;
/*!40000 ALTER TABLE `coupon` DISABLE KEYS */;
INSERT INTO `coupon` VALUES (1,'default','First Purchase','50 off for your first order','First2025','1','amount','50','2000','2025-04-25','2025-05-31',''),(2,'default','First Purchase','50 off for your first order','FirstJAN2025','1','amount','50','2000','2025-04-23','2025-05-24',''),(3,'default','test','this is test','fsafs','1','percentage','20','2000','2025-05-05','2025-05-21','2025-05-01 08:47:07'),(4,'reward','test','this is test','sd20','1','amount','10','1000','2025-05-26','2025-06-25','2025-05-25 18:16:34'),(5,'default','Special Sunday','Get up to 100','SS50','1','amount','50','1000','2025-08-17','2025-08-20','2025-08-17 13:14:10'),(7,'default','sunday offer','upto 30% off','AA88','1','amount','50','1000','2025-08-23','2025-08-24','2025-08-23 12:21:09'),(8,'default','sunday offer','upto 30% off','ss22','1','amount','50','1000','2025-08-26','2025-08-27','2025-08-26 12:41:49'),(10,'default','sunday offer','upto 30% off','AA33','1','amount','45','1000','2025-08-27','2025-08-28','2025-08-27 16:32:38'),(12,'default','sunday special','get 50 on purchase of 300','300on50','1','amount','50','300','2026-08-26','2026-08-26','2026-08-26 17:43:42'),(13,'default','durga puja offer','durga puja discount deels','DBI-50','1','amount','50','300','2026-10-01','2026-10-20','2026-10-01 18:28:53');
/*!40000 ALTER TABLE `coupon` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `coupon_usages`
--

DROP TABLE IF EXISTS `coupon_usages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `coupon_usages` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `order_id` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `coupon_id` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `used_at` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `usage_count` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `coupon_usages`
--

LOCK TABLES `coupon_usages` WRITE;
/*!40000 ALTER TABLE `coupon_usages` DISABLE KEYS */;
/*!40000 ALTER TABLE `coupon_usages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `delivery_charge`
--

DROP TABLE IF EXISTS `delivery_charge`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `delivery_charge` (
  `id` int NOT NULL AUTO_INCREMENT,
  `amount` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `min_amount` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=25 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `delivery_charge`
--

LOCK TABLES `delivery_charge` WRITE;
/*!40000 ALTER TABLE `delivery_charge` DISABLE KEYS */;
INSERT INTO `delivery_charge` VALUES (23,'70','250'),(24,'25','450');
/*!40000 ALTER TABLE `delivery_charge` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `delivery_man`
--

DROP TABLE IF EXISTS `delivery_man`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `delivery_man` (
  `id` int NOT NULL AUTO_INCREMENT,
  `first_name` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `last_name` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `image_path` text COLLATE utf8mb4_unicode_ci,
  `identity_type` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `identity_image` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `identity_number` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(70) COLLATE utf8mb4_unicode_ci NOT NULL,
  `mobile_number` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `confirm_password` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `device_id` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT '',
  `dor` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `delivery_man`
--

LOCK TABLES `delivery_man` WRITE;
/*!40000 ALTER TABLE `delivery_man` DISABLE KEYS */;
INSERT INTO `delivery_man` VALUES (2,'Roshan','kumar','api/uploads/20250427095203.png','Aadhaar Card','[\"api/uploads/image_1745727723_0.png\",\"api/uploads/image_1745727723_1.png\"]','444170015678','abc@gmail.com','9262709660','123456','123456','true','','2025-04-27 09:52:03'),(3,'rahul','kumar','api/uploads/20250723114140.webp','Aadhaar Card','[\"api/uploads/image_1753251100_0.png\",\"api/uploads/image_1753251100_1.png\"]','444170015678','test123@gmail.com','2233445566','123456','123456','true','c_rmXtH8TTOHWWFLY95ky8:APA91bHazhqRY7yZiYKlx8hPGnBAksJIecgzqYJUe83NIlB503Kv1fgRXIuqoE1mAqw3YwU9eGFn5Is9r_yf7LsFPiWnLNk6BKslLe1kZmLxHoMpbYlq5Ow','2025-07-23 11:41:40'),(4,'DAKSH','SAHANI','api/uploads/20260924121135.jpg','School/College ID Card','[]','234568','daksh@123gmail.com','63999991498','12345','12345','true','fl9oegVERqacXu_dnM8Uuw:APA91bE2sFkRq_ywtTvVCmR9IlVTZv5pL8b_V9ts2XhXjs9hX6saHvOegs-Quq8ETQe9haL3NBOyXMuWFLX7BMZFmQ6DALZcbHyfOtg_b-I40XQFHCfZFHU','2026-09-24 12:11:35');
/*!40000 ALTER TABLE `delivery_man` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `employee`
--

DROP TABLE IF EXISTS `employee`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `employee` (
  `id` int NOT NULL AUTO_INCREMENT,
  `f_name` varchar(100) NOT NULL,
  `l_name` varchar(100) DEFAULT '',
  `phone` varchar(25) NOT NULL,
  `email` varchar(150) DEFAULT '',
  `role` varchar(80) NOT NULL DEFAULT 'Cashier',
  `identity_type` varchar(50) DEFAULT 'Aadhaar Card',
  `identity_number` varchar(100) DEFAULT '',
  `identity_image` text,
  `image_path` varchar(255) DEFAULT '',
  `salary` varchar(50) DEFAULT '',
  `joining_date` varchar(50) DEFAULT '',
  `password` varchar(255) DEFAULT '',
  `status` varchar(20) DEFAULT 'true',
  `date` varchar(50) DEFAULT '',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `delivery_slot_settings`
--

DROP TABLE IF EXISTS `delivery_slot_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `delivery_slot_settings` (
  `id` int NOT NULL AUTO_INCREMENT,
  `store_name` varchar(100) DEFAULT 'MTN Fresh Main Store',
  `store_address` text,
  `store_lat` decimal(10,7) DEFAULT '25.5940950',
  `store_lng` decimal(10,7) DEFAULT '85.1375660',
  `quick_delivery_enabled` tinyint(1) DEFAULT '1',
  `quick_delivery_max_km` decimal(5,2) DEFAULT '5.00',
  `quick_delivery_time_text` varchar(50) DEFAULT '10 - 15 Mins',
  `scheduled_delivery_enabled` tinyint(1) DEFAULT '1',
  `scheduled_delivery_max_km` decimal(5,2) DEFAULT '15.00',
  `road_factor` decimal(4,2) DEFAULT '1.25',
  `store_open_time` varchar(20) DEFAULT '07:00 AM',
  `store_close_time` varchar(20) DEFAULT '10:00 PM',
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `delivery_slot_settings`
--

LOCK TABLES `delivery_slot_settings` WRITE;
/*!40000 ALTER TABLE `delivery_slot_settings` DISABLE KEYS */;
INSERT INTO `delivery_slot_settings` VALUES (1,'MTN Fresh Main Store','ranchi jharkhand',23.3313250,85.3742490,1,5.00,'10 - 15 Mins',1,15.00,1.25,'07:00 AM','10:00 PM','2026-10-24 13:22:36');
/*!40000 ALTER TABLE `delivery_slot_settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `gift`
--

DROP TABLE IF EXISTS `gift`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `gift` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `image_path` text COLLATE utf8mb4_unicode_ci,
  `unit` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `quantity` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `gift`
--

LOCK TABLES `gift` WRITE;
/*!40000 ALTER TABLE `gift` DISABLE KEYS */;
INSERT INTO `gift` VALUES (7,'gift 1','api/uploads/20260511052659.webp','gm','1'),(8,'gift 2','api/uploads/20260511052705.webp','gm','1'),(9,'gift 3','api/uploads/20260511052710.webp','gm','1'),(10,'gift 4','api/uploads/20260511052713.webp','gm','1');
/*!40000 ALTER TABLE `gift` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `header_title`
--

DROP TABLE IF EXISTS `header_title`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `header_title` (
  `id` int NOT NULL AUTO_INCREMENT,
  `title_type` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `title1` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `title2` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `title3` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `title4` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `title5` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `title6` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `header_title`
--

LOCK TABLES `header_title` WRITE;
/*!40000 ALTER TABLE `header_title` DISABLE KEYS */;
INSERT INTO `header_title` VALUES (1,'best_selling','Best Selling Items','dairy bread','Oil , Ghee & Masala','Bakery & Biscuits','supper offer','Atta , Rice & Dal'),(2,'top_product','Summer Specials','check this out','Everyday essentials','Ready to Eat 😋','winter special','Purely Picked'),(3,'top_subcategory','Best Discount Deals','Grocery & Kitchen','Fresh Vegetables','Fresh Fruits','What’ll you eat today?','supper deals'),(4,'new_finds','special fruits ','Pooja Special Vegetables','Daily Essentials','Special Fruits & vegitables','Chiken, meet & Fish','Dry Fruits');
/*!40000 ALTER TABLE `header_title` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `hero_banner`
--

DROP TABLE IF EXISTS `hero_banner`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `hero_banner` (
  `id` int NOT NULL AUTO_INCREMENT,
  `under_category` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `image_path` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `hero_banner`
--

LOCK TABLES `hero_banner` WRITE;
/*!40000 ALTER TABLE `hero_banner` DISABLE KEYS */;
INSERT INTO `hero_banner` VALUES (12,'17','api/uploads/20250910121956.png'),(13,'8','api/uploads/20250910122204.png'),(14,'18','api/uploads/20250910122758.png');
/*!40000 ALTER TABLE `hero_banner` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `home_section_headers`
--

DROP TABLE IF EXISTS `home_section_headers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `home_section_headers` (
  `id` int NOT NULL AUTO_INCREMENT,
  `section_key` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `section_name` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `subtitle` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `section_key` (`section_key`)
) ENGINE=InnoDB AUTO_INCREMENT=30804 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `home_section_headers`
--

LOCK TABLES `home_section_headers` WRITE;
/*!40000 ALTER TABLE `home_section_headers` DISABLE KEYS */;
INSERT INTO `home_section_headers` VALUES (1,'best_selling','Best Selling Items','Best Selling Items','Most loved essentials & daily customer favorites.','2026-10-06 11:03:10'),(2,'recently_viewed','Recently Viewed','Recently Viewed','Pick up right where you left off','2026-10-06 11:02:56'),(3,'best_discount','Best Discount Deals','Best Discount Deals','Handpicked deals across top categories','2026-10-06 11:02:56'),(4,'fresh_vegetables','Fresh Vegetables','Fresh Vegetables','Farm fresh greens, crispy veggies & daily staples','2026-10-06 11:02:56'),(5,'fresh_fruits','Fresh Fruits','Fresh Fruits','Sweet, juicy & handpicked seasonal fruits','2026-10-06 11:02:56'),(6,'summer_specials','Summer Specials','Summer Specials','Cool down with refreshing drinks, juicy fruits & chilled treats','2026-10-06 11:02:56'),(7,'check_this_out','Check This Out','check this out','Trending favorites, premium treats & irresistible picks','2026-10-08 09:37:24'),(8,'everyday_essentials','Everyday Essentials','Everyday essentials','Daily milk, fresh bread, butter, eggs, atta & dal','2026-10-06 19:20:21'),(9,'ready_to_eat','Ready to Eat','Ready to Eat 😋','Instant noodles, frozen snacks, ready meals & curries','2026-10-06 19:20:21'),(10,'discover_new_finds','Discover New Finds','special fruits ','Pooja specials, daily essentials & fresh farm collections','2026-10-08 09:30:29'),(4670,'special_deals','Special Deals','winter special','Exclusive discounts & hot daily picks curated for you','2026-10-06 19:20:21'),(4671,'trending_picks','Purely Picked','Purely Picked','Popular choices, seasonal highlights & customer must-haves','2026-10-06 19:20:21'),(4832,'grocery_kitchen','Grocery & Kitchen','Grocery & Kitchen','Essential pantry items, kitchen supplies & everyday groceries','2026-10-06 19:30:12'),(4841,'eat_today','What’ll you eat today?','What’ll you eat today?','Ready-to-cook meal ideas, fresh ingredients & easy recipes','2026-10-06 19:30:12'),(4842,'supper_deals','Supper Deals','supper deals','Super value deals & irresistible discounts on subcategories','2026-10-06 19:30:12');
/*!40000 ALTER TABLE `home_section_headers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `location`
--

DROP TABLE IF EXISTS `location`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `location` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `city` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `state` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `pin_code` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `o_username` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `o_mobile` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `street` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `o_floor` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `type` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `for` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `area` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_address` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `latitude` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `longitude` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `date` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=31 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `location`
--

LOCK TABLES `location` WRITE;
/*!40000 ALTER TABLE `location` DISABLE KEYS */;
INSERT INTO `location` VALUES (1,'7209456488','Patna','Bihar','800001','','','','','','','Mithapur','','','','2026-09-23 12:06:01'),(2,'1234512345','Patna','Bihar','800001','','','','','','','Mithapur','','','','2026-09-23 12:07:56'),(3,'1234567890','Ranchi','Jharkhand','834002','','','','','','','Gosaintola','','','','2026-09-23 12:21:02'),(4,'9927991498','Meerut','Uttar Pradesh','250103','','','','','','','Partapur','','','','2026-09-24 10:12:00'),(5,'9927991498','Meerut','Uttar Pradesh','250103','KRASHAN PPAL','9927991498','Plot no 36','','Home','Myself','Partapur','Partapur','','','2026-09-24 10:15:18'),(8,'7','Ranchi','Jharkhand','123456','Karan','919988776655','Shri Yamuna Apartment','Ranchi main road','Home','self','Doranda','Doranda','','','2026-09-30 19:11:53'),(22,'1','Ranchi','Jharkhand','834001','DBI MART','911234512345','Gjjj','Sri','Home','self','Gjjj','Gjjj','','','2026-10-04 16:45:44'),(23,'8','Ranchi','Jharkhand','834001','Rohan kumar','913344556677','Karbala Tank Road','Xhdhhxh','Home','self','Pathalkudwa, Nayatoli','Pathalkudwa, Nayatoli','','','2026-10-04 18:51:41'),(24,'8','Ranchi','Jharkhand','834002','Rohan kumar','913344556677','Yamunae Apartment Road','Xhdhhxh','Home','self','Forest Officers\' Colony, Gosaintola','Forest Officers\' Colony, Gosaintola','','','2026-10-04 18:52:27'),(28,'5','Ranchi','Jharkhand','834001','Abhi kumar','911122334455','Metro Gali','Shanti apartment','Home','self','C/4, Indrapuri Colony','C/4, Indrapuri Colony','','','2026-10-07 01:18:19'),(29,'6','Ranchi','Jharkhand','834002','Valued Customer','911234567899','Yamunae Apartment Road','1st Flore Digital Bright India','Work','self','Forest Officers\' Colony','Forest Officers\' Colony','','','2026-10-07 14:21:55'),(30,'3','Meerut','Uttar Pradesh','250103','Valued Customer','919927991498','Kunda Puttha Road','Khasra no 73 Kunda partapur meerut 250103','Work','self','Kunda','Kunda','','','2026-10-07 14:51:09');
/*!40000 ALTER TABLE `location` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `main_header`
--

DROP TABLE IF EXISTS `main_header`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `main_header` (
  `id` int NOT NULL AUTO_INCREMENT,
  `header_type` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `main_header`
--

LOCK TABLES `main_header` WRITE;
/*!40000 ALTER TABLE `main_header` DISABLE KEYS */;
INSERT INTO `main_header` VALUES (1,'timer','30 min'),(2,'best_selling','Chhath Puja Special 🌞🙏'),(3,'suggestion','Recently Viewed 👀');
/*!40000 ALTER TABLE `main_header` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `order`
--

DROP TABLE IF EXISTS `order`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `order` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `idfr` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `address_id` text COLLATE utf8mb4_unicode_ci,
  `total` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `date` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `time` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `order_type` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `payment_methode` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `order_source` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT 'App',
  `del_charge` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `handling_charge` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `coupon_id` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `coupon_amount` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `new_order` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `dor` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `delivery_type` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT 'quick',
  `delivery_date` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `delivery_slot` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `distance_km` decimal(6,2) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=29 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `order`
--

LOCK TABLES `order` WRITE;
/*!40000 ALTER TABLE `order` DISABLE KEYS */;
INSERT INTO `order` VALUES (1,'9927991498','1790225055483','Plot no 36, Partapur, Meerut, Uttar Pradesh - 250103','73','30 Minutes Delivery','30 Minutes Delivery','Home Delivery','Cash on delivery','App','20','5','','','delivered','false','2026-09-24 10:15:34','quick',NULL,NULL,NULL),(2,'9927991498','1790235363434','Plot no 36, Partapur, Meerut, Uttar Pradesh - 250103','115','30 Minutes Delivery','30 Minutes Delivery','Home Delivery','Cash on delivery','App','0','5','','','pending','false','2026-09-24 13:06:20','quick',NULL,NULL,NULL),(3,'9927991498','1790256692000','Plot no 36, Partapur, Meerut, Uttar Pradesh - 250103','218','30 Minutes Delivery','30 Minutes Delivery','Home Delivery','Cash on delivery','App','0','5','','','pending','false','2026-09-25 08:22:14','quick',NULL,NULL,NULL),(4,'5','TEST_ORDER_001','Mithapur, Patna, Bihar - 800001','299','2026-09-30','18:05:00','Grocery','Cash on Delivery','App','0','0','','','Cancelled','false','2026-09-30 18:04:54','quick',NULL,NULL,NULL),(5,'5','TEST_ORDER_002','Flat 101, Tower A, Sector 62, Sector 62, Near Metro Station, Noida, Uttar Pradesh - 201301','119','2026-09-30','18:05:00','Grocery','Cash on Delivery','App','0','0','','','pending','false','2026-09-30 18:05:15','quick',NULL,NULL,NULL),(6,'5','DBI-99123','Flat 101, Tower A, Sector 62, Sector 62, Near Metro Station, Noida, Uttar Pradesh - 201301','240','','','','Cash on Delivery (COD)','App','','','','','pending','false','2026-09-30 18:07:39','quick',NULL,NULL,NULL),(7,'8','DBI-40412','1st Flore digital Bright India, Yamunae Apartment Road, Forest Officers\' Colony, Gosaintola, Ranchi, Jharkhand - 834002','123','2026-10-03','16:20:16','Grocery','Cash on Delivery (COD)','App','35','0','','','pending','false','2026-10-03 16:20:16','quick',NULL,NULL,NULL),(8,'8','DBI-85941','1st Flore digital Bright India, Yamunae Apartment Road, Forest Officers\' Colony, Gosaintola, Ranchi, Jharkhand - 834002','278','2026-10-03','16:24:42','Grocery','Cash on Delivery (COD)','App','35','0','','','pending','false','2026-10-03 16:24:42','quick',NULL,NULL,NULL),(9,'6','DBI-53437','First floor digital Bright India, Yamunae Apartment Road, Forest Officers\' Colony, Gosaintola, Jharkhand - 834002','70','2026-10-04','12:42:17','Grocery','Cash on Delivery (COD)','App','35','0','','','pending','false','2026-10-04 12:42:17','quick',NULL,NULL,NULL),(10,'1','DBI-37877','Sri, Gjjj, Gjjj, Jharkhand - 834001','243','2026-10-04','16:45:46','Grocery','Cash on Delivery (COD)','App','35','0','','','pending','false','2026-10-04 16:45:47','quick',NULL,NULL,NULL),(11,'1','DBI-96713','Sri, Gjjj, Gjjj, Jharkhand - 834001','145','2026-10-05','10:36:58','Grocery','Cash on Delivery (COD)','App','35','0','','','pending','false','2026-10-05 10:36:58','quick',NULL,NULL,NULL),(12,'9','DBI-45409','Yamunae Apartment Road, Forest Officers\' Colony, Gosaintola, Jharkhand - 834002','336','2026-10-05','10:46:26','Grocery','Cash on Delivery (COD)','App','0','0','','','Cancelled','false','2026-10-05 10:46:26','quick',NULL,NULL,NULL),(13,'5','DBI-62949','Pandra, Pandra, Pandra, Jharkhand - 834005','79','2026-10-05','16:40:08','Grocery','Cash on Delivery (COD)','App','35','0','','','pending','false','2026-10-05 16:40:08','quick',NULL,NULL,NULL),(14,'5','DBI-30189','Pandra, Pandra, Pandra, Jharkhand - 834005','185','2026-10-05','16:40:47','Grocery','Cash on Delivery (COD)','App','35','0','','','pending','false','2026-10-05 16:40:48','quick',NULL,NULL,NULL),(15,'5','DBI-48211','Pandra, Pandra, Pandra, Jharkhand - 834005','2543','2026-10-05','23:58:41','Grocery','Cash on Delivery (COD)','App','0','0','','','pending','false','2026-10-05 23:58:41','quick',NULL,NULL,NULL),(16,'5','DBI-53770','Yamunae Apartment Road, Forest Officers\' Colony, Jharkhand - 834002','234','2026-10-06','18:55:49','Grocery','Cash on Delivery (COD)','App','35','0','','','pending','false','2026-10-06 18:55:49','quick',NULL,NULL,NULL),(17,'5','DBI-70496','Shanti apartment, Metro Gali, C/4, Indrapuri Colony, Jharkhand - 834001','270','2026-10-06','02:56:18','Grocery','Cash on Delivery (COD)','App','0','0','','','out for delivery','false','2026-10-07 02:56:17','quick',NULL,NULL,NULL),(18,'5','68896','Shanti apartment, Metro Gali, C/4, Indrapuri Colony, Jharkhand - 834001','105','2026-10-06','03:47:31','Grocery','Cash on Delivery (COD)','App','70','0','','','pending','false','2026-10-07 03:47:31','quick',NULL,NULL,NULL),(19,'5','18206','Shanti apartment, Metro Gali, C/4, Indrapuri Colony, Jharkhand - 834001','94','2026-10-06','03:48:42','Grocery','Cash on Delivery (COD)','App','70','0','','','pending','false','2026-10-07 03:48:42','quick',NULL,NULL,NULL),(20,'5','70075','Shanti apartment, Metro Gali, C/4, Indrapuri Colony, Jharkhand - 834001','94','2026-10-06','04:06:41','Grocery','Cash on Delivery (COD)','App','70','0','','','pending','false','2026-10-07 04:06:41','quick',NULL,NULL,NULL),(21,'5','49133','Shanti apartment, Metro Gali, C/4, Indrapuri Colony, Jharkhand - 834001','105','2026-10-06','04:09:54','Grocery','Cash on Delivery (COD)','App','70','0','','','pending','false','2026-10-07 04:09:54','quick',NULL,NULL,NULL),(22,'1','67444','Sri, Gjjj, Gjjj, Jharkhand - 834001','75','2026-10-10','10:50:43','Grocery','','App','25','0','','','confirmed','false','2026-10-10 10:50:43','quick',NULL,NULL,NULL),(23,'5','56374','Shanti apartment, Metro Gali, C/4, Indrapuri Colony, Jharkhand - 834001','84','2026-10-10','13:59:54','Grocery','','App','25','0','','','shipped','false','2026-10-10 13:59:54','quick',NULL,NULL,NULL),(24,'14','91045','Yamunae Apartment Road, Forest Officers\' Colony, Jharkhand - 834002','84','2026-10-10','14:55:19','Grocery','','App','25','0','','','cancelled','false','2026-10-10 14:55:19','quick',NULL,NULL,NULL),(25,'6','39837','1st Flore Digital Bright India, Yamunae Apartment Road, Forest Officers\' Colony, Jharkhand - 834002','130','2026-10-10','18:24:49','Grocery','','App','25','0','','','out for delivery','false','2026-10-10 18:24:49','quick',NULL,NULL,NULL),(27,'1','676481','Gjjj','74','2026-10-23','17:57:33','Grocery','','App','25','0','','','pending','false','2026-10-23 17:57:33','scheduled','2026-10-24','8:00 AM - 11:00 AM',6.54),(28,'22','74574','Station Road, Forest Officers\' Colony, Doranda, Jharkhand - 834001','60','2026-10-25','14:01:15','Grocery','','App','25','0','','','pending','false','2026-10-25 14:01:15','scheduled','2026-10-26','8:00 AM - 11:00 AM',6.51);
/*!40000 ALTER TABLE `order` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `other`
--

DROP TABLE IF EXISTS `other`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `other` (
  `id` int NOT NULL AUTO_INCREMENT,
  `type` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `min_amount` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `date` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `other`
--

LOCK TABLES `other` WRITE;
/*!40000 ALTER TABLE `other` DISABLE KEYS */;
INSERT INTO `other` VALUES (1,'gift','2000',''),(3,'handling_charge','5',''),(4,'min_order_value','50',''),(5,'brands_of_the_day','3','');
/*!40000 ALTER TABLE `other` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `other_info`
--

DROP TABLE IF EXISTS `other_info`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `other_info` (
  `id` int NOT NULL AUTO_INCREMENT,
  `type` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `details` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `date` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `other_info`
--

LOCK TABLES `other_info` WRITE;
/*!40000 ALTER TABLE `other_info` DISABLE KEYS */;
/*!40000 ALTER TABLE `other_info` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `otp_tokens`
--

DROP TABLE IF EXISTS `otp_tokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `otp_tokens` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `otp` varchar(6) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `expires_at` datetime NOT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uid` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=98 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `otp_tokens`
--

LOCK TABLES `otp_tokens` WRITE;
/*!40000 ALTER TABLE `otp_tokens` DISABLE KEYS */;
INSERT INTO `otp_tokens` VALUES (1,'3','9898','2026-10-07 14:56:15','2026-10-07 09:16:15'),(12,'11','4987','2026-10-08 17:00:50','2026-10-08 11:20:50'),(16,'12','7469','2026-10-08 17:07:26','2026-10-08 11:27:26'),(17,'13','0567','2026-10-08 17:07:34','2026-10-08 11:27:34'),(18,'14','5218','2026-10-08 17:20:24','2026-10-08 11:40:24'),(21,'2','8948','2026-10-09 15:35:42','2026-10-09 09:55:42'),(24,'9999988888','4041','2026-10-08 17:25:11','2026-10-08 11:45:11'),(25,'testuser123@ratiram.com','4041','2026-10-08 17:25:11','2026-10-08 11:45:11'),(30,'9123456780','0384','2026-10-08 17:25:37','2026-10-08 11:45:37'),(31,'akshattest@gmail.com','7333','2026-10-08 17:25:49','2026-10-08 11:45:49'),(32,'1234512345','7333','2026-10-08 17:25:49','2026-10-08 11:45:49'),(33,'DBImart@gmail.com','7333','2026-10-08 17:25:49','2026-10-08 11:45:49'),(37,'9262709660','0462','2026-10-10 11:13:39','2026-10-10 05:33:39'),(38,'01','5512','2026-10-08 17:41:14','2026-10-08 12:01:14'),(39,'dbicaller01@gmail.com','0462','2026-10-10 11:13:39','2026-10-10 05:33:39'),(62,'7870777718','9385','2026-10-10 11:56:25','2026-10-10 06:16:25'),(63,'akshatkumar2u@gmail.com','9385','2026-10-10 11:56:25','2026-10-10 06:16:25'),(68,'8271232935','5144','2026-10-10 11:34:50','2026-10-10 05:54:50'),(69,'dbi01@gmail.com','5144','2026-10-10 11:34:50','2026-10-10 05:54:50'),(90,'krishansahani1990@gmail.com','8669','2026-10-10 11:56:37','2026-10-10 06:16:37'),(91,'9927991498','8669','2026-10-10 11:56:37','2026-10-10 06:16:37'),(92,'abhikumar4u@gmail.com','5542','2026-10-10 15:03:21','2026-10-10 09:23:21'),(93,'1234567899','5542','2026-10-10 15:03:21','2026-10-10 09:23:21');
/*!40000 ALTER TABLE `otp_tokens` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `pos_user`
--

DROP TABLE IF EXISTS `pos_user`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pos_user` (
  `id` int NOT NULL AUTO_INCREMENT,
  `username` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `mobile_number` varchar(15) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `dor` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `pos_user`
--

LOCK TABLES `pos_user` WRITE;
/*!40000 ALTER TABLE `pos_user` DISABLE KEYS */;
INSERT INTO `pos_user` VALUES (1,'Hask developer','9262709660','haskdeveloper@gmail.com','2025-05-23 17:33:29'),(2,'badal','2345678745','','2025-05-23 17:34:29'),(3,'','2233445566','','2025-05-23 17:39:56'),(4,'','7256345678','','2025-05-23 17:41:04'),(5,'','9113448835','','2025-06-12 12:44:10'),(6,'','1234567890','','2025-07-21 14:24:23'),(7,'Manish','1234567890','','2026-07-23 14:56:00'),(8,'pankaj','9769881102','','2026-08-26 17:12:37'),(9,'krishan','9876543210','','2026-09-26 11:02:31');
/*!40000 ALTER TABLE `pos_user` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `product`
--

DROP TABLE IF EXISTS `product`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product` (
  `p_id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `image_path` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `under_category` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `under_subcategory` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `brand_name` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `mrp` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `selling_price` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `purchase_price` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '0',
  `stock` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '0',
  `quantity` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '1',
  `unit` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `review_val` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '0',
  `review_nop` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '0',
  `information` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `highlight` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `isvarient` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `title1` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'false',
  `title2` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'false',
  `title3` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'false',
  `title4` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'false',
  `title5` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'false',
  `title6` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'false',
  `btitle1` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'false',
  `btitle2` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'false',
  `btitle3` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'false',
  `btitle4` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'false',
  `btitle5` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'false',
  `btitle6` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'false',
  `dtitle1` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'false',
  `dtitle2` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'false',
  `dtitle3` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'false',
  `dtitle4` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'false',
  `dtitle5` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'false',
  `dtitle6` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'false',
  `status` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'true',
  `sku_number` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `date` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`p_id`)
) ENGINE=InnoDB AUTO_INCREMENT=86 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `product`
--

LOCK TABLES `product` WRITE;
/*!40000 ALTER TABLE `product` DISABLE KEYS */;
INSERT INTO `product` VALUES (1,'Spinach - Cleaned, without roots','api/uploads/20250930120809.webp','1','1','','40','35','30','936','500','gm','5','2560','\"[]\"','\"[]\"','false','false','false','false','false','false','true','','false','','','','','','','','','','','true','','2025-09-30 12:08:09'),(2,'Coriander leaves','api/uploads/20250930122825.webp','1','1','','30','24','20','928','100','gm','5','1865','\"[]\"','\"[]\"','false','','','','','','true','','false','','','','','false','','','','','false','true','','2025-09-30 12:28:25'),(3,'Fenugreek (Methi)','api/uploads/20250930123009.webp','1','1','','50','23','20','977','250','gm','5','1865','\"[]\"','\"[]\"','false','','','','','','true','','','','','','','','','','','','false','true','','2025-09-30 12:30:09'),(4,'Residue Free Mint Leaves  (Pudina)','api/uploads/20250930125609.webp','1','1','','30','25','20','988','100','gm','5','1865','\"[]\"','\"[]\"','false','','','','','','true','','','','','','','','','','','','','true','','2025-09-30 12:56:09'),(5,'Curry Leaves - Cleaned, without roots (Kadi Patta)','api/uploads/20250930125847.webp','1','1','','20','12','8','965','50','gm','5','1865','\"[]\"','\"[]\"','false','','','','','','true','','','','','','','','','','','','','true','','2025-09-30 12:58:47'),(6,'Amaranthus Green (Chaulai)','api/uploads/20250930010103.webp','1','1','','60','42','35','988','250','gm','5','1865','\"[]\"','\"[]\"','false','','','','','','','','','','','','','','','','','','','true','','2025-09-30 13:01:03'),(7,'Lettuce Green','api/uploads/20250930010716.webp','1','1','','30','16','10','958','100','gm','5','1865','\"[]\"','\"[]\"','false','','','','','','true','','false','','','','','','','','','','','true','','2025-09-30 13:07:16'),(8,'Parsley','api/uploads/20250930011055.webp','1','1','','35','25','20','997','100','gm','5','1865','\"[]\"','\"[]\"','false','','','','','','true','','','','','','','','','','','','','true','','2025-09-30 13:10:55'),(9,'Dill Leaves (Soya Saag) - Cleaned, without roots','api/uploads/20250930011252.webp','1','1','','35','18','15','982','100','gm','5','1865','\"[]\"','\"[]\"','false','','','','','','','','','','','','','','','','','','','true','','2025-09-30 13:12:52'),(10,'Basil Leaves (Tulsi)','api/uploads/20250930011446.webp','1','1','','60','45','35','998','100','gm','5','1865','\"[]\"','\"[]\"','false','','','','','','','','','','','','','','','','','','','true','','2025-09-30 13:14:46'),(11,'Fresh Potato','api/uploads/20250930012142.webp','1','2','','60','50','40','939','1','kg','5','1865','\"[]\"','\"[]\"','false','','','true','','','','','false','','','','','','','true','','','','true','','2025-09-30 13:21:42'),(12,'Fresh Onion','api/uploads/20250930013130.webp','1','2','','60','45','40','969','1','kg','5','1865','\"[]\"','\"[]\"','true','','','true','','','','','','','','','','','','true','','','','true','','2025-09-30 13:31:30'),(13,'Garlic','api/uploads/20250930013343.webp','1','2','','60','50','40','973','200','gm','5','1865','\"[]\"','\"[]\"','true','','','','','','true','','','','','','','','','true','','','','true','','2025-09-30 13:33:43'),(14,'Ginger','api/uploads/20250930013537.webp','1','2','','75','60','50','994','200','gm','5','1865','\"[]\"','\"[]\"','false','','','true','','','true','','','','','','','','','true','','','','true','','2025-09-30 13:35:37'),(15,'Carrot','api/uploads/20250930013704.webp','1','2','','60','45','35','994','500','gm','5','1865','\"[]\"','\"[]\"','false','','','','','','','','','','','','','','true','','','','','true','','2025-09-30 13:37:04'),(16,'Beetroot','api/uploads/20250930014042.webp','1','2','','60','43','35','998','500','gm','5','1865','\"[]\"','\"[]\"','false','','','','','false','','','','','','','','','true','','','','','true','','2025-09-30 13:40:42'),(17,'Radish','api/uploads/20250930014215.webp','1','2','','50','30','25','998','500','gm','5','1865','\"[]\"','\"[]\"','false','','','','','','','false','','','','','','','true','','','','','true','','2025-09-30 13:42:15'),(19,'Bottle Gourd (Lauki)','api/uploads/20250930014648.webp','1','3','','50','30','25','986','1','piece','5','1865','\"[]\"','\"[]\"','false','','','true','','','','false','','','','','','','true','','','','','true','','2025-09-30 13:46:48'),(21,'Bitter Gourd (Karela)','api/uploads/20250930014844.webp','1','3','','50','34','25','997','500','gm','5','1865','\"[]\"','\"[]\"','false','','','','','','','','','','','','','','','','','','','true','','2025-09-30 13:48:44'),(22,'Ridge Gourd (Turai)','api/uploads/20250930015026.webp','1','3','','50','42','25','999','500','gm','5','1865','\"[]\"','\"[]\"','false','','','','','','','','','','','','','','','','','','','true','','2025-09-30 13:50:26'),(23,'Sponge Gourd (Nenua)','api/uploads/20250930015227.webp','1','3','','50','35','25','998','500','gm','5','1865','\"[]\"','\"[]\"','false','','','','','','','false','','','','','','','','','','','','true','','2025-09-30 13:52:27'),(24,'fresho! Ash Gourd (Petha), 1 pc Approx. 2 to 3 Kg','api/uploads/20250930015520.webp','1','3','','129','99','80','1000','1','piece','5','1865','\"[]\"','\"[]\"','false','','','','','','','','','','','','','','','','','','','true','','2025-09-30 13:55:20'),(25,'fresho! Pumpkin - Disco, 1 pc (Approx 0.5 g - 1.2 kg)','api/uploads/20250930015858.webp','1','3','','99','68','58','997','1','piece','5','1865','\"[]\"','\"[]\"','false','','','','','true','','false','','','','','','','true','','','','','true','','2025-09-30 13:58:58'),(26,'Coccinia','api/uploads/20250930020305.webp','1','3','','25','15','10','999','250','gm','5','1865','\"[]\"','\"[]\"','false','','','','','','','','','','','','','','','','','','','true','','2025-09-30 14:03:05'),(27,'fresho! Parwal (Loose), 1 kg','api/uploads/20250930020509.webp','1','3','','120','99','80','1000','1','kg','5','1865','\"[]\"','\"[]\"','false','','','','','','','','','','','','','','','','','','','true','','2025-09-30 14:05:09'),(28,'French Beans','api/uploads/20250930021408.webp','1','4','','35','29','20','998','250','gm','5','1865','\"[]\"','\"[]\"','false','','','','','','','','','','','','','','','','','','','true','','2025-09-30 14:14:08'),(29,'Beans Cluster (Gawar Phali)','api/uploads/20250930021605.webp','1','4','','40','35','30','1000','250','gm','5','1865','\"[]\"','\"[]\"','false','','','','','','','','','','','','','','','','','','','true','','2025-09-30 14:16:05'),(30,'Broad Beans (Sem)','api/uploads/20250930021825.webp','1','4','','140','99','85','998','1','kg','5','1865','\"[]\"','\"[]\"','false','','','','','','','','','','','','','','','','','','','true','','2025-09-30 14:18:25'),(31,'Green Peas (Matar)','api/uploads/20250930022130.webp','1','4','','140','120','85','982','1','kg','5','1865','\"[]\"','\"[]\"','false','','','','','true','','','','','','','','','','','','','','true','','2025-09-30 14:21:30'),(32,'Broccoli, 1 pc (Approx. 200 - 350 g)','api/uploads/20250930023951.webp','1','5','','49','35','27','999','1','piece','5','1865','\"[]\"','\"[]\"','false','','','','','','','','','','','','','','','','','','','true','','2025-09-30 14:39:51'),(33,'Zucchini - Yellow, 1 pc','api/uploads/20250930024359.webp','1','5','','49','38','27','999','1','piece','5','1865','\"[]\"','\"[]\"','false','','','','','','','','','','','','','','','','','','','true','','2025-09-30 14:43:59'),(34,'Lettuce Iceberg','api/uploads/20250930024642.webp','1','5','','49','30','27','999','250','gm','5','1865','\"[]\"','\"[]\"','false','','','','','','','','','','','','','','','','','','','true','','2025-09-30 14:46:42'),(35,'Cherry Tomato','api/uploads/20250930024916.webp','1','5','','90','75','65','998','1','kg','5','1865','\"[]\"','\"[]\"','false','','','','','','','','','','','','','','','true','','','','true','','2025-09-30 14:49:16'),(36,'Capsicum - Red','api/uploads/20250930025255.webp','1','5','','175','149','125','1000','1','kg','5','1865','\"[]\"','\"[]\"','false','','','','','','','','','','','','','','','','','','','true','','2025-09-30 14:52:55'),(37,'Capsicum - Green','api/uploads/20250930025549.webp','1','5','','75','55','45','1000','1','kg','5','1865','\"[]\"','\"[]\"','false','','','','','','','','','','','','','','','','','','','true','','2025-09-30 14:55:49'),(38,'Capsicum - Yellow','api/uploads/20250930025924.webp','1','5','','145','129','110','1000','2','piece','5','1865','\"[]\"','\"[]\"','false','','','','','','','','','','','','','','','','','','','true','','2025-09-30 14:59:24'),(39,'Capsicum Mixed','api/uploads/20250930030514.webp','1','5','','145','139','110','987','3','piece','5','1865','\"[]\"','\"[]\"','false','','','','','true','','','','','','','','','','','','','','true','','2025-09-30 15:05:14'),(40,'Baby Corn','api/uploads/20250930030821.webp','1','5','','145','119','99','1000','500','gm','5','1865','\"[]\"','\"[]\"','false','','','true','','','','','','','','','','','','','','','','true','','2025-09-30 15:08:21'),(41,'Mushrooms','api/uploads/20250930031500.webp','1','5','','105','78','60','999','200','gm','5','1865','\"[]\"','\"[]\"','false','','','','','true','','','','','','','','','','','','','','true','','2025-09-30 15:15:00'),(42,'Orange - Nagpur, Regular (Loose), 1 kg (Approx. 6 - 8 pcs)','api/uploads/20250930041747.webp','2','6','','165','117','100','993','1','kg','5','2150','\"[]\"','\"[]\"','false','','true','','','true','','','','','','','','true','','','','','','true','','2025-09-30 16:17:47'),(43,'Mosambi','api/uploads/20250930041955.webp','2','6','','65','48','35','982','1','kg','5','2150','\"[]\"','\"[]\"','false','true','true','','','','','','','','','','','true','','','','','','true','','2025-09-30 16:19:55'),(44,'Lemon','api/uploads/20250930042246.webp','2','6','','40','35','30','997','250','gm','5','2150','\"[]\"','\"[]\"','false','','','','','','true','','','','','','','','','','','','','true','','2025-09-30 16:22:46'),(45,'Grape fruit - Imported (Loose), 1 pc (Approx. 200 g - 300 g)','api/uploads/20250930042713.webp','2','6','','149','129','100','994','1','piece','5','2150','\"[]\"','\"[]\"','false','','','','','true','','','','','','','','','','','','','','true','','2025-09-30 16:27:13'),(46,'Grape Fruit - Indian (Loose), 1 pc 300gm-500gm','api/uploads/20250930042844.webp','2','6','','94','79','65','998','1','piece','5','2150','\"[]\"','\"[]\"','false','','','','','','','','','','','','','','','','','','','true','','2025-09-30 16:28:44'),(47,'Mandarin Orange','api/uploads/20250930043648.webp','2','6','','349','309','295','998','1','kg','5','2150','\"[]\"','\"[]\"','false','','','','','','','','','','','','','true','','','','','','true','','2025-09-30 16:36:48'),(48,'Pomelo','api/uploads/20250930043837.webp','2','6','','149','136','100','997','1','piece','5','2150','\"[]\"','\"[]\"','false','','','','','','','','','','','','','true','','','','','','true','','2025-09-30 16:38:37'),(49,'Baby Orange','api/uploads/20250930044102.webp','2','6','','149','130','100','997','1','kg','5','2150','\"[]\"','\"[]\"','false','','','','','','','','','','','','','true','','','','','','true','','2025-09-30 16:41:02'),(50,'Alphonso Mango','api/uploads/20250930044539.webp','2','7','','260','215','195','997','1','kg','5','2150','\"[]\"','\"[]\"','false','','','','','','','','','','','','','','','','','','','true','','2025-09-30 16:45:39'),(51,'Dasheri Mango','api/uploads/20250930044741.webp','2','7','','260','205','195','999','1','kg','5','2150','\"[]\"','\"[]\"','false','','','','','','','','','','','','','','','','','','','true','','2025-09-30 16:47:41'),(52,'Langra Mango','api/uploads/20250930045008.webp','2','7','','210','185','160','998','1','kg','5','2150','\"[]\"','\"[]\"','false','','','','','','','','','','','','','','','','','','','true','','2025-09-30 16:50:08'),(53,'Banana Robusta','api/uploads/20250930050222.webp','2','7','','54','45','38','990','6','piece','5','2150','\"[]\"','\"[]\"','false','true','false','','','','','','','','','','','','','','','','','true','','2025-09-30 17:02:22'),(54,'Banana Elaichi / Yelakki','api/uploads/20250930050437.webp','2','7','','105','85','70','999','500','gm','5','2150','\"[]\"','\"[]\"','false','','','','','','','','','','','','','true','','','','','','true','','2025-09-30 17:04:37'),(55,'Banana (Raw Green)','api/uploads/20250930050658.webp','2','7','','105','95','70','999','500','gm','5','2150','\"[]\"','\"[]\"','false','true','','','','','','','','','','','','','','','','','','true','','2025-09-30 17:06:58'),(56,'Papaya','api/uploads/20250930051335.webp','2','7','','86','72','65','999','1','piece','5','2150','\"[]\"','\"[]\"','false','true','','','','','','','','','','','','true','','','','','','true','','2025-09-30 17:13:35'),(57,'Papaya Raw','api/uploads/20250930051552.webp','2','7','','75','49','40','999','1','piece','5','2150','\"[]\"','\"[]\"','false','true','','','','','','','','','','','','','','','','','','true','','2025-09-30 17:15:52'),(58,'Papaya Raw','api/uploads/20250930051927.webp','2','7','','110','89','70','1000','1','piece','5','2150','\"[]\"','\"[]\"','false','','','','','','','true','','','','','','true','','','','','','true','','2025-09-30 17:19:27'),(59,'Guava','api/uploads/20250930052130.webp','2','7','','65','49','35','999','500','gm','5','2150','\"[]\"','\"[]\"','false','','true','','','','','','','','','','','true','','','','','','true','','2025-09-30 17:21:30'),(60,'Strawberry','api/uploads/20250930052413.webp','2','8','','165','125','100','980','200','gm','5','2150','\"[]\"','\"[]\"','false','','','','false','','','','','','','','','','','','','','','true','','2025-09-30 17:24:13'),(61,'Blueberry','api/uploads/20250930052610.webp','2','8','','480','229','200','986','125','gm','5','2150','\"[]\"','\"[]\"','false','','','','','','','','','','','','','','','','','','','true','','2025-09-30 17:26:10'),(62,'Gooseberry (Amla)','api/uploads/20250930052919.webp','2','8','','85','64','55','998','250','gm','5','2150','\"[]\"','\"[]\"','false','','','','','','','','','','','','','true','','','','','','true','','2025-09-30 17:29:19'),(63,'Jamun','api/uploads/20250930053204.webp','2','8','','130','115','100','997','500','gm','5','2150','\"[]\"','\"[]\"','false','false','','','','','','','','','','','','','','','','','','true','','2025-09-30 17:32:04'),(64,'Watermelon Kiran (Tarbooj)','api/uploads/20250930053906.webp','2','9','','110','85','70','999','1','pieces','5','2150','\"[]\"','\"[]\"','false','','false','','','','','','','','','','','','','','','','','true','','2025-09-30 17:39:06'),(65,'Watermelon - Striped, Large, 1 pc 3 kg - 5 kg','api/uploads/20250930054112.webp','2','9','','175','110','70','992','1','pieces','5','2150','\"[]\"','\"[]\"','false','','','','false','','','','','','','','','','','','','','','true','','2025-09-30 17:41:12'),(66,'Muskmelon','api/uploads/20250930054421.webp','2','9','','54','32','25','1000','1','pieces','5','2150','\"[]\"','\"[]\"','false','','','','','','','','','','','','','','','','','','','true','','2025-09-30 17:44:21'),(67,'Pomegranate','api/uploads/20250930054706.webp','2','9','','205','185','165','977','500','gm','5','2150','\"[]\"','\"[]\"','false','','','','false','','','','','','','','','true','','','','','','true','','2025-09-30 17:47:06'),(68,'Sapota','api/uploads/20250930054900.webp','2','9','','115','82','65','998','1','kg','5','2150','\"[]\"','\"[]\"','false','','','','false','','','','','','','','','','','','','','','true','','2025-09-30 17:49:00'),(69,'Custard Apple (Sitaphal)','api/uploads/20250930055103.webp','2','9','','105','89','65','993','1','kg','5','2150','\"[]\"','\"[]\"','false','false','false','','false','','','','','','','','','true','','','','','','true','','2025-09-30 17:51:03'),(70,'Litchi','api/uploads/20250930055426.webp','2','9','','345','285','250','999','500','gm','5','2150','\"[]\"','\"[]\"','false','','','','','','','','','','','','','','','','','','','true','','2025-09-30 17:54:26'),(71,'Apple Shimla','api/uploads/20250930072052.webp','2','10','','180','165','150','996','4','piece','5','2165','\"[]\"','\"[]\"','false','','false','','false','','','','','','','','','','','','','','','true','','2025-09-30 19:20:52'),(72,'Apple Granny Smith','api/uploads/20250930072346.webp','2','10','','134','112','90','999','2','piece','5','2165','\"[]\"','\"[]\"','false','false','false','','','','','true','','true','','','','','','','','','','true','','2025-09-30 19:23:46'),(73,'Red Delicious, 2 pcs (Approx. 260 g - 300 g)','api/uploads/20250930072633.webp','2','10','','110','84','70','999','2','piece','5','2165','\"[]\"','\"[]\"','false','false','','','','','','','','','','','','','','','','','','true','','2025-09-30 19:26:33'),(74,'Fuji, Regular, 4 pcs Approx .550 g - 650 g','api/uploads/20250930072931.webp','2','10','','230','194','160','998','4','piece','5','2165','\"[]\"','\"[]\"','false','false','','','false','','','','','','','','','','','','','','','true','','2025-09-30 19:29:31'),(75,'Pear - Naspathi','api/uploads/20250930073246.webp','2','10','','165','134','100','999','1','kg','5','2165','\"[]\"','\"[]\"','false','','','','false','','','','','','','','','','','','','','','true','','2025-09-30 19:32:46'),(76,'test','api/uploads/20260511034050.webp','3','12','','200','199','123','99','1','kg','3','123','\"[{\\\"iid\\\":1,\\\"ititle\\\":\\\"info\\\",\\\"idescription\\\":\\\"good\\\"},{\\\"iid\\\":2,\\\"ititle\\\":\\\"ketttle\\\",\\\"idescription\\\":\\\"bad\\\"}]\"','\"[{\\\"hid\\\":1,\\\"htitle\\\":\\\"type\\\",\\\"hdescription\\\":\\\"goood\\\"},{\\\"hid\\\":2,\\\"htitle\\\":\\\"type\\\",\\\"hdescription\\\":\\\"bad\\\"}]\"','false','true','false','false','false','false','','true','false','false','false','false','false','false','false','','','','false','true','','2026-05-11 15:40:50'),(77,'peas ','api/uploads/20260826053758.jpg','1','4','','18','15','10','80','500','gm','4','456','\"[]\"','\"[]\"','true','false','','','','','','','','','','','','false','false','','','','','false','','2026-08-26 17:37:58'),(78,'anar','api/uploads/20260928020226.webp','2','10','null','200','150','110','48','1','kg','5','100','\"[{\\\"iid\\\":1,\\\"ititle\\\":\\\"address\\\",\\\"idescription\\\":\\\"main road \\\"}]\"','\"[{\\\"hid\\\":1,\\\"htitle\\\":\\\"type \\\",\\\"hdescription\\\":\\\"mast \\\"}]\"','false','false','','','','','','true','false','true','','','','','','','true','','','true','1234567890','2026-09-27 16:10:19'),(80,'Arbi','api/uploads/20260928024200.jpeg','1','19','null','60','40','30','50','2','kg','4','500','\"[]\"','\"[]\"','false','','','','','','','true','','','','','','','','','','','','true','','2026-09-28 14:42:00'),(81,'Almonds (Badam): Rich in vitamin E, protein, and magnesium for brain and skin health','api/uploads/20260928035506.png','4','20','null','500','450','300','80','2','kg','5','500','\"[]\"','\"[]\"','false','','','','','false','','true','','','','','','','','','','','','true','','2026-09-28 15:55:06'),(82,'Coriander Bunch (Dhaniya Patta)','api/uploads/20261003032356.jpg','11','null','null','56','44','35','26','100','gm','5','500','\"[]\"','\"[]\"','true','false','','','','','','false','true','','','','','','','','','','','true','','2026-10-03 15:12:17'),(83,'Cashew W-240','api/uploads/20261005052824.jpg','4','18','null','350','300','280','10','250','gm','5','250','\"[]\"','\"[]\"','false','true','true','true','true','true','true','true','false','true','true','true','true','false','','','','true','true','true','','2026-10-05 17:28:24'),(84,'Red Apple','api/uploads/20261025124608.jpg','2','10','null','300','250','200','40','1','kg','4','5','[{\"iid\":1,\"ititle\":\"type apple\",\"idescription\":\"original kasmari apple\"},{\"iid\":2,\"ititle\":\"color apple \",\"idescription\":\"red apple organic\"}]','[{\"hid\":1,\"htitle\":\"Type\",\"hdescription\":\"organic\"},{\"hid\":2,\"htitle\":\"test & quality\",\"hdescription\":\"best quality & soft apple\"}]','true','false','false','false','false','false','false','false','false','false','false','false','false','false','false','false','false','false','false','true','','2026-10-25 12:46:08'),(85,'apple ','api/uploads/20261028061905.jpg','2','10','null','500','400','300','50','1','kg','5','4','[{\"iid\":1,\"ititle\":\"type color\",\"idescription\":\"green\"}]','[{\"hid\":1,\"htitle\":\"quality \",\"hdescription\":\"fresh apple \"}]','true','false','false','false','false','false','false','false','false','false','false','false','false','false','false','false','false','false','false','true','','2026-10-28 18:19:05');
/*!40000 ALTER TABLE `product` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `product_img`
--

DROP TABLE IF EXISTS `product_img`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_img` (
  `img_id` int NOT NULL AUTO_INCREMENT,
  `product_id` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `image_path` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  PRIMARY KEY (`img_id`)
) ENGINE=InnoDB AUTO_INCREMENT=244 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `product_img`
--

LOCK TABLES `product_img` WRITE;
/*!40000 ALTER TABLE `product_img` DISABLE KEYS */;
INSERT INTO `product_img` VALUES (1,'1','api/uploads/20250930120809.webp'),(2,'1','api/uploads/image_1759214289_0.webp'),(3,'1','api/uploads/image_1759214289_1.webp'),(4,'1','api/uploads/image_1759214289_2.webp'),(5,'1','api/uploads/image_1759214289_3.webp'),(6,'2','api/uploads/20250930122825.webp'),(7,'2','api/uploads/image_1759215505_0.webp'),(8,'2','api/uploads/image_1759215505_1.webp'),(9,'2','api/uploads/image_1759215505_2.webp'),(10,'2','api/uploads/image_1759215505_3.webp'),(11,'3','api/uploads/20250930123009.webp'),(12,'3','api/uploads/image_1759215609_0.webp'),(13,'4','api/uploads/20250930125609.webp'),(14,'4','api/uploads/image_1759217169_0.webp'),(15,'4','api/uploads/image_1759217169_1.webp'),(16,'5','api/uploads/20250930125847.webp'),(17,'5','api/uploads/image_1759217327_0.webp'),(18,'5','api/uploads/image_1759217327_1.webp'),(19,'5','api/uploads/image_1759217327_2.webp'),(20,'5','api/uploads/image_1759217327_3.webp'),(21,'6','api/uploads/20250930010103.webp'),(22,'6','api/uploads/image_1759217463_0.webp'),(23,'6','api/uploads/image_1759217463_1.webp'),(24,'6','api/uploads/image_1759217463_2.webp'),(25,'6','api/uploads/image_1759217463_3.webp'),(26,'7','api/uploads/20250930010716.webp'),(27,'7','api/uploads/image_1759217836_0.webp'),(28,'7','api/uploads/image_1759217836_1.webp'),(29,'7','api/uploads/image_1759217836_2.webp'),(30,'7','api/uploads/image_1759217836_3.webp'),(31,'7','api/uploads/image_1759217836_4.webp'),(32,'8','api/uploads/20250930011055.webp'),(33,'8','api/uploads/image_1759218055_0.webp'),(34,'8','api/uploads/image_1759218055_1.webp'),(35,'9','api/uploads/20250930011252.webp'),(36,'9','api/uploads/image_1759218172_0.webp'),(37,'9','api/uploads/image_1759218172_1.webp'),(38,'10','api/uploads/20250930011446.webp'),(39,'10','api/uploads/image_1759218286_0.webp'),(40,'10','api/uploads/image_1759218286_1.webp'),(41,'11','api/uploads/20250930012142.webp'),(42,'11','api/uploads/image_1759218702_0.webp'),(43,'11','api/uploads/image_1759218702_1.webp'),(44,'12','api/uploads/20250930013130.webp'),(45,'12','api/uploads/image_1759219290_0.webp'),(46,'12','api/uploads/image_1759219290_1.webp'),(47,'13','api/uploads/20250930013343.webp'),(48,'13','api/uploads/image_1759219423_0.webp'),(49,'13','api/uploads/image_1759219423_1.webp'),(50,'14','api/uploads/20250930013537.webp'),(51,'14','api/uploads/image_1759219537_0.webp'),(52,'14','api/uploads/image_1759219537_1.webp'),(53,'15','api/uploads/20250930013704.webp'),(54,'15','api/uploads/image_1759219624_0.webp'),(55,'15','api/uploads/image_1759219624_1.webp'),(56,'16','api/uploads/20250930014042.webp'),(57,'16','api/uploads/image_1759219842_0.webp'),(58,'16','api/uploads/image_1759219842_1.webp'),(59,'17','api/uploads/20250930014215.webp'),(60,'17','api/uploads/image_1759219935_0.webp'),(61,'17','api/uploads/image_1759219935_1.webp'),(62,'17','api/uploads/image_1759219935_2.webp'),(63,'18','api/uploads/20250930014627.webp'),(64,'18','api/uploads/image_1759220187_0.webp'),(65,'18','api/uploads/image_1759220187_1.webp'),(66,'18','api/uploads/image_1759220187_2.webp'),(67,'19','api/uploads/20250930014648.webp'),(68,'19','api/uploads/image_1759220208_0.webp'),(69,'19','api/uploads/image_1759220208_1.webp'),(70,'19','api/uploads/image_1759220208_2.webp'),(71,'20','api/uploads/20250930014820.webp'),(72,'20','api/uploads/image_1759220300_0.webp'),(73,'20','api/uploads/image_1759220300_1.webp'),(74,'20','api/uploads/image_1759220300_2.webp'),(75,'21','api/uploads/20250930014844.webp'),(76,'21','api/uploads/image_1759220324_0.webp'),(77,'21','api/uploads/image_1759220324_1.webp'),(78,'21','api/uploads/image_1759220324_2.webp'),(79,'22','api/uploads/20250930015026.webp'),(80,'22','api/uploads/image_1759220426_0.webp'),(81,'22','api/uploads/image_1759220426_1.webp'),(82,'23','api/uploads/20250930015227.webp'),(83,'23','api/uploads/image_1759220547_0.webp'),(84,'24','api/uploads/20250930015520.webp'),(85,'24','api/uploads/image_1759220720_0.webp'),(86,'24','api/uploads/image_1759220720_1.webp'),(87,'25','api/uploads/20250930015858.webp'),(88,'25','api/uploads/image_1759220938_0.webp'),(89,'25','api/uploads/image_1759220938_1.webp'),(90,'26','api/uploads/20250930020305.webp'),(91,'26','api/uploads/image_1759221185_0.webp'),(92,'26','api/uploads/image_1759221185_1.webp'),(93,'27','api/uploads/20250930020509.webp'),(94,'27','api/uploads/image_1759221309_0.webp'),(95,'27','api/uploads/image_1759221309_1.webp'),(96,'28','api/uploads/20250930021408.webp'),(97,'28','api/uploads/image_1759221848_0.webp'),(98,'29','api/uploads/20250930021605.webp'),(99,'29','api/uploads/image_1759221965_0.webp'),(100,'29','api/uploads/image_1759221965_1.webp'),(101,'30','api/uploads/20250930021825.webp'),(102,'30','api/uploads/image_1759222105_0.webp'),(103,'30','api/uploads/image_1759222105_1.webp'),(104,'31','api/uploads/20250930022130.webp'),(105,'31','api/uploads/image_1759222290_0.webp'),(106,'32','api/uploads/20250930023951.webp'),(107,'32','api/uploads/image_1759223391_0.webp'),(108,'32','api/uploads/image_1759223391_1.webp'),(109,'33','api/uploads/20250930024359.webp'),(110,'33','api/uploads/image_1759223639_0.webp'),(111,'34','api/uploads/20250930024642.webp'),(112,'34','api/uploads/image_1759223810_0.webp'),(113,'34','api/uploads/image_1759223810_1.webp'),(114,'34','api/uploads/image_1759223810_2.webp'),(115,'35','api/uploads/20250930024916.webp'),(116,'35','api/uploads/image_1759223956_0.webp'),(117,'35','api/uploads/image_1759223956_1.webp'),(118,'36','api/uploads/20250930025255.webp'),(119,'36','api/uploads/image_1759224175_0.webp'),(120,'36','api/uploads/image_1759224175_1.webp'),(121,'37','api/uploads/20250930025549.webp'),(122,'37','api/uploads/image_1759224349_0.webp'),(123,'38','api/uploads/20250930025924.webp'),(124,'38','api/uploads/image_1759224564_0.webp'),(125,'39','api/uploads/20250930030514.webp'),(126,'39','api/uploads/image_1759224914_0.webp'),(127,'39','api/uploads/image_1759224914_1.webp'),(128,'40','api/uploads/20250930030821.webp'),(129,'40','api/uploads/image_1759225101_0.webp'),(130,'41','api/uploads/20250930031500.webp'),(131,'41','api/uploads/image_1759225500_0.webp'),(132,'41','api/uploads/image_1759225500_1.webp'),(133,'42','api/uploads/20250930041747.webp'),(134,'42','api/uploads/image_1759229267_0.webp'),(135,'43','api/uploads/20250930041955.webp'),(136,'43','api/uploads/image_1759229395_0.webp'),(137,'43','api/uploads/image_1759229395_1.webp'),(138,'44','api/uploads/20250930042246.webp'),(139,'44','api/uploads/image_1759229566_0.webp'),(140,'45','api/uploads/20250930042713.webp'),(141,'45','api/uploads/image_1759229833_0.webp'),(142,'46','api/uploads/20250930042844.webp'),(143,'46','api/uploads/image_1759229924_0.webp'),(144,'46','api/uploads/image_1759229924_1.webp'),(145,'47','api/uploads/20250930043648.webp'),(146,'47','api/uploads/image_1759230408_0.webp'),(147,'48','api/uploads/20250930043837.webp'),(148,'48','api/uploads/image_1759230517_0.webp'),(149,'49','api/uploads/20250930044102.webp'),(150,'49','api/uploads/image_1759230662_0.webp'),(151,'50','api/uploads/20250930044539.webp'),(152,'50','api/uploads/image_1759230939_0.webp'),(153,'51','api/uploads/20250930044741.webp'),(154,'51','api/uploads/image_1759231061_0.webp'),(155,'51','api/uploads/image_1759231061_1.webp'),(156,'52','api/uploads/20250930045008.webp'),(157,'52','api/uploads/image_1759231208_0.webp'),(158,'52','api/uploads/image_1759231208_1.webp'),(159,'53','api/uploads/20250930050222.webp'),(160,'53','api/uploads/image_1759231942_0.webp'),(161,'53','api/uploads/image_1759231942_1.webp'),(162,'53','api/uploads/image_1759231942_2.webp'),(163,'54','api/uploads/20250930050437.webp'),(164,'54','api/uploads/image_1759232077_0.webp'),(165,'54','api/uploads/image_1759232077_1.webp'),(166,'54','api/uploads/image_1759232077_2.webp'),(167,'55','api/uploads/20250930050658.webp'),(168,'55','api/uploads/image_1759232218_0.webp'),(169,'55','api/uploads/image_1759232218_1.webp'),(170,'55','api/uploads/image_1759232218_2.webp'),(171,'56','api/uploads/20250930051335.webp'),(172,'56','api/uploads/image_1759232615_0.webp'),(173,'56','api/uploads/image_1759232615_1.webp'),(174,'57','api/uploads/20250930051552.webp'),(175,'57','api/uploads/image_1759232752_0.webp'),(176,'57','api/uploads/image_1759232752_1.webp'),(177,'58','api/uploads/20250930051927.webp'),(178,'58','api/uploads/image_1759232967_0.webp'),(179,'58','api/uploads/image_1759232967_1.webp'),(180,'58','api/uploads/image_1759232967_2.webp'),(181,'59','api/uploads/20250930052130.webp'),(182,'59','api/uploads/image_1759233090_0.webp'),(183,'59','api/uploads/image_1759233090_1.webp'),(184,'60','api/uploads/20250930052413.webp'),(185,'60','api/uploads/image_1759233253_0.webp'),(186,'61','api/uploads/20250930052610.webp'),(187,'61','api/uploads/image_1759233370_0.webp'),(188,'61','api/uploads/image_1759233370_1.webp'),(189,'62','api/uploads/20250930052919.webp'),(190,'62','api/uploads/image_1759233559_0.webp'),(191,'63','api/uploads/20250930053204.webp'),(192,'63','api/uploads/image_1759233724_0.webp'),(193,'64','api/uploads/20250930053906.webp'),(194,'64','api/uploads/image_1759234146_0.webp'),(195,'64','api/uploads/image_1759234146_1.webp'),(196,'65','api/uploads/20250930054112.webp'),(197,'65','api/uploads/image_1759234272_0.webp'),(198,'66','api/uploads/20250930054421.webp'),(199,'66','api/uploads/image_1759234461_0.webp'),(200,'66','api/uploads/image_1759234461_1.webp'),(201,'66','api/uploads/image_1759234461_2.webp'),(202,'67','api/uploads/20250930054706.webp'),(203,'67','api/uploads/image_1759234626_0.webp'),(204,'68','api/uploads/20250930054900.webp'),(205,'68','api/uploads/image_1759234740_0.webp'),(206,'68','api/uploads/image_1759234740_1.webp'),(207,'69','api/uploads/20250930055103.webp'),(208,'69','api/uploads/image_1759234863_0.webp'),(209,'69','api/uploads/image_1759234863_1.webp'),(210,'70','api/uploads/20250930055426.webp'),(211,'70','api/uploads/image_1759235066_0.webp'),(212,'71','api/uploads/20250930072052.webp'),(213,'71','api/uploads/image_1759240252_0.webp'),(214,'71','api/uploads/image_1759240252_1.webp'),(215,'72','api/uploads/20250930072346.webp'),(216,'72','api/uploads/image_1759240426_0.webp'),(217,'72','api/uploads/image_1759240426_1.webp'),(218,'73','api/uploads/20250930072633.webp'),(219,'73','api/uploads/image_1759240593_0.webp'),(220,'73','api/uploads/image_1759240593_1.webp'),(221,'74','api/uploads/20250930072931.webp'),(222,'74','api/uploads/image_1759240771_0.webp'),(223,'74','api/uploads/image_1759240771_1.webp'),(224,'75','api/uploads/20250930073246.webp'),(225,'75','api/uploads/image_1759240966_0.webp'),(226,'75','api/uploads/image_1759240966_1.webp'),(227,'75','api/uploads/image_1759240966_2.webp'),(228,'76','api/uploads/20260511034050.webp'),(229,'77','api/uploads/20260826053758.jpg'),(230,'78','api/uploads/20260928020226.webp'),(231,'78','api/uploads/image_1790505619_0.webp'),(232,'78','api/uploads/image_1790505619_1.webp'),(233,'79','api/uploads/20260927041550.webp'),(234,'79','api/uploads/image_1790505950_0.webp'),(235,'79','api/uploads/image_1790505950_1.webp'),(236,'80','api/uploads/20260928024200.jpeg'),(237,'81','api/uploads/20260928035506.png'),(238,'82','api/uploads/20261003032356.jpg'),(240,'82','api/uploads/image_1791021311_0.jpg'),(241,'83','api/uploads/20261005052824.jpg'),(242,'84','api/uploads/20261025124608.jpg'),(243,'85','api/uploads/20261028061905.jpg');
/*!40000 ALTER TABLE `product_img` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `refrel_history`
--

DROP TABLE IF EXISTS `refrel_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `refrel_history` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `refrel_code` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `refrel_by` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `refrel_amount` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `dor` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `refrel_history`
--

LOCK TABLES `refrel_history` WRITE;
/*!40000 ALTER TABLE `refrel_history` DISABLE KEYS */;
/*!40000 ALTER TABLE `refrel_history` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `shop_info`
--

DROP TABLE IF EXISTS `shop_info`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `shop_info` (
  `id` int NOT NULL AUTO_INCREMENT,
  `latitude` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `longitude` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `distance` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `apiKey` varchar(300) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `shop_info`
--

LOCK TABLES `shop_info` WRITE;
/*!40000 ALTER TABLE `shop_info` DISABLE KEYS */;
INSERT INTO `shop_info` VALUES (1,'23.3393562','85.3161996','3','AIzaSyA1Kj7UYcHrOCsN2R4U-MWGijJj_DPLpH8');
/*!40000 ALTER TABLE `shop_info` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `subcategory`
--

DROP TABLE IF EXISTS `subcategory`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `subcategory` (
  `id` int NOT NULL AUTO_INCREMENT,
  `under_category` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `image_path` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `title1` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `title2` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `title3` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `title4` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `title5` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `title6` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'false',
  `date` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `subcategory`
--

LOCK TABLES `subcategory` WRITE;
/*!40000 ALTER TABLE `subcategory` DISABLE KEYS */;
INSERT INTO `subcategory` VALUES (1,'1','Leafy Greens','api/uploads/20250930113750.webp','true','true','false','true','false','false','false','2025-09-30 11:37:50'),(2,'1','Root Vegetables','api/uploads/20250930114453.webp','true','true','false','true','false','false','false','2025-09-30 11:44:53'),(3,'1','Gourds & Pumpkins','api/uploads/20250930114936.webp','true','true','false','true','false','false','false','2025-09-30 11:49:36'),(4,'1','Beans & Peas','api/uploads/20250930115959.webp','true','false','false','true','false','false','false','2025-09-30 11:59:59'),(5,'1','Exotic Veggies','api/uploads/20250930120322.webp','true','true','false','false','false','false','false','2025-09-30 12:03:22'),(6,'2','Citrus Fruits','api/uploads/20250930033209.webp','true','true','false','false','true','false','false','2025-09-30 15:32:09'),(7,'2','Tropical Fruits','api/uploads/20250930035142.webp','true','true','false','false','true','false','false','2025-09-30 15:51:42'),(8,'2','Berries','api/uploads/20250930035430.webp','true','true','false','false','true','false','false','2025-09-30 15:54:30'),(9,'2','Seasonal Fruits','api/uploads/20250930035817.webp','true','false','false','false','true','false','false','2025-09-30 15:58:17'),(10,'2','Apples & Pears','api/uploads/20250930040227.webp','true','true','false','false','true','false','false','2025-09-30 16:02:27'),(11,'3','Organic Leafy Greens','api/uploads/20251001082948.webp','true','false','false','false','false','false','false','2025-10-01 08:29:48'),(12,'3','Organic Fruits','api/uploads/20251001083340.webp','true','true','false','false','true','false','false','2025-10-01 08:33:40'),(13,'3','Organic Root Vegetables','api/uploads/20251001092319.webp','true','false','false','true','false','false','false','2025-10-01 09:23:19'),(14,'3','Organic Herbs','api/uploads/20251001092652.webp','true','false','false','false','false','false','false','2025-10-01 09:26:52'),(15,'4','Onion & Garlic','api/uploads/20251001093808.webp','true','false','false','true','false','false','false','2025-10-01 09:38:08'),(16,'4','Potato & Roots','api/uploads/20251001094542.webp','true','false','false','true','false','false','false','2025-10-01 09:45:42'),(17,'4','Tomato & Chili','api/uploads/20251001102146.webp','true','false','false','true','true','false','false','2025-10-01 10:21:46'),(18,'4','CASHEW','api/uploads/20260924023737.webp','true','true','false','false','true','true','false','2026-09-24 14:37:37'),(19,'1','arbi vegetable','api/uploads/20260928023752.jpeg','true','false','false','false','false','false','false','2026-09-28 14:37:52'),(20,'4','Nuts','api/uploads/20260928033525.png','true','true','false','false','false','false','false','2026-09-28 15:35:25');
/*!40000 ALTER TABLE `subcategory` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `support_faqs_settings`
--

DROP TABLE IF EXISTS `support_faqs_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `support_faqs_settings` (
  `id` int NOT NULL,
  `phone_number` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '+91 92627 09660',
  `phone_raw` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '919262709660',
  `phone_timing` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '7 Days a Week (6 AM - 11 PM)',
  `email_address` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'support@ratiramfresh.com',
  `email_timing` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Avg response ~15 mins',
  `faqs_json` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `store_address` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `social_facebook` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT '',
  `social_instagram` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT '',
  `social_twitter` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT '',
  `social_youtube` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT '',
  `social_whatsapp` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT '',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `support_faqs_settings`
--

LOCK TABLES `support_faqs_settings` WRITE;
/*!40000 ALTER TABLE `support_faqs_settings` DISABLE KEYS */;
INSERT INTO `support_faqs_settings` VALUES (1,'+91 92627 09660','919262709660','7 Days a Week (6 AM - 11 PM)','support@fresh.mtechnova.in','Avg response ~15 mins','[{\"id\":\"1\",\"q\":\"How fast will my order arrive?\",\"a\":\"MTN Fresh delivers farm-fresh fruits, vegetables, and daily essentials quickly and safely right to your doorstep in active service zones.\"},{\"id\":\"2\",\"q\":\"What if fruits or veggies are not fresh?\",\"a\":\"We have a No-Questions-Asked 100% Replacement or Instant Refund Guarantee! If any item is damaged or not fresh, contact us within 2 hours.\"},{\"id\":\"3\",\"q\":\"Is there a minimum order amount for free delivery?\",\"a\":\"All orders above ₹299 get 100% FREE Delivery! Orders below ₹299 have a small delivery fee of ₹25.\"},{\"id\":\"4\",\"q\":\"How do I track my live order?\",\"a\":\"Go to the \\\"Orders\\\" tab in the bottom bar to view live order status and driver location update.\"},{\"id\":\"5\",\"q\":\"How do refunds work for canceled items?\",\"a\":\"Refunds are credited instantly to your MTN Wallet or to your original payment mode within 2 hours.\"}]','2026-10-25 08:41:11','Shri Yamuna Apartment, First Floor, Opposite Bodraj Helmet World, Niwaranpur, Railway Overbridge, Forest Colony, Ranchi, Jharkhand 834001','https://facebook.com/mtnfresh','https://instagram.com/mtnfresh','https://x.com/mtnfresh','https://youtube.com/@mtnfresh','');
/*!40000 ALTER TABLE `support_faqs_settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `time_slot`
--

DROP TABLE IF EXISTS `time_slot`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `time_slot` (
  `id` int NOT NULL AUTO_INCREMENT,
  `slot` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `amount` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `dor` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=26 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `time_slot`
--

LOCK TABLES `time_slot` WRITE;
/*!40000 ALTER TABLE `time_slot` DISABLE KEYS */;
INSERT INTO `time_slot` VALUES (14,'8:00 AM - 11:00 AM','',''),(20,'11:00 AM - 1:00 PM','',''),(21,'1:00 PM - 3:00 PM','',''),(22,'3:00 PM - 5:00 PM','',''),(23,'5:00 PM - 7:00 PM','','');
/*!40000 ALTER TABLE `time_slot` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user`
--

DROP TABLE IF EXISTS `user`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user` (
  `user_id` int NOT NULL AUTO_INCREMENT,
  `full_name` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `mobile` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `password` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `refrel_code` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `wallet_balance` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `device_id` varchar(1000) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_mode` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `status` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `date` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=23 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user`
--

LOCK TABLES `user` WRITE;
/*!40000 ALTER TABLE `user` DISABLE KEYS */;
INSERT INTO `user` VALUES (1,'DBI MART','1234512345','DBImart@gmail.com','12345','DBI4456','0','','','true','2026-09-23 12:07:52'),(2,'Dbi','1234567890','dbi@gmail.com','dbi321','DBI3239','0','','','true','2026-09-23 12:20:56'),(3,'Krishna Sahani','9927991498','krishansahani1990@gmail.com','Daksh@516','DBI3464','0','','','true','2026-09-24 10:11:55'),(4,'Test','9999999999','test@example.com','newpass123','DBI2392','0','','','true','2026-09-30 15:47:09'),(5,'Abhi Kumar','1122334455','abhikumar2u@gmail.com','123456','DBI5702','0','','','true','2026-09-30 15:53:40'),(6,'Akshat','1234567899','abhikumar4u@gmail.com','123456','DBI6517','0','cDDhurZFRk6BBkQrcqE2N9:APA91bFy_0yjXW0GwGWBBIr7xM_mJXBZBhRm0WYDaSV4mxN3UjWBiwQkOD__uXWEhZPZ4o-VUzqgj_bm-_zYYxxUdI9AQg4IolHtdgBzJkaJnL1e8OLSyU8','','true','2026-09-30 17:27:56'),(7,'Karan','9988776655','karan@gmail.com','123456','DBI4429','0','','','true','2026-09-30 18:55:34'),(8,'Rohan kumar','3344556677','rohan@gmail.com','qwerty','DBI6020','0','','','true','2026-09-30 19:12:42'),(9,'Dbi','1234567898','dbi@gmail.comd','Dbi321','DBI8303','0','','','true','2026-10-05 10:40:46'),(10,'Dbi','1234567891','dbi001@gmail.com','Dbi321','DBI8566','0','','','true','2026-10-08 14:40:40'),(11,'Hask','7544030222','haskdeveloper@gmail.com','1234567','DBI6731','0','eGZQoK6jRxSCStuRG1c8ky:APA91bFkmaWSrkyOW6uVkZYWtBoP5Wud5DBaxDTAhHrFKUg5Ejq0TuK9QItF2cXA7LiPz5SL-_Y6z_6lB7vf1CdjRpXU84o-J96Pz1PHvy3HU6DyKe7XJnw','','true','2026-10-08 16:42:58'),(12,'Test User','9999988888','testuser123@ratiram.com','123456','DBI6762','0','','','true','2026-10-08 16:57:22'),(14,'Akshat','7870777718','akshatkumar2u@gmail.com','123456','DBI5403','0','','','true','2026-10-08 17:09:19'),(15,'Akshat Tester','9123456780','akshattest@gmail.com','123456','DBI7538','0','','','true','2026-10-08 17:15:32'),(16,'Saba','9262709660','dbicaller01@gmail.com','123456','DBI7011','0','','','true','2026-10-08 17:30:42'),(17,'Dbi','8271232935','dbi01@gmail.com','Dbi321','DBI7820','0','','','true','2026-10-09 18:22:27'),(20,'abhi','0987654321','abhi@gmail.com','123456','DBI9473','0','','','true','2026-10-24 11:13:33'),(21,'Karan','9933552211','karam@gmail.com','123456','DBI5134','0','','','true','2026-10-24 12:46:05'),(22,'Its Karan','5566778899','karan2@gmail.com','123456','DBI4269','0','','','true','2026-10-24 16:19:48');
/*!40000 ALTER TABLE `user` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `varient`
--

DROP TABLE IF EXISTS `varient`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `varient` (
  `vid` int NOT NULL AUTO_INCREMENT,
  `product_id` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `v_mrp` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `v_seliing_price` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `v_purchase_price` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `v_stock` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `v_quantity` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `v_unit` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`vid`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `varient`
--

LOCK TABLES `varient` WRITE;
/*!40000 ALTER TABLE `varient` DISABLE KEYS */;
INSERT INTO `varient` VALUES (1,'12','100','80','60','998','2','kg'),(2,'12','150','120','100','100','3','kg'),(3,'12','200','150','130','100','4','kg'),(4,'77','36','30','20','80','1','kg'),(5,'82','120','88','75','100','200','gm'),(6,'12','400','335','280','700','5','kg'),(7,'84','600','500','450','50','2','kg'),(8,'85','','','2','50','','');
/*!40000 ALTER TABLE `varient` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `whatsapp_settings`
--

DROP TABLE IF EXISTS `whatsapp_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `whatsapp_settings` (
  `id` int NOT NULL,
  `phone_number` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '919262709660',
  `display_phone` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '+91 92627 09660',
  `hero_title` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Chat Directly on WhatsApp',
  `hero_subtitle` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `default_message` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `timing_title` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '10:00 AM – 7:00 PM',
  `timing_subtitle` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Available 7 Days a week',
  `response_title` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '< 5 Min Response',
  `response_subtitle` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Instant human support',
  `topics_json` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `whatsapp_settings`
--

LOCK TABLES `whatsapp_settings` WRITE;
/*!40000 ALTER TABLE `whatsapp_settings` DISABLE KEYS */;
INSERT INTO `whatsapp_settings` VALUES (1,'919262709660','+91 92627 09660','Chat with MTN Fresh','Direct line: +91 92627 09660 • Get superfast replies from our dedicated MTN Fresh care team within 2–5 minutes.','Hello MTN Fresh! I would like to chat with customer support','10:00 AM – 7:00 PM','Available 7 Days a week','< 5 Min Response','Instant human support','[{\"id\":\"1\",\"icon\":\"cube-outline\",\"title\":\"Order Status & Tracking\",\"subtitle\":\"Track your live delivery or report missing items\",\"message\":\"Hello MTN Fresh Support! I need help with my recent order status.\"},{\"id\":\"2\",\"icon\":\"gift-outline\",\"title\":\"Custom Fruit Basket Order\",\"subtitle\":\"Corporate gifting & personalized fruit arrangements\",\"message\":\"Hello MTN Fresh! I would like to customize a premium gift basket.\"},{\"id\":\"3\",\"icon\":\"cash-refund\",\"title\":\"Refunds & Returns\",\"subtitle\":\"Instant resolution for damaged or unsatisfied items\",\"message\":\"Hello MTN Fresh! I would like to request assistance regarding a return/refund.\"},{\"id\":\"4\",\"icon\":\"chatbubbles-outline\",\"title\":\"General Inquiries & Feedback\",\"subtitle\":\"Ask about product availability, suggestions or offers\",\"message\":\"Hello MTN Fresh! I have an inquiry regarding your products and delivery.\"}]','2026-10-28 11:54:41');
/*!40000 ALTER TABLE `whatsapp_settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `wishlist`
--

DROP TABLE IF EXISTS `wishlist`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `wishlist` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `product_id` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `product_name` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT '',
  `price` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT '0',
  `discount_price` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT '0',
  `discount` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT '',
  `image` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT '',
  `weight` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT '',
  `category` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT '',
  `in_stock` tinyint(1) DEFAULT '1',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_user_product` (`user_id`,`product_id`)
) ENGINE=InnoDB AUTO_INCREMENT=52 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `wishlist`
--

LOCK TABLES `wishlist` WRITE;
/*!40000 ALTER TABLE `wishlist` DISABLE KEYS */;
INSERT INTO `wishlist` VALUES (8,'+91 3344556677','10','Basil Leaves (Tulsi)','45','60','25% OFF','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930011446.webp','100 gm','',1,'2026-10-02 08:32:14'),(25,'+91 1234567899','1','Spinach - Cleaned, without roots','35','40','13% OFF','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930120809.webp','500 gm','',1,'2026-10-04 07:00:30'),(31,'+91 1234567899','65','Watermelon - Striped, Large, 1 pc 3 kg - 5 kg','110','175','37% OFF','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930054112.webp','1 pieces','',1,'2026-10-04 12:25:17'),(41,'+91 1122334455','75','Pear - Naspathi','134','165','','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930073246.webp','1 kg','',1,'2026-10-06 20:29:01'),(42,'+91 1122334455','59','Guava','49','65','','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930052130.webp','500 gm','',1,'2026-10-06 20:29:01'),(43,'+91 1122334455','40','Baby Corn','119','145','','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930030821.webp','500 gm','',1,'2026-10-06 20:29:02'),(47,'+91 1234567899','2','Coriander leaves','24','30','20% OFF','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930122825.webp','100 gm','',1,'2026-10-07 08:48:31'),(48,'+91 1234567899','45','Grape fruit - Imported (Loose), 1 pc (Approx. 200 g - 300 g)','129','149','','https://digitalbrightindia.com/ecommerce/ratiramfresh2/dashboard/api/uploads/20250930042713.webp','1 piece','',1,'2026-10-09 03:46:23');
/*!40000 ALTER TABLE `wishlist` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-10-29  5:54:33
