<?php
require 'db.php';
require 'cloudinary_config.php';

$id = $_POST['id'] ?? '';
$name = $_POST['name'] ?? '';
$price = $_POST['price'] ?? '';
$stocks = $_POST['stocks'] ?? '';
$category = $_POST['category'] ?? '';

$image_path = '';

// Proses upload jika ada gambar baru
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

if ($id !== '' && $name !== '' && $price !== '' && $stocks !== '') {
    try {
        $sql = "UPDATE menu_items SET name = :name, price = :price, stocks = :stocks, category = :category, created_at = CURRENT_TIMESTAMP";

        if ($image_path !== '') {
            $sql .= ", image_path = :image_path";
        }

        $sql .= " WHERE id = :id";

        $stmt = $pdo->prepare($sql);

        $params = [
            ':id' => $id,
            ':name' => $name,
            ':price' => $price,
            ':stocks' => $stocks,
            ':category' => $category
        ];

        if ($image_path !== '') {
            $params[':image_path'] = $image_path;
        }

        $stmt->execute($params);
        echo "Item berhasil diperbarui!";
    } catch (PDOException $e) {
        echo "Gagal update item: " . $e->getMessage();
    }
} else {
    echo "Semua field wajib diisi.";
}
?>
