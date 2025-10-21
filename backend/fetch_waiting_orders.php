<?php
require 'db.php';

try {
    // fetch order_list
    // $stmt = $pdo->prepare("SELECT DISTINCT order_number FROM order_list WHERE status IN ('Waiting', 'PROGRESS', 'DONE') ORDER BY order_number DESC");
    $stmt = $pdo->prepare("SELECT DISTINCT order_number FROM order_list WHERE status IN ('Waiting', 'PROGRESS', 'WAITING') ORDER BY order_number ASC");
    $stmt->execute();
    $orders = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo json_encode($orders);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["error" => $e->getMessage()]);
}
