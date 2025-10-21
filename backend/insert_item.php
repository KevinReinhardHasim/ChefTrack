<?php
// admin
require 'db.php';
require 'cloudinary_config.php';

$name = $_POST['name'] ?? '';
$price = $_POST['price'] ?? '';
// $stocks = $_POST['stocks'] ?? '';
$category = $_POST['category'] ?? '';

$image_path = '';

if (!empty($_FILES['image']['name'])) {
    // Upload ke Cloudinary
    $upload_result = uploadToCloudinary($_FILES['image']['tmp_name']);
    
    if ($upload_result['success']) {
        // Simpan URL gambar dari Cloudinary
        $image_path = $upload_result['url'];
    } else {
        echo "Upload gambar gagal: " . $upload_result['error'];
        exit;
    }
}

if ($name !== '' && $price !=='') {
    try {
        $stmt = $pdo->prepare("INSERT INTO menu_items (name, price, category, image_path) VALUES (:name, :price, :category, :image_path)");
        $stmt->execute([
            ':name' => $name,
            ':price' => $price,
            // ':stocks' => $stocks, // TOD0 nanti diapus keknya
            ':category' => $category,
            ':image_path' => $image_path
        ]);
        echo "Item berhasil ditambahkan!";
    } catch (PDOException $e) {
        echo "Gagal menambahkan item: " . $e->getMessage();
    }
} else {
    echo "Semua field wajib diisi.";
}
?>
