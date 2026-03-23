<?php
header("Content-Type: text/plain; charset=UTF-8");
echo "=== DIAGNÓSTICO DE CEREBRO GESTOR_MAS ===\n\n";

try {
    if (!file_exists('db_connect.php')) die("ERROR: No se encuentra db_connect.php\n");
    require_once 'db_connect.php';
    
    echo "1. Conexión a Base de Datos: OK\n";
    
    $tables = $pdo->query("SHOW TABLES")->fetchAll(PDO::FETCH_COLUMN);
    echo "2. Tablas encontradas: " . count($tables) . "\n";
    
    $criticalTables = ['pedidos', 'articulo', 'clientes', 'presupuesto', 'proveedores'];
    $suffixes = ['_j', '_n', ''];
    
    echo "\n3. Análisis de Estructura Crítica:\n";
    foreach ($criticalTables as $base) {
        echo "\n--- Grupo: $base ---\n";
        foreach ($suffixes as $s) {
            $tName = $base . $s;
            if (in_array($tName, $tables)) {
                $cols = $pdo->query("DESCRIBE `$tName`")->fetchAll(PDO::FETCH_COLUMN);
                $hasAdmin = in_array('admin_id', $cols) ? "SÍ" : "NO";
                $count = $pdo->query("SELECT COUNT(*) FROM `$tName`")->fetchColumn();
                echo "[EXISTE] $tName | admin_id: $hasAdmin | Registros: $count\n";
                
                if ($hasAdmin === "SÍ") {
                    $admins = $pdo->query("SELECT DISTINCT admin_id FROM `$tName`")->fetchAll(PDO::FETCH_COLUMN);
                    echo "         IDs encontrados: " . implode(", ", $admins) . "\n";
                }
            } else {
                if ($s !== '') echo "[FALTA ] $tName\n";
            }
        }
    }
    
    echo "\n4. Usuarios en el Sistema:\n";
    $users = $pdo->query("SELECT admin_id, username, rol FROM usuarios")->fetchAll();
    foreach ($users as $u) {
        echo "- User: {$u['username']} | Rol: {$u['rol']} | admin_id: {$u['admin_id']}\n";
    }

} catch (Exception $e) {
    echo "ERROR CRÍTICO: " . $e->getMessage() . "\n";
}
?>