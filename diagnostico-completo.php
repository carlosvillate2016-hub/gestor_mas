<?php
/**
 * Script de diagnóstico exhaustivo para GESTOR_MAS
 */

error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<h1>Diagnóstico Integral GESTOR_MAS</h1>";

try {
    if (!file_exists('db_connect.php')) {
        throw new Exception("Archivo db_connect.php no encontrado");
    }

    require_once 'db_connect.php';
    
    if (!isset($pdo)) {
        throw new Exception("La variable \$pdo no se inicializó correctamente en db_connect.php");
    }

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

} catch (Exception $e) {
    echo "<p style='color: red; font-weight: bold;'>Error Crítico: " . $e->getMessage() . "</p>";
    echo "<p>Asegúrese de que las credenciales en <code>db_connect.php</code> sean correctas para el entorno de Hostinger.</p>";
}
?>