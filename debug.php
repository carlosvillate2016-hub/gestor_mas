<?php
header("Content-Type: text/html; charset=UTF-8");
echo "<h2>Diagnóstico GESTOR-MAS</h2>";

try {
    if (!file_exists('db_connect.php')) die("<p style='color:red'>❌ Faltal: db_connect.php no existe.</p>");
    require_once 'db_connect.php';
    
    if (isset($pdo)) {
        echo "<p style='color:green'>✅ Conexión a Base de Datos: EXITOSA</p>";
        $tables = $pdo->query("SHOW TABLES")->fetchAll(PDO::FETCH_COLUMN);
        echo "<p>Tablas encontradas: " . count($tables) . "</p>";
    } else {
        echo "<p style='color:red'>❌ Error: El objeto PDO no se creó. Revisa las credenciales en db_connect.php</p>";
    }

    echo "<h3>Entorno:</h3>";
    echo "PHP Version: " . phpversion() . "<br>";
    echo "Servidor: " . $_SERVER['SERVER_SOFTWARE'] . "<br>";
    
} catch (Exception $e) {
    echo "<p style='color:red'>❌ Error Crítico: " . $e->getMessage() . "</p>";
}
?>