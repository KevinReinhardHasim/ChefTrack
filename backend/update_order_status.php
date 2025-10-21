<?php
require 'db.php';

try {
    $data = json_decode(file_get_contents("php://input"), true);
    $order_number = $data['order_number'] ?? null;
    $status = $data['status'] ?? null;

    if (!$order_number || !$status) throw new Exception("Data tidak lengkap.");

    $stmt = $pdo->prepare("UPDATE order_list SET status = :status WHERE order_number = :order_number");
    $stmt->execute([
        'status' => $status,
        'order_number' => $order_number
    ]);

    echo json_encode(['success' => true]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
