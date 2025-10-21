<?php
ini_set('display_errors', 1);
error_reporting(E_ALL);

require 'db.php';

try {
    // fetch untuk menu items db
    $stmt = $pdo->query("SELECT id, name, price, stocks, category, image_path, created_at FROM menu_items ORDER BY created_at DESC");
    $items = $stmt->fetchAll(PDO::FETCH_ASSOC);

    header('Content-Type: application/json');
    echo json_encode($items);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["error" => $e->getMessage()]);
}
