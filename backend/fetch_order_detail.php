<?php
require 'db.php';

try {
    // fetch order_list
    $order_number = $_GET['order_number'] ?? null;

    if (!$order_number) throw new Exception("Order number tidak valid.");

    $stmt = $pdo->prepare("
        SELECT mi.id, mi.name, mi.price, ol.quantity AS qty, ol.status
        FROM order_list ol
        JOIN menu_items mi ON mi.id = ol.item_id
        WHERE ol.order_number = :order_number
    ");
    $stmt->execute(['order_number' => $order_number]);
    $items = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        "success" => true,
        "items" => $items
    ]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => $e->getMessage()]);
}
