<?php
/**
 * GESTOR_MAS - API Bridge (v76) - COMPATIBILIDAD TOTAL HOSTINGER
 */
ob_start();
error_reporting(E_ALL);
ini_set('display_errors', 1);

header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST, GET, OPTIONS, DELETE");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { exit; }

$ADMIN_SECRET_CODE = "GESTOR2025"; 

function sendJson($data, $code = 200) {
    if (ob_get_length()) ob_clean();
    http_response_code($code);
    echo json_encode($data);
    exit;
}

// Función de lectura ultra-compatible
function getRequestData() {
    // 1. Intentar leer JSON del body
    $raw = file_get_contents("php://input");
    $data = json_decode($raw, true);
    
    // 2. Si no es JSON o está vacío, usar $_POST (tradicional)
    if (empty($data)) {
        $data = $_POST;
    }
    
    // 3. Si sigue vacío, usar $_REQUEST (parámetros de URL como último recurso)
    if (empty($data)) {
        $data = $_REQUEST;
    }
    
    return $data ?: [];
}

try {
    require_once 'db_connect.php';
    if (!isset($pdo)) throw new Exception("Base de datos no disponible.");

    $action = $_GET['action'] ?? '';
    $baseTable = $_GET['table'] ?? '';
    $providedAdminId = $_GET['admin_id'] ?? '';

    // 1. ACCIÓN: LOGIN
    if ($action === 'login') {
        $input = getRequestData();
        
        // Limpieza profunda de datos
        $email = isset($input['email']) ? trim(strval($input['email'])) : '';
        $pass = isset($input['password']) ? trim(strval($input['password'])) : '';

        if (empty($email) || empty($pass)) {
            sendJson([
                "error" => "Email y contraseña son requeridos",
                "debug_received" => $input,
                "method" => $_SERVER['REQUEST_METHOD']
            ], 400);
        }

        // Búsqueda insensible a mayúsculas/minúsculas
        $stmt = $pdo->prepare("SELECT * FROM usuarios WHERE LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?) LIMIT 1");
        $stmt->execute([$email, $email]);
        $user = $stmt->fetch();

        if (!$user) {
            sendJson(["error" => "El usuario '$email' no existe"], 401);
        }

        // Verificación de contraseña (limpiando posibles espacios en la DB)
        if ($pass === trim($user['password'])) {
            unset($user['password']);
            sendJson($user);
        } else {
            sendJson(["error" => "Contraseña incorrecta para el usuario"], 401);
        }
    }

    // 2. ACCIÓN: SIGNUP
    if ($action === 'signup') {
        $input = getRequestData();
        $email = trim($input['email'] ?? '');
        $pass = trim($input['password'] ?? '');
        $nombre = trim($input['nombre'] ?? '');
        $rol = $input['rol'] ?? 'Vendedor';
        $adminCode = trim($input['admin_code'] ?? '');
        $adminAsignado = $input['admin_id_asignado'] ?? '';

        if (empty($email) || empty($pass)) throw new Exception("Datos de registro incompletos.");

        if ($rol === 'Administrador' && $adminCode !== $ADMIN_SECRET_CODE) {
            throw new Exception("Código de verificación incorrecto.");
        }

        $newAdminId = ($rol === 'Administrador') ? md5(uniqid($email, true)) : $adminAsignado;

        $stmt = $pdo->prepare("INSERT INTO usuarios (admin_id, username, password, email, nombre, rol) VALUES (?, ?, ?, ?, ?, ?)");
        $stmt->execute([$newAdminId, $email, $pass, $email, $nombre, $rol]);
        
        sendJson(["success" => true, "message" => "Usuario creado correctamente"]);
    }

    if ($action === 'get_administradores') {
        $stmt = $pdo->query("SELECT admin_id as id, nombre FROM usuarios WHERE rol = 'Administrador' ORDER BY nombre ASC");
        sendJson(["success" => true, "data" => $stmt->fetchAll()]);
    }

    // --- LÓGICA DE DATOS (FETCH, SAVE, DELETE) ---
    function resolveLatestAdminId($id, $pdo) {
        if (empty($id) || $id === 'undefined' || $id === 'null') {
            $stmt = $pdo->query("SELECT admin_id FROM usuarios WHERE rol = 'Administrador' ORDER BY id DESC LIMIT 1");
            $res = $stmt->fetch();
            return $res ? (string)$res['admin_id'] : '0ca6373096fdcc9b858b2edc942e0284';
        }
        return (string)$id;
    }

    $adminId = resolveLatestAdminId($providedAdminId, $pdo);

    $nameMap = [
        'articulos'=>'articulo', 'presupuestos'=>'presupuesto',
        'pedidos'=>'pedidos', 'clientes'=>'clientes',
        'proveedores'=>'proveedores', 'caja'=>'caja', 
        'configuracion'=>'configuracion', 'usuarios'=>'usuarios', 
        'agentes'=>'agentes', 'transportistas'=>'transportistas',
        'empresa' => 'empresa'
    ];
    
    $baseName = $nameMap[$baseTable] ?? $baseTable;
    $globalTables = ['usuarios', 'configuracion', 'caja', 'empresa', 'agentes', 'transportistas'];
    $isGlobal = in_array($baseTable, $globalTables);
    
    $isJUser = ($adminId == '0ca6373096fdcc9b858b2edc942e0284' || $adminId == 'c2e0ab9bcd978e1560f67ec35772851dd880' || $adminId == '1' || $adminId == '573652235');
    $suffix = $isJUser ? '_j' : '_n';
    $tableName = $isGlobal ? $baseName : ($baseName . $suffix);
    
    $check = $pdo->query("SHOW TABLES LIKE '$tableName'");
    if ($check->rowCount() == 0) { $tableName = $baseName; }

    $qCols = $pdo->query("DESCRIBE `$tableName` ");
    $validColumns = $qCols->fetchAll(PDO::FETCH_COLUMN);
    $hasAdminId = in_array('admin_id', $validColumns);
    $idField = in_array('presupuesto_id', $validColumns) ? 'presupuesto_id' : 'id';

    if ($action === 'fetch') {
        $sql = "SELECT * FROM `$tableName`";
        $params = [];
        if ($hasAdminId) { $sql .= " WHERE admin_id = ?"; $params[] = $adminId; }
        $sql .= " ORDER BY `$idField` DESC";
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        sendJson($stmt->fetchAll() ?: []);
    }

    if ($action === 'save') {
        $input = getRequestData();
        $idVal = $input[$idField] ?? $input['id'] ?? null;
        
        $data = [];
        foreach ($validColumns as $col) {
            if ($col === $idField || $col === 'created_at' || $col === 'updated_at') continue;
            if ($col === 'admin_id') { $data['admin_id'] = $adminId; continue; }
            if (isset($input[$col])) {
                $val = $input[$col];
                $data[$col] = (is_array($val) || is_object($val)) ? json_encode($val) : $val;
            }
        }

        if ($idVal && $idVal !== 'null') {
            $sets = []; $p = [];
            foreach ($data as $c => $v) { $sets[] = "`$c` = ?"; $p[] = $v; }
            $p[] = $idVal;
            $sql = "UPDATE `$tableName` SET " . implode(", ", $sets) . " WHERE `$idField` = ?";
            if ($hasAdminId) { $sql .= " AND admin_id = ?"; $p[] = $adminId; }
            $pdo->prepare($sql)->execute($p);
            $finalId = $idVal;
        } else {
            $cols = array_keys($data);
            $sql = "INSERT INTO `$tableName` (`" . implode("`, `", $cols) . "`) VALUES (" . implode(",", array_fill(0, count($cols), "?")) . ")";
            $pdo->prepare($sql)->execute(array_values($data));
            $finalId = $pdo->lastInsertId();
        }
        sendJson(["status" => "success", "last_id" => $finalId, "admin_id" => $adminId]);
    }

    if ($action === 'delete') {
        $idToDelete = $_GET['id'];
        $sql = "DELETE FROM `$tableName` WHERE `$idField` = ?";
        if ($hasAdminId) { $sql .= " AND admin_id = ?"; $stmt = $pdo->prepare($sql); $stmt->execute([$idToDelete, $adminId]); }
        else { $stmt = $pdo->prepare($sql); $stmt->execute([$idToDelete]); }
        sendJson(["status" => "success"]);
    }

} catch (Exception $e) {
    sendJson(["error" => $e->getMessage()], 500);
}
?>