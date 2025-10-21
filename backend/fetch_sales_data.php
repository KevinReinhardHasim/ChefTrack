<?php
require 'db.php';

$range = $_GET['range'] ?? 'day';
$byItem = isset($_GET['by_item']);
$summary = isset($_GET['summary']);

$startDate = $_GET['start'] ?? null;
$endDate = $_GET['end'] ?? null;

$validRanges = ['hour', 'day', 'week', 'month'];
if (!in_array($range, $validRanges)) {
    http_response_code(400);
    echo json_encode(["error" => "Invalid range"]);
    exit;
}

try {
    if ($summary) {
        // 🎯 Ringkasan data hari ini
        $stmt = $pdo->query("SELECT COALESCE(SUM(total_price),0) AS total_revenue FROM order_history WHERE DATE(created_at) = CURRENT_DATE");
        $revenue = $stmt->fetchColumn();

        $stmt = $pdo->query("
            SELECT AVG(qty) FROM (
                SELECT SUM(quantity) as qty 
                FROM order_history 
                WHERE DATE(created_at) = CURRENT_DATE
                GROUP BY item_id
            ) as sub
        ");
        $average = $stmt->fetchColumn();

        $stmt = $pdo->query("SELECT COALESCE(SUM(quantity),0) AS total_sold FROM order_history WHERE DATE(created_at) = CURRENT_DATE");
        $sold = $stmt->fetchColumn();

        $stmt = $pdo->query("
            SELECT mi.name, SUM(oh.quantity) AS qty
            FROM order_history oh
            JOIN menu_items mi ON oh.item_id = mi.id
            WHERE DATE(oh.created_at) = CURRENT_DATE
            GROUP BY mi.name
            ORDER BY qty DESC
            LIMIT 1
        ");
        $bestItem = $stmt->fetch(PDO::FETCH_ASSOC);

        $stmt = $pdo->query("
            SELECT mi.name, SUM(oh.quantity) AS qty
            FROM order_history oh
            JOIN menu_items mi ON oh.item_id = mi.id
            WHERE DATE(oh.created_at) = CURRENT_DATE
            GROUP BY mi.name
            ORDER BY qty ASC
            LIMIT 1
        ");
        $worstItem = $stmt->fetch(PDO::FETCH_ASSOC);

        $stmt = $pdo->query("SELECT COUNT(DISTINCT item_id) FROM order_history WHERE DATE(created_at) = CURRENT_DATE");
        $distinct = $stmt->fetchColumn();

        echo json_encode([
            "revenue_today" => $revenue,
            "sold_today" => $sold,
            "best_item" => $bestItem,
            "worst_item" => $worstItem,
            "distinct_items" => $distinct,
            "avg_sold_per_item" => round($average, 2)
        ]);
        exit;
    }

    // Gunakan filter tanggal jika tersedia
    $dateFilter = "";
    $params = [];

    if ($startDate && $endDate) {
        $dateFilter = " AND oh.created_at BETWEEN :start AND :end ";
        $params[':start'] = $startDate . " 00:00:00";
        $params[':end'] = $endDate . " 23:59:59";
    }

    if ($byItem) {
        // 📊 Total penjualan per item dengan filter tanggal opsional
        $sql = "
            SELECT mi.name AS item_name, SUM(oh.quantity) AS total_quantity
            FROM order_history oh
            JOIN menu_items mi ON oh.item_id = mi.id
            WHERE 1=1 $dateFilter
            GROUP BY mi.name
            ORDER BY total_quantity DESC
        ";
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $data = $stmt->fetchAll(PDO::FETCH_ASSOC);
    } else {
        // 📆 Total revenue dan quantity per periode
        $sql = "
            SELECT 
                DATE_TRUNC(:range, created_at) AS period,
                SUM(quantity) AS total_quantity,
                SUM(total_price) AS total_revenue
            FROM order_history
        ";

        if ($startDate && $endDate) {
            $sql .= " WHERE created_at BETWEEN :start AND :end ";
            $sql .= " GROUP BY period ORDER BY period ASC";
            $params[':start'] = $startDate . " 00:00:00";
            $params[':end'] = $endDate . " 23:59:59";
        } else {
            $sql .= " GROUP BY period ORDER BY period ASC";
        }

        $stmt = $pdo->prepare($sql);
        $stmt->execute([':range' => $range] + $params);
        $data = $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    header('Content-Type: application/json');
    echo json_encode($data);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["error" => $e->getMessage()]);
}
