<?php
/**
 * GESTOR_MAS - API Bridge (v57) - PURE MYSQL EDITION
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

    // MAPEO DE NOMBRES BASE
    $nameMap = [
        'articulos'=>'articulo',
        'presupuestos'=>'presupuesto',
        'pedidos'=>'pedidos',
        'clientes'=>'clientes',
        'proveedores'=>'proveedores',
        'caja'=>'caja', 
        'configuracion'=>'configuracion',
        'usuarios'=>'usuarios', 
        'agentes'=>'agentes', 
        'transportistas'=>'transportistas',
        'empresa' => 'empresa'
    ];
    
    $baseName = $nameMap[$baseTable] ?? $baseTable;
    $suffix = ($adminId == 'c2e0ab9bcd978e1560f67ec35772851dd880' || $adminId == '1') ? '_j' : '_n';
    
    // RESOLUCIÓN INTELIGENTE DE TABLA
    $tableName = $baseName . $suffix;
    $tableExists = false;
    
    // 1. Probar con sufijo
    $check = $pdo->query("SHOW TABLES LIKE '$tableName'");
    if ($check->rowCount() > 0) {
        $tableExists = true;
    } else {
        // 2. Probar sin sufijo (global)
        $tableName = $baseName;
        $check = $pdo->query("SHOW TABLES LIKE '$tableName'");
        if ($check->rowCount() > 0) {
            $tableExists = true;
        }
    }

    if (!$tableExists) {
        // Si no existe ninguna, devolvemos vacío para no romper el front
        sendJson([]);
    }

    $idField = ($baseName === 'presupuesto') ? 'presupuesto_id' : 'id';

    switch ($action) {
        case 'fetch':
            // Verificar si la tabla tiene admin_id
            $columns = $pdo->query("DESCRIBE `$tableName`")->fetchAll(PDO::FETCH_COLUMN);
            $hasAdminId = in_array('admin_id', $columns);

            if ($hasAdminId) {
                // Intentar con filtro
                $sql = "SELECT * FROM `$tableName` WHERE admin_id = ?";
                $params = [$adminId];
                
                if ($baseTable === 'caja' && isset($_GET['fecha'])) { 
                    $sql .= " AND fecha = ?"; 
                    $params[] = $_GET['fecha']; 
                }
                
                $stmt = $pdo->prepare($sql . " ORDER BY `$idField` DESC");
                $stmt->execute($params);
                $results = $stmt->fetchAll();

                // FALLBACK: Si no hay nada para este admin_id, traer todo lo disponible
                if (empty($results)) {
                    $stmt = $pdo->query("SELECT * FROM `$tableName` ORDER BY `$idField` DESC LIMIT 200");
                    $results = $stmt->fetchAll();
                }
            } else {
                // Tabla global sin admin_id
                $stmt = $pdo->query("SELECT * FROM `$tableName` ORDER BY `$idField` DESC");
                $results = $stmt->fetchAll();
            }
            sendJson($results ?: []);
            break;

        case 'save':
            $input = json_decode(file_get_contents("php://input"), true);
            if ($hasAdminId) $input['admin_id'] = $adminId;
            
            $idVal = $input[$idField] ?? null;
            
            if ($idVal) {
                $cols = []; $vals = [];
                foreach ($input as $k => $v) { 
                    if($k != $idField) { 
                        $cols[] = "`$k` = ?"; 
                        $vals[] = (is_array($v) || is_object($v)) ? json_encode($v) : $v; 
                    } 
                }
                $vals[] = $idVal;
                $sql = "UPDATE `$tableName` SET " . implode(",", $cols) . " WHERE `$idField` = ?";
                if ($hasAdminId) {
                    $sql .= " AND admin_id = ?";
                    $vals[] = $adminId;
                }
                $pdo->prepare($sql)->execute($vals);
            } else {
                $cols = array_keys($input);
                $vals = array_map(function($v){ return (is_array($v) || is_object($v)) ? json_encode($v) : $v; }, array_values($input));
                $pdo->prepare("INSERT INTO `$tableName` (`".implode("`,`", $cols)."`) VALUES (".implode(",", array_fill(0, count($cols), "?")).")")->execute($vals);
            }
            sendJson(["status" => "success"]);
            break;

        case 'delete':
            $sql = "DELETE FROM `$tableName` WHERE `$idField` = ?";
            $params = [$_GET['id']];
            if ($hasAdminId) {
                $sql .= " AND admin_id = ?";
                $params[] = $adminId;
            }
            $pdo->prepare($sql)->execute($params);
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