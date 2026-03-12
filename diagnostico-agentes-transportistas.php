<?php
/**
 * Diagnóstico específico para tablas agentes y transportistas
 */

error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<h1>Diagnóstico - Tablas Agentes y Transportistas</h1>";

try {
    require_once 'db_connect.php';
    echo "<p style='color: green;'>✓ Conexión DB exitosa</p>";

    // Verificar todas las tablas
    $stmt = $pdo->query("SHOW TABLES");
    $tables = $stmt->fetchAll(PDO::FETCH_COLUMN);

    echo "<h2>Tablas existentes:</h2><ul>";
    foreach ($tables as $table) {
        echo "<li>$table</li>";
    }
    echo "</ul>";

    // Verificar específicamente agentes y transportistas
    $checkTables = ['agentes', 'transportistas', 'agentes_n', 'transportistas_n', 'agentes_j', 'transportistas_j'];

    echo "<h2>Verificación de tablas específicas:</h2>";
    foreach ($checkTables as $table) {
        if (in_array($table, $tables)) {
            echo "<p style='color: green;'>✓ Tabla '$table' existe</p>";

            // Verificar estructura
            try {
                $stmt = $pdo->query("DESCRIBE `$table`");
                $columns = $stmt->fetchAll(PDO::FETCH_ASSOC);

                echo "<p>Estructura de '$table':</p><ul>";
                foreach ($columns as $col) {
                    echo "<li>{$col['Field']} - {$col['Type']} - {$col['Null']} - {$col['Key']}</li>";
                }
                echo "</ul>";

                // Contar registros
                $countStmt = $pdo->query("SELECT COUNT(*) as total FROM `$table`");
                $count = $countStmt->fetch()['total'];
                echo "<p>Total registros en '$table': $count</p>";

                // Mostrar algunos registros de ejemplo
                if ($count > 0) {
                    $sampleStmt = $pdo->query("SELECT * FROM `$table` LIMIT 3");
                    $samples = $sampleStmt->fetchAll(PDO::FETCH_ASSOC);
                    echo "<p>Registros de ejemplo:</p><pre>" . print_r($samples, true) . "</pre>";
                }

            } catch (Exception $e) {
                echo "<p style='color: red;'>✗ Error al consultar tabla '$table': " . $e->getMessage() . "</p>";
            }

        } else {
            echo "<p style='color: red;'>✗ Tabla '$table' NO existe</p>";
        }
        echo "<hr>";
    }

    // Probar consultas de API simuladas
    echo "<h2>Pruebas de consultas API:</h2>";

    // Simular consulta de agentes con admin_id
    $adminId = '1'; // Simular admin_id
    echo "<h3>Simulando consulta: agentes con admin_id='$adminId'</h3>";

    if (in_array('agentes', $tables)) {
        try {
            // Obtener usuario_id del admin_id
            $userStmt = $pdo->prepare("SELECT id FROM usuarios WHERE admin_id = ?");
            $userStmt->execute([$adminId]);
            $user = $userStmt->fetch(PDO::FETCH_ASSOC);
            $userId = $user ? $user['id'] : null;

            echo "<p>Usuario encontrado - ID: $userId</p>";

            // Consulta como la haría la API
            $sql = "SELECT * FROM agentes WHERE usuario_id IS NULL OR usuario_id = ?";
            $stmt = $pdo->prepare($sql);
            $stmt->execute([$userId]);
            $results = $stmt->fetchAll(PDO::FETCH_ASSOC);

            echo "<p style='color: green;'>✓ Consulta exitosa - " . count($results) . " registros encontrados</p>";
            if (count($results) > 0) {
                echo "<pre>" . print_r($results, true) . "</pre>";
            }

        } catch (Exception $e) {
            echo "<p style='color: red;'>✗ Error en consulta: " . $e->getMessage() . "</p>";
        }
    } else {
        echo "<p style='color: red;'>✗ Tabla agentes no existe</p>";
    }

} catch (Exception $e) {
    echo "<p style='color: red;'>Error general: " . $e->getMessage() . "</p>";
}
?>