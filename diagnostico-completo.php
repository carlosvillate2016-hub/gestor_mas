<?php
/**
 * Script de diagnóstico para GESTOR_MAS
 * Verifica conectividad de base de datos y existencia de tablas
 */

error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<h1>Diagnóstico GESTOR_MAS</h1>";

try {
    if (!file_exists('db_connect.php')) {
        throw new Exception("Archivo db_connect.php no encontrado");
    }

    require_once 'db_connect.php';
    echo "<p style='color: green;'>✓ Conexión a base de datos exitosa</p>";

    // Verificar tablas existentes
    $stmt = $pdo->query("SHOW TABLES");
    $tables = $stmt->fetchAll(PDO::FETCH_COLUMN);

    echo "<h2>Tablas existentes:</h2><ul>";
    foreach ($tables as $table) {
        echo "<li>$table</li>";
    }
    echo "</ul>";

    // Verificar tabla usuarios
    if (in_array('usuarios', $tables)) {
        $stmt = $pdo->query("SELECT COUNT(*) as count FROM usuarios");
        $count = $stmt->fetch()['count'];
        echo "<p>✓ Tabla usuarios: $count registros</p>";

        // Mostrar usuarios de ejemplo
        $stmt = $pdo->query("SELECT admin_id, email, nombre, rol FROM usuarios LIMIT 5");
        $users = $stmt->fetchAll(PDO::FETCH_ASSOC);

        echo "<h3>Usuarios de ejemplo:</h3><pre>";
        print_r($users);
        echo "</pre>";
    } else {
        echo "<p style='color: red;'>✗ Tabla usuarios no existe</p>";
    }

    // Verificar tablas con sufijos
    $suffixTables = array_filter($tables, function($table) {
        return strpos($table, '_n') !== false || strpos($table, '_j') !== false;
    });

    echo "<h2>Tablas con sufijos (_n/_j):</h2><ul>";
    foreach ($suffixTables as $table) {
        echo "<li>$table</li>";
    }
    echo "</ul>";

    // Probar API test endpoint
    echo "<h2>Prueba API Test:</h2>";
    $apiUrl = (isset($_SERVER['HTTPS']) ? "https" : "http") . "://$_SERVER[HTTP_HOST]" . dirname($_SERVER['REQUEST_URI']) . "/api.php?action=test";

    $context = stream_context_create([
        "http" => [
            "method" => "GET",
            "timeout" => 10
        ]
    ]);

    $response = file_get_contents($apiUrl, false, $context);
    if ($response) {
        $data = json_decode($response, true);
        echo "<p style='color: green;'>✓ API Test exitoso:</p><pre>";
        print_r($data);
        echo "</pre>";
    } else {
        echo "<p style='color: red;'>✗ Error en API Test</p>";
    }

} catch (Exception $e) {
    echo "<p style='color: red;'>Error: " . $e->getMessage() . "</p>";
}
?>