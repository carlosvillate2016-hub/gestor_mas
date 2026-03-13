<?php
/**
 * GESTOR_MAS - API Bridge (v50) - PURE MYSQL EDITION
 */
ob_start();
error_reporting(E_ALL);
ini_set('display_errors', 1);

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
        throw new Exception("Archivo db_connect.php no encontrado en el servidor.");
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
        try {
            $input = json_decode(file_get_contents("php://input"), true);
            $email = $input['email'] ?? '';
            $pass = $input['password'] ?? '';
            
            $stmt = $pdo->prepare("SELECT * FROM usuarios WHERE email = ?");
            $stmt->execute([$email]);
            $user = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if ($user && password_verify($pass, $user['password'])) {
                sendJson([
                    "status" => "success", 
                    "usuario_id" => $user['id'],
                    "admin_id" => $user['admin_id'],
                    "nombre" => $user['nombre'],
                    "email" => $user['email'],
                    "rol" => $user['rol']
                ]);
            } else {
                sendJson(["error" => "Credenciales inválidas"], 401);
            }
        } catch (Exception $e) {
            sendJson(["error" => "Error en login: " . $e->getMessage()], 500);
        }
        exit;
    }

    // REGISTRO
    if ($action === 'signup') {
        $input = json_decode(file_get_contents("php://input"), true);
        $email = $input['email'] ?? '';
        $pass = password_hash($input['password'] ?? '', PASSWORD_DEFAULT);
        $nombre = $input['nombre'] ?? '';
        $rol = $input['rol'] ?? 'Vendedor';
        $adminIdAsignado = $input['admin_id_asignado'] ?? null;
        $adminCode = $input['admin_code'] ?? '';
        
        if ($rol === 'Administrador') {
            $stmt = $pdo->prepare("SELECT valor FROM configuracion WHERE clave = 'habilitar_usuario' LIMIT 1");
            $stmt->execute();
            $config = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if ($config && !empty($adminCode) && $adminCode === $config['valor']) {
                $adminIdAsignado = null;
            } elseif (empty($adminCode)) {
                $stmt = $pdo->prepare("SELECT COUNT(*) as count FROM usuarios WHERE rol = 'Administrador'");
                $stmt->execute();
                $result = $stmt->fetch(PDO::FETCH_ASSOC);
                if ($result['count'] == 0) {
                    $adminIdAsignado = null;
                } else {
                    sendJson(["error" => "Se requiere código de verificación para crear administrador"], 400);
                }
            } else {
                sendJson(["error" => "Usted no está habilitado para ser administrador"], 400);
            }
        }
        
        $stmt = $pdo->prepare("INSERT INTO usuarios (admin_id, username, password, email, nombre, rol) VALUES (?,?,?,?,?,?)");
        $stmt->execute([$adminIdAsignado, $email, $pass, $email, $nombre, $rol]);
        $newUserId = $pdo->lastInsertId();
        
        sendJson([
            "status" => "success", 
            "usuario_id" => $newUserId,
            "admin_id" => $adminIdAsignado,
            "rol" => $rol,
            "message" => "Usuario registrado correctamente"
        ]);
    }

    // TEST
    if ($action === 'test') {
        sendJson(["status" => "success", "message" => "API funcionando correctamente", "timestamp" => date('Y-m-d H:i:s')]);
    }

    // GET ADMINISTRADORES
    if ($action === 'get_administradores') {
        try {
            $stmt = $pdo->prepare("SELECT id, nombre FROM usuarios WHERE rol = 'Administrador' ORDER BY nombre");
            $stmt->execute();
            $admins = $stmt->fetchAll(PDO::FETCH_ASSOC);
            sendJson(["success" => true, "data" => $admins]);
        } catch (Exception $e) {
            sendJson(["success" => false, "error" => $e->getMessage()], 500);
        }
    }

    // Verificación de sesión para el resto de acciones
    if (!$adminId && !in_array($action, ['login', 'signup', 'test', 'get_administradores'])) {
        throw new Exception("Sesión no válida. Por favor, vuelva a ingresar.");
    }

    // ... resto del código de la API se mantiene igual ...
    $userRol = '';
    $userId = null;
    $userAdminId = null;
    if ($adminId) {
        $stmt = $pdo->prepare("SELECT id, rol, admin_id FROM usuarios WHERE admin_id = ?");
        $stmt->execute([$adminId]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);
        $userRol = $user ? ($user['rol'] ?? '') : '';
        $userId = $user ? $user['id'] : null;
        $userAdminId = $user ? $user['admin_id'] : null;
    }

    $suffix = ($adminId === 'c2e0ab9bcd978e1560f67ec35772851dd880') ? '_j' : '_n';
    $nameMap = [
        'articulos'=>'articulo', 'presupuestos'=>'presupuesto', 
        'pedidos'=>'pedidos', 'clientes'=>'clientes', 
        'proveedores'=>'proveedores', 'caja'=>'caja', 'configuracion'=>'configuracion',
        'usuarios'=>'usuarios', 'agentes'=>'agentes', 'transportistas'=>'transportistas',
        'empresa' => 'empresa'
    ];
    
    $globalTables = ['usuarios', 'configuracion', 'caja', 'empresa', 'agentes', 'transportistas'];
    $isGlobal = in_array($baseTable, $globalTables);
    $tableName = $isGlobal ? ($nameMap[$baseTable] ?? $baseTable) : (($nameMap[$baseTable] ?? $baseTable) . $suffix);

    switch ($action) {
        case 'fetch':
            $sql = "SELECT * FROM `$tableName` WHERE admin_id = ?";
            $params = [$userAdminId ?? $userId];
            if ($baseTable === 'caja' && isset($_GET['fecha'])) { $sql .= " AND fecha = ?"; $params[] = $_GET['fecha']; }
            $stmt = $pdo->prepare($sql . " ORDER BY created_at DESC");
            $stmt->execute($params);
            sendJson($stmt->fetchAll() ?: []);
            break;

        case 'save':
            $input = json_decode(file_get_contents("php://input"), true);
            $input['admin_id'] = $adminId;
            $idField = ($baseTable === 'presupuestos') ? 'presupuesto_id' : 'id';
            $idVal = $input[$idField] ?? null;
            
            if ($idVal) {
                $cols = []; $vals = [];
                foreach ($input as $k => $v) { if($k != $idField) { $cols[] = "`$k` = ?"; $vals[] = is_array($v)?json_encode($v):$v; } }
                $vals[] = $idVal; $vals[] = $adminId;
                $pdo->prepare("UPDATE `$tableName` SET " . implode(",", $cols) . " WHERE `$idField` = ? AND admin_id = ?")->execute($vals);
            } else {
                $cols = array_keys($input);
                $vals = array_map(function($v){return is_array($v)?json_encode($v):$v;}, array_values($input));
                $pdo->prepare("INSERT INTO `$tableName` (`".implode("`,`", $cols)."`) VALUES (".implode(",", array_fill(0, count($cols), "?")).")")->execute($vals);
            }
            sendJson(["status" => "success"]);
            break;

        case 'delete':
            $idField = ($baseTable === 'presupuestos') ? 'presupuesto_id' : 'id';
            $pdo->prepare("DELETE FROM `$tableName` WHERE `$idField` = ? AND admin_id = ?")->execute([$_GET['id'], $adminId]);
            sendJson(["status" => "success"]);
            break;
    }
} catch (Exception $e) {
    sendJson(["error" => $e->getMessage()], 500);
}
?>