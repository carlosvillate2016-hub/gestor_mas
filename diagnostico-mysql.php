<?php
/**
 * DIAGNÓSTICO DE CONEXIÓN MySQL Y DATOS
 */
header("Content-Type: text/plain; charset=UTF-8");

echo "=== DIAGNÓSTICO GESTOR_MAS MySQL ===\n\n";

// 1. Probar conexión
echo "1. Probando conexión a la base de datos...\n";
try {
    if (!file_exists('db_connect.php')) {
        throw new Exception("Archivo db_connect.php no encontrado");
    }
    
    require_once 'db_connect.php';
    echo "✓ Conexión establecida correctamente\n";
    echo "✓ Host: " . $host . "\n";
    echo "✓ Base de datos: " . $db . "\n\n";
} catch (Exception $e) {
    echo "✗ Error de conexión: " . $e->getMessage() . "\n\n";
    exit;
}

// 2. Verificar tablas
echo "2. Verificando tablas existentes...\n";
$tables = ['articulo_j', 'articulo_n', 'presupuesto_j', 'presupuesto_n', 'clientes', 'proveedores', 'agentes', 'transportistas'];

foreach ($tables as $table) {
    try {
        $result = $pdo->query("SHOW TABLES LIKE '$table'");
        if ($result->rowCount() > 0) {
            echo "✓ Tabla '$table' existe\n";
            
            // Contar registros
            $count = $pdo->query("SELECT COUNT(*) as total FROM `$table`")->fetch(PDO::FETCH_ASSOC);
            echo "  - Registros: " . $count['total'] . "\n";
        } else {
            echo "✗ Tabla '$table' NO existe\n";
        }
    } catch (Exception $e) {
        echo "✗ Error verificando tabla '$table': " . $e->getMessage() . "\n";
    }
}

echo "\n";

// 3. Verificar usuarios
echo "3. Verificando usuarios del sistema...\n";
try {
    $result = $pdo->query("SELECT admin_id, username, email, rol, created_at FROM usuarios ORDER BY created_at DESC LIMIT 10");
    $users = $result->fetchAll(PDO::FETCH_ASSOC);
    
    if (count($users) > 0) {
        echo "✓ Se encontraron " . count($users) . " usuarios:\n";
        foreach ($users as $user) {
            echo "  - ID: " . substr($user['admin_id'], 0, 8) . "... | Usuario: " . $user['username'] . " | Rol: " . $user['rol'] . "\n";
        }
    } else {
        echo "✗ No se encontraron usuarios\n";
    }
} catch (Exception $e) {
    echo "✗ Error verificando usuarios: " . $e->getMessage() . "\n";
}

echo "\n";

// 4. Verificar datos de ejemplo
echo "4. Verificando datos de ejemplo...\n";
$sampleAdmin = null;
try {
    $result = $pdo->query("SELECT admin_id FROM usuarios LIMIT 1");
    $sampleAdmin = $result->fetch(PDO::FETCH_ASSOC)['admin_id'];
    
    if ($sampleAdmin) {
        echo "✓ Usando admin_id de ejemplo: " . substr($sampleAdmin, 0, 8) . "...\n";
        
        // Verificar presupuestos
        $suffix = ($sampleAdmin === 'c2e0ab9bcd978e1560f67ec35772851dd880') ? '_j' : '_n';
        $presupuestoTable = 'presupuesto' . $suffix;
        
        try {
            $result = $pdo->query("SELECT COUNT(*) as total FROM `$presupuestoTable` WHERE admin_id = '$sampleAdmin'");
            $count = $result->fetch(PDO::FETCH_ASSOC);
            echo "  - Presupuestos del usuario: " . $count['total'] . "\n";
            
            if ($count['total'] > 0) {
                $result = $pdo->query("SELECT presupuesto_id, fecha, cliente, total, estado FROM `$presupuestoTable` WHERE admin_id = '$sampleAdmin' ORDER BY presupuesto_id DESC LIMIT 3");
                $presupuestos = $result->fetchAll(PDO::FETCH_ASSOC);
                echo "  - Últimos presupuestos:\n";
                foreach ($presupuestos as $p) {
                    echo "    * ID: " . $p['presupuesto_id'] . " | Cliente: " . ($p['cliente'] ?: 'N/A') . " | Total: $" . number_format($p['total'], 2) . " | Estado: " . $p['estado'] . "\n";
                }
            }
        } catch (Exception $e) {
            echo "  ✗ Error verificando presupuestos: " . $e->getMessage() . "\n";
        }
        
        // Verificar artículos
        $articuloTable = 'articulo' . $suffix;
        try {
            $result = $pdo->query("SELECT COUNT(*) as total FROM `$articuloTable`");
            $count = $result->fetch(PDO::FETCH_ASSOC);
            echo "  - Artículos totales: " . $count['total'] . "\n";
            
            if ($count['total'] > 0) {
                $result = $pdo->query("SELECT id, descripcion, precio_venta, stock FROM `$articuloTable` ORDER BY id DESC LIMIT 3");
                $articulos = $result->fetchAll(PDO::FETCH_ASSOC);
                echo "  - Últimos artículos:\n";
                foreach ($articulos as $a) {
                    echo "    * ID: " . $a['id'] . " | " . substr($a['descripcion'], 0, 30) . "... | $" . number_format($a['precio_venta'], 2) . " | Stock: " . $a['stock'] . "\n";
                }
            }
        } catch (Exception $e) {
            echo "  ✗ Error verificando artículos: " . $e->getMessage() . "\n";
        }
        
    } else {
        echo "✗ No se encontró ningún usuario para usar como ejemplo\n";
    }
} catch (Exception $e) {
    echo "✗ Error obteniendo usuario de ejemplo: " . $e->getMessage() . "\n";
}

echo "\n";

// 5. Probar API endpoints
echo "5. Probando endpoints de la API...\n";
$apiUrl = './api.php';

// Test login
$loginData = ['email' => 'test@test.com', 'password' => 'test123'];
$options = [
    'http' => [
        'method' => 'POST',
        'header' => 'Content-Type: application/json',
        'content' => json_encode($loginData)
    ]
];
$context = stream_context_create($options);

echo "  - Test endpoint login...\n";
$result = file_get_contents($apiUrl . '?action=login', false, $context);
if ($result) {
    $response = json_decode($result, true);
    if (isset($response['user'])) {
        echo "    ✓ Login endpoint funciona (respuesta válida)\n";
    } else {
        echo "    ⚠ Login endpoint responde pero sin datos de usuario (puede ser normal si no existe el usuario)\n";
    }
} else {
    echo "    ✗ Login endpoint no responde\n";
}

if ($sampleAdmin) {
    echo "  - Test endpoint fetch presupuestos...\n";
    $result = file_get_contents($apiUrl . '?action=fetch&table=presupuestos&admin_id=' . $sampleAdmin);
    if ($result) {
        $response = json_decode($result, true);
        if (is_array($response)) {
            echo "    ✓ Fetch presupuestos funciona (" . count($response) . " registros)\n";
        } else {
            echo "    ✗ Fetch presupuestos devuelve error: " . ($response['error'] ?? 'Unknown') . "\n";
        }
    } else {
        echo "    ✗ Fetch presupuestos no responde\n";
    }
}

echo "\n=== DIAGNÓSTICO COMPLETADO ===\n";
?>
