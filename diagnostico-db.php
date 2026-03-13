<?php
header("Content-Type: text/plain; charset=UTF-8");
echo "=== DIAGNÓSTICO PROFUNDO GESTOR_MAS ===\n\n";

try {
    require_once 'db_connect.php';
    echo "1. Conexión PDO: EXITOSA\n";
    
    $tables = $pdo->query("SHOW TABLES")->fetchAll(PDO::FETCH_COLUMN);
    echo "2. Tablas en la base de datos (" . count($tables) . "):\n";
    
    foreach ($tables as $t) {
        $count = $pdo->query("SELECT COUNT(*) FROM `$t`")->fetchColumn();
        echo "   - $t: $count registros\n";
        
        // Ver si tiene admin_id
        $cols = $pdo->query("DESCRIBE `$t`")->fetchAll(PDO::FETCH_COLUMN);
        if (in_array('admin_id', $cols)) {
            $admins = $pdo->query("SELECT COUNT(DISTINCT admin_id) FROM `$t`")->fetchColumn();
            echo "     (Contiene admin_id, Usuarios distintos: $admins)\n";
        }
    }
    
    echo "\n3. Verificación de Mapeo Crítico:\n";
    $map = ['articulo_n', 'presupuesto_n', 'clientes_n', 'proveedores_n', 'pedidos_n'];
    foreach ($map as $m) {
        if (in_array($m, $tables)) {
            echo "   [OK] $m existe.\n";
        } else {
            echo "   [!] $m NO EXISTE (La API buscará la versión sin sufijo).\n";
        }
    }

} catch (Exception $e) {
    echo "ERROR CRÍTICO: " . $e->getMessage() . "\n";
}
?>