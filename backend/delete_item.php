<?php
require 'db.php';

// Ambil ID dari URL query string
$id = $_GET['id'] ?? 0;

// Jika tidak ada di $_GET, coba ambil dari permintaan DELETE
if (!$id) {
    // Parse request URL untuk mendapatkan parameter query
    $requestUri = $_SERVER['REQUEST_URI'];
    $queryString = parse_url($requestUri, PHP_URL_QUERY);
    if ($queryString) {
        parse_str($queryString, $params);
        $id = $params['id'] ?? 0;
    }
}

// Jika masih tidak ada, coba baca dari input stream untuk permintaan DELETE
if (!$id) {
    parse_str(file_get_contents('php://input'), $deleteParams);
    $id = $deleteParams['id'] ?? 0;
}

if ($id) {
    try {
        $stmt = $pdo->prepare("DELETE FROM menu_items WHERE id = :id");
        $stmt->execute([':id' => $id]);
        
        // Cek apakah baris terpengaruh
        if ($stmt->rowCount() > 0) {
            echo "Item berhasil dihapus.";
        } else {
            http_response_code(404);
            echo "Item tidak ditemukan.";
        }
    } catch (PDOException $e) {
        http_response_code(500);
        echo "Gagal hapus: " . $e->getMessage();
    }
} else {
    http_response_code(400);
    echo "ID tidak valid.";
}
?>
