<?php
require 'db.php';

try {
    $input = json_decode(file_get_contents("php://input"), true);
    $order_number = $input["order_number"] ?? null;

    if (!$order_number) throw new Exception("Nomor order tidak valid.");

    $stmt = $pdo->prepare("DELETE FROM order_list WHERE order_number = :order_number AND status = 'Waiting'");
    $stmt->execute(['order_number' => $order_number]);

    echo json_encode(["success" => true]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => $e->getMessage()]);
}
