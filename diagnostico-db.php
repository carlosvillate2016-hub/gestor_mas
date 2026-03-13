<?php
header("Content-Type: text/plain; charset=UTF-8");
echo "=== DIAGNÓSTICO DE BASE DE DATOS GESTOR_MAS ===\n\n";

try {
    require_once 'db_connect.php';
    echo "1. Conexión: EXITOSA\n";
    
    $tables = $pdo->query("SHOW TABLES")->fetchAll(PDO::FETCH_COLUMN);
    echo "2. Tablas encontradas (" . count($tables) . "):\n";
    foreach ($tables as $t) {
        $count = $pdo->query("SELECT COUNT(*) FROM `$t`")->fetchColumn();
        echo "   - $t ($count registros)\n";
    }
    
    echo "\n3. Verificación de esquema crítico:\n";
    $check = ['articulo_n', 'presupuesto_n', 'clientes_n'];
    foreach ($check as $c) {
        if (in_array($c, $tables)) {
            echo "   [OK] Tabla $c existe.\n";
        } else {
            echo "   [!] Tabla $c NO ENCONTRADA.\n";
        }
    }

} catch (Exception $e) {
    echo "ERROR CRÍTICO: " . $e->getMessage() . "\n";
}
?>