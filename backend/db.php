<?php
// Aktifkan tampilan error
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

// Konfigurasi koneksi menggunakan variabel lingkungan atau nilai default
$host = getenv('DB_HOST') ?: "localhost"; 
$dbname = getenv('DB_NAME') ?: "db_chefftrack"; 
$user = getenv('DB_USER') ?: "postgres"; 
$port = getenv('DB_PORT') ?: "5433"; 
$password = getenv('DB_PASSWORD') ?: "123456"; 

try {
    $pdo = new PDO("pgsql:host=$host;port=$port;dbname=$dbname", $user, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    // echo "Koneksi berhasil";
} catch (PDOException $e) {
    echo "Koneksi gagal: " . $e->getMessage();
    exit;
}
?>
