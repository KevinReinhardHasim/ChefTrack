<?php
require 'db.php';

try {
    $input = json_decode(file_get_contents('php://input'), true);
    $items = $input['items'] ?? [];
    $notes = trim($input['notes'] ?? '-');
    $status = $input['status'] ?? 'Waiting';

    // Validasi status
    $allowedStatuses = ['Waiting', 'On Progress', 'Done'];
    if (!in_array($status, $allowedStatuses)) {
        throw new Exception("Status tidak valid.");
    }

    if (empty($items)) {
        throw new Exception("Daftar item tidak boleh kosong.");
    }

    $pdo->beginTransaction();

    $stmt = $pdo->query("SELECT COALESCE(MAX(order_number), 0) AS max_order FROM order_list");
    $result = $stmt->fetch(PDO::FETCH_ASSOC);
    $newOrderNumber = $result['max_order'] + 1;

    $stmtInsertOrderList = $pdo->prepare("
        INSERT INTO order_list (order_number, item_id, quantity, notes, status)
        VALUES (:order_number, :item_id, :quantity, :notes, :status)
    ");

    foreach ($items as $item) {
        if (!isset($item['id'], $item['quantity'])) {
            throw new Exception("Item tidak valid: ID dan quantity wajib.");
        }

        // Simpan ke order_list (cukup di sini saja)
        $stmtInsertOrderList->execute([
            ':order_number' => $newOrderNumber,
            ':item_id' => (int)$item['id'],
            ':quantity' => (int)$item['quantity'],
            ':notes' => $notes,
            ':status' => $status
        ]);
    }

    // Ambil metode pembayaran dan detailnya
    $paymentMethod = $input['payment_method'] ?? 'cash';
    $paidAmount = $input['paid_amount'] ?? 0;
    $changeGiven = $input['change_given'] ?? 0;

    $stmtHistory = $pdo->prepare("
        INSERT INTO order_history (order_id, item_id, quantity, total_price, payment_method, pb1_tax, paid_amount, change_given)
        VALUES (:order_id, :item_id, :quantity, :total_price, :payment_method, :pb1_tax, :paid_amount, :change_given)
    ");

    foreach ($items as $item) {
        // Ambil harga item
        $stmtPrice = $pdo->prepare("SELECT price FROM menu_items WHERE id = :id");
        $stmtPrice->execute([':id' => $item['id']]);
        $itemData = $stmtPrice->fetch(PDO::FETCH_ASSOC);
        $price = (float)$itemData['price'];
        $quantity = (int)$item['quantity'];
        $totalPrice = $price * $quantity;
        $tax = $totalPrice * 0.10;

        // Simpan ke order_history
        $stmtHistory->execute([
            ':order_id' => $newOrderNumber,
            ':item_id' => $item['id'],
            ':quantity' => $quantity,
            ':total_price' => $totalPrice,
            ':payment_method' => $paymentMethod,
            ':pb1_tax' => $tax,
            ':paid_amount' => $paidAmount,
            ':change_given' => $changeGiven
        ]);
    }

    $pdo->commit();

    echo json_encode([
        'success' => true,
        'order_number' => str_pad($newOrderNumber, 4, '0', STR_PAD_LEFT)
    ]);
} catch (Exception $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}
