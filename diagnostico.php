<?php
header("Content-Type: text/plain; charset=UTF-8");
echo "--- DIAGNÓSTICO GESTOR_MAS ---\n\n";

if (!file_exists('db_connect.php')) {
    die("ERROR: No se encuentra db_connect.php");
}

try {
    require_once 'db_connect.php';
    echo "1. Archivo de conexión cargado OK.\n";
    
    if (isset($pdo)) {
        echo "2. Objeto PDO creado con éxito.\n";
        $stmt = $pdo->query("SELECT 1");
        echo "3. Prueba de consulta a MySQL: EXITOSA.\n";
        
        $tables = $pdo->query("SHOW TABLES")->fetchAll(PDO::FETCH_COLUMN);
        echo "4. Tablas encontradas: " . implode(", ", $tables) . "\n";
    } else {
        echo "ERROR: La variable \$pdo no está definida.\n";
    }
} catch (Exception $e) {
    echo "ERROR CRÍTICO: " . $e->getMessage() . "\n";
}
?>