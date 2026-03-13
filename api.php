<?php
/**
 * GESTOR_MAS - API Bridge (v60) - PURE MYSQL EDITION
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

    // LOGIN (No requiere admin_id previo)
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

    // A partir de aquí, admin_id es obligatorio
    if (!$adminId) {
        throw new Exception("Sesión no válida. admin_id ausente.");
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
    
    // RESOLUCIÓN DE TABLA (Prioriza sufijo, luego base)
    $tableName = $baseName . $suffix;
    $check = $pdo->query("SHOW TABLES LIKE '$tableName'");
    if ($check->rowCount() == 0) {
        $tableName = $baseName;
    }

    // OBTENER ESTRUCTURA REAL DE LA TABLA PARA FILTRADO
    $stmtCols = $pdo->query("DESCRIBE `$tableName` text");
    $tableStructure = $stmtCols->fetchAll();
    $validColumns = array_column($tableStructure, 'Field');
    $hasAdminId = in_array('admin_id', $validColumns);
    
    // Identificar el campo ID real
    $idField = null;
    if (in_array('id', $validColumns)) $idField = 'id';
    else if (in_array('presupuesto_id', $validColumns)) $idField = 'presupuesto_id';
    
    $orderBy = $idField ? " ORDER BY `$idField` DESC" : "";

    switch ($action) {
        case 'fetch':
            if ($hasAdminId) {
                $sql = "SELECT * FROM `$tableName` WHERE admin_id = ?";
                $params = [$adminId];
                if ($baseTable === 'caja' && isset($_GET['fecha'])) { 
                    $sql .= " AND fecha = ?"; 
                    $params[] = $_GET['fecha']; 
                }
                $stmt = $pdo->prepare($sql . $orderBy);
                $stmt->execute($params);
                $results = $stmt->fetchAll();
                
                // Fallback: Si no hay datos específicos, intentar cargar globales (opcional, pero ayuda a evitar pantallas vacías)
                if (empty($results) && $baseTable !== 'presupuestos' && $baseTable !== 'pedidos') {
                    $stmt = $pdo->query("SELECT * FROM `$tableName` $orderBy LIMIT 100");
                    $results = $stmt->fetchAll();
                }
            } else {
                $stmt = $pdo->query("SELECT * FROM `$tableName` $orderBy");
                $results = $stmt->fetchAll();
            }
            sendJson($results ?: []);
            break;

        case 'save':
            $input = json_decode(file_get_contents("php://input"), true);
            $idVal = $input[$idField] ?? $input['id'] ?? null;
            if ($idVal === '') $idVal = null;

            $dataToSave = [];
            foreach ($validColumns as $col) {
                if ($col === $idField) continue;
                if ($col === 'admin_id') {
                    $dataToSave['admin_id'] = $adminId;
                    continue;
                }
                if (isset($input[$col])) {
                    $val = $input[$col];
                    $dataToSave[$col] = (is_array($val) || is_object($val)) ? json_encode($val) : $val;
                }
            }

            if ($idVal) {
                // UPDATE con filtro de admin_id para seguridad
                $sets = []; $params = [];
                foreach ($dataToSave as $col => $val) {
                    $sets[] = "`$col` = ?";
                    $params[] = $val;
                }
                $params[] = $idVal;
                $sql = "UPDATE `$tableName` SET " . implode(", ", $sets) . " WHERE `$idField` = ?";
                if ($hasAdminId) {
                    $sql .= " AND admin_id = ?";
                    $params[] = $adminId;
                }
                $pdo->prepare($sql)->execute($params);
            } else {
                // INSERT
                if ($hasAdminId) $dataToSave['admin_id'] = $adminId;
                $cols = array_keys($dataToSave);
                $placeholders = array_fill(0, count($cols), "?");
                $sql = "INSERT INTO `$tableName` (`" . implode("`, `", $cols) . "`) VALUES (" . implode(", ", $placeholders) . ")";
                $pdo->prepare($sql)->execute(array_values($dataToSave));
            }
            sendJson(["status" => "success"]);
            break;

        case 'delete':
            if (!$idField) throw new Exception("No se puede eliminar: tabla sin campo ID.");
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