<?php
/**
 * Script de diagnóstico exhaustivo para GESTOR_MAS
 * Verifica conectividad, existencia de tablas y estructura de datos.
 */

error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<h1>Diagnóstico Integral GESTOR_MAS</h1>";

try {
    if (!file_exists('db_connect.php')) {
        throw new Exception("Archivo db_connect.php no encontrado");
    }

    require_once 'db_connect.php';
    echo "<p style='color: green; font-weight: bold;'>✓ Conexión a base de datos exitosa</p>";

    // Lista de todas las tablas esperadas
    $tablasGlobales = ['usuarios', 'agentes', 'transportistas', 'empresa', 'configuracion', 'caja'];
    $tablasDinamicas = ['articulo', 'clientes', 'presupuesto', 'proveedores', 'pedidos'];
    $sufijos = ['_j', '_n'];

    $todasLasTablas = $tablasGlobales;
    foreach ($tablasDinamicas as $base) {
        foreach ($sufijos as $s) {
            $todasLasTablas[] = $base . $s;
        }
    }

    // Obtener tablas reales en la DB
    $stmt = $pdo->query("SHOW TABLES");
    $tablasExistentes = $stmt->fetchAll(PDO::FETCH_COLUMN);

    echo "<h2>Estado de las Tablas:</h2>";
    echo "<table border='1' style='border-collapse: collapse; width: 100%; text-align: left;'>";
    echo "<tr style='background: #f2f2f2;'><th>Tabla</th><th>Estado</th><th>Registros</th><th>Columna admin_id</th></tr>";

    foreach ($todasLasTablas as $tabla) {
        $existe = in_array($tabla, $tablasExistentes);
        $color = $existe ? "green" : "red";
        $status = $existe ? "EXISTE" : "FALTA";
        
        $count = "-";
        $hasAdminId = "-";

        if ($existe) {
            // Contar registros
            $qCount = $pdo->query("SELECT COUNT(*) FROM `$tabla` ");
            $count = $qCount->fetchColumn();

            // Verificar admin_id
            $qCols = $pdo->query("DESCRIBE `$tabla` ");
            $cols = $qCols->fetchAll(PDO::FETCH_COLUMN);
            $hasAdminId = in_array('admin_id', $cols) ? "SÍ" : "NO";
        }

        echo "<tr>";
        echo "<td style='padding: 8px;'><code>$tabla</code></td>";
        echo "<td style='padding: 8px; color: $color; font-weight: bold;'>$status</td>";
        echo "<td style='padding: 8px;'>$count</td>";
        echo "<td style='padding: 8px;'>$hasAdminId</td>";
        echo "</tr>";
    }
    echo "</table>";

    // Probar API test endpoint
    echo "<h2>Prueba de Integridad API:</h2>";
    $protocol = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on') ? "https" : "http";
    $apiUrl = $protocol . "://$_SERVER[HTTP_HOST]" . dirname($_SERVER['REQUEST_URI']) . "/api.php?action=test";

    echo "<p>Consultando: <code>$apiUrl</code></p>";

    $context = stream_context_create([
        "http" => [
            "method" => "GET",
            "timeout" => 5,
            "ignore_errors" => true
        ]
    ]);

    $response = @file_get_contents($apiUrl, false, $context);
    if ($response) {
        $data = json_decode($response, true);
        if (json_last_error() === JSON_ERROR_NONE) {
            echo "<p style='color: green;'>✓ API responde JSON válido:</p><pre style='background: #f9f9f9; padding: 10px; border: 1px solid #ddd;'>";
            print_r($data);
            echo "</pre>";
        } else {
            echo "<p style='color: orange;'>⚠ API respondió pero no es JSON válido:</p><pre style='background: #fff0f0; padding: 10px; border: 1px solid #ffcccc;'>";
            echo htmlspecialchars($response);
            echo "</pre>";
        }
    } else {
        echo "<p style='color: red;'>✗ Error crítico: La API no respondió (Error 500 o Timeout).</p>";
    }

} catch (Exception $e) {
    echo "<p style='color: red; font-weight: bold;'>Error: " . $e->getMessage() . "</p>";
}
?>