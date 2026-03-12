<?php
/**
 * VERIFICAR ESTRUCTURA DE TABLAS Y admin_id
 */
header("Content-Type: text/plain; charset=UTF-8");

echo "=== VERIFICACIÓN DE ESTRUCTURA DE TABLAS ===\n\n";

require_once 'db_connect.php';

// Tablas que deberían tener admin_id (con sufijos correctos)
$tablasEsperadas = [
    'clientes_j', 'clientes_n',
    'proveedores_j', 'proveedores_n',
    'articulo_j', 'articulo_n', 
    'presupuesto_j', 'presupuesto_n',
    'agentes_j', 'agentes_n',
    'transportistas_j', 'transportistas_n'
];

foreach ($tablasEsperadas as $tabla) {
    echo "Verificando tabla: $tabla\n";
    
    try {
        // Verificar si la tabla existe
        $result = $pdo->query("SHOW TABLES LIKE '$tabla'");
        if ($result->rowCount() == 0) {
            echo "  ✗ La tabla NO existe\n\n";
            continue;
        }
        
        echo "  ✓ La tabla existe\n";
        
        // Verificar estructura de la tabla
        $result = $pdo->query("DESCRIBE `$tabla`");
        $columnas = $result->fetchAll(PDO::FETCH_ASSOC);
        
        $tieneAdminId = false;
        foreach ($columnas as $columna) {
            if ($columna['Field'] === 'admin_id') {
                $tieneAdminId = true;
                break;
            }
        }
        
        if ($tieneAdminId) {
            echo "  ✓ Tiene campo admin_id\n";
            
            // Contar registros
            $countResult = $pdo->query("SELECT COUNT(*) as total FROM `$tabla`");
            $count = $countResult->fetch(PDO::FETCH_ASSOC);
            echo "  - Registros totales: " . $count['total'] . "\n";
            
            // Verificar registros con admin_id
            $adminIdResult = $pdo->query("SELECT COUNT(DISTINCT admin_id) as admins FROM `$tabla` WHERE admin_id IS NOT NULL");
            $admins = $adminIdResult->fetch(PDO::FETCH_ASSOC);
            echo "  - Usuarios distintos: " . $admins['admins'] . "\n";
            
        } else {
            echo "  ✗ NO tiene campo admin_id\n";
            
            // Mostrar estructura actual
            echo "  - Estructura actual:\n";
            foreach ($columnas as $columna) {
                echo "    * " . $columna['Field'] . " (" . $columna['Type'] . ")\n";
            }
        }
        
    } catch (Exception $e) {
        echo "  ✗ Error: " . $e->getMessage() . "\n";
    }
    
    echo "\n";
}

// Verificar usuarios existentes
echo "=== USUARIOS DEL SISTEMA ===\n";
try {
    $result = $pdo->query("SELECT admin_id, username, email, rol FROM usuarios");
    $usuarios = $result->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($usuarios as $usuario) {
        echo "Usuario: " . $usuario['username'] . "\n";
        echo "  - admin_id: " . $usuario['admin_id'] . "\n";
        echo "  - email: " . $usuario['email'] . "\n";
        echo "  - rol: " . $usuario['rol'] . "\n\n";
    }
} catch (Exception $e) {
    echo "Error obteniendo usuarios: " . $e->getMessage() . "\n";
}

echo "=== VERIFICACIÓN COMPLETADA ===\n";
?>
