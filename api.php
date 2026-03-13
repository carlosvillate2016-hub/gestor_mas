<?php
/**
 * GESTOR_MAS - API Bridge (v55) - PURE MYSQL EDITION
 */
ob_start();
error_reporting(E_ALL);
ini_set('display_errors', 0); 

header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST, GET, OPTIONS, DELETE");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { exit; }

function sendJson($data, $code = 200) {
    if (ob_get_length()) ob_clean();
    http_response_code($code);
    echo json_encode($data);
    exit;
}

try {
    if (!file_exists('db_connect.php')) {
        throw new Exception("Archivo db_connect.php no encontrado.");
    }
    
    require_once 'db_connect.php';
    
    if (!isset($pdo) || !($pdo instanceof PDO)) {
        throw new Exception("Error: Conexión a base de datos no disponible.");
    }

    $action = $_GET['action'] ?? '';
    $baseTable = $_GET['table'] ?? '';
    $adminId = $_GET['admin_id'] ?? '';

    // LOGIN
    if ($action === 'login') {
        $input = json_decode(file_get_contents("php://input"), true);
        $email = $input['email'] ?? '';
        $pass = $input['password'] ?? '';
        
        $stmt = $pdo->prepare("SELECT * FROM usuarios WHERE email = ?");
        $stmt->execute([$email]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($user && password_verify($pass, $user['password'])) {
            $contextAdminId = $user['admin_id'] ?: $user['id'];
            sendJson([
                "status" => "success", 
                "usuario_id" => $user['id'],
                "admin_id" => $contextAdminId,
                "nombre" => $user['nombre'],
                "email" => $user['email'],
                "rol" => $user['rol']
            ]);
        } else {
            sendJson(["error" => "Credenciales inválidas"], 401);
        }
        exit;
    }

    if ($action === 'test') {
        sendJson(["status" => "success", "message" => "API OK"]);
        exit;
    }

    if (!$adminId) {
        throw new Exception("Sesión no válida.");
    }

    // Lógica de sufijos (basada en el admin_id del usuario)
    $suffix = ($adminId == 'c2e0ab9bcd978e1560f67ec35772851dd880' || $adminId == '1') ? '_j' : '_n';
    
    // MAPEO EXACTO SEGÚN SCHEMA REAL
    $nameMap = [
        'articulos'=>'articulo',      // En DB es articulo_n / articulo_j
        'presupuestos'=>'presupuesto', // En DB es presupuesto_n / presupuesto_j
        'pedidos'=>'pedidos',         // En DB es pedidos_n / pedidos_j
        'clientes'=>'clientes',       // En DB es clientes_n / clientes_j
        'proveedores'=>'proveedores', // En DB es proveedores_n / proveedores_j
        'caja'=>'caja', 
        'configuracion'=>'configuracion',
        'usuarios'=>'usuarios', 
        'agentes'=>'agentes', 
        'transportistas'=>'transportistas',
        'empresa' => 'empresa'
    ];
    
    $globalTables = ['usuarios', 'configuracion', 'caja', 'empresa', 'agentes', 'transportistas'];
    $isGlobal = in_array($baseTable, $globalTables);
    
    $baseName = $nameMap[$baseTable] ?? $baseTable;
    $tableName = $isGlobal ? $baseName : ($baseName . $suffix);

    // Verificación inteligente de tabla: Si no existe con sufijo, usar baseName
    try {
        $check = $pdo->query("SHOW TABLES LIKE '$tableName'");
        if ($check->rowCount() == 0) {
            $tableName = $baseName;
        }
    } catch (Exception $e) {
        $tableName = $baseName;
    }

    switch ($action) {
        case 'fetch':
            // Verificamos si la tabla tiene la columna admin_id
            $hasAdminId = false;
            try {
                $columns = $pdo->query("DESCRIBE `$tableName`")->fetchAll(PDO::FETCH_COLUMN);
                $hasAdminId = in_array('admin_id', $columns);
            } catch(Exception $e) {}

            if ($hasAdminId) {
                // Intentar primero con filtro de admin_id
                $sql = "SELECT * FROM `$tableName` WHERE admin_id = ?";
                $params = [$adminId];
                if ($baseTable === 'caja' && isset($_GET['fecha'])) { 
                    $sql .= " AND fecha = ?"; 
                    $params[] = $_GET['fecha']; 
                }
                $stmt = $pdo->prepare($sql . " ORDER BY id DESC");
                $stmt->execute($params);
                $results = $stmt->fetchAll();

                // FALLBACK: Si no hay resultados con el admin_id, traer todo para evitar lista vacía
                if (empty($results)) {
                    $stmt = $pdo->query("SELECT * FROM `$tableName` ORDER BY id DESC LIMIT 100");
                    $results = $stmt->fetchAll();
                }
            } else {
                // Si no tiene admin_id, traemos todo
                $stmt = $pdo->query("SELECT * FROM `$tableName` ORDER BY id DESC");
                $results = $stmt->fetchAll();
            }
            sendJson($results ?: []);
            break;

        case 'save':
            $input = json_decode(file_get_contents("php://input"), true);
            $input['admin_id'] = $adminId;
            $idField = ($baseTable === 'presupuestos') ? 'presupuesto_id' : 'id';
            $idVal = $input[$idField] ?? null;
            
            if ($idVal) {
                $cols = []; $vals = [];
                foreach ($input as $k => $v) { 
                    if($k != $idField) { 
                        $cols[] = "`$k` = ?"; 
                        $vals[] = (is_array($v) || is_object($v)) ? json_encode($v) : $v; 
                    } 
                }
                $vals[] = $idVal; $vals[] = $adminId;
                $pdo->prepare("UPDATE `$tableName` SET " . implode(",", $cols) . " WHERE `$idField` = ? AND admin_id = ?")->execute($vals);
            } else {
                $cols = array_keys($input);
                $vals = array_map(function($v){ return (is_array($v) || is_object($v)) ? json_encode($v) : $v; }, array_values($input));
                $pdo->prepare("INSERT INTO `$tableName` (`".implode("`,`", $cols)."`) VALUES (".implode(",", array_fill(0, count($cols), "?")).")")->execute($vals);
            }
            sendJson(["status" => "success"]);
            break;

        case 'delete':
            $idField = ($baseTable === 'presupuestos') ? 'presupuesto_id' : 'id';
            $pdo->prepare("DELETE FROM `$tableName` WHERE `$idField` = ? AND admin_id = ?")->execute([$_GET['id'], $adminId]);
            sendJson(["status" => "success"]);
            break;
            
        default:
            sendJson(["error" => "Acción no reconocida"], 400);
            break;
    }
} catch (Exception $e) {
    sendJson(["error" => $e->getMessage()], 500);
}
?>