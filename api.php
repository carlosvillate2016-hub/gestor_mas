<?php
/**
 * GESTOR_MAS - API Bridge (v85) - HYBRID AUTH SYSTEM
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

$rawData = file_get_contents('php://input');
$input = json_decode($rawData, true) ?: $_POST ?: [];

$action = $_GET['action'] ?? $input['action'] ?? '';
$baseTable = $_GET['table'] ?? $input['table'] ?? '';
$providedAdminId = $_GET['admin_id'] ?? $input['admin_id'] ?? '';

try {
    require_once 'db_connect.php';
    if (!isset($pdo)) throw new Exception("Base de datos no disponible.");

    if ($action === 'test') {
        sendJson([
            "status" => "online",
            "database" => "connected",
            "php_version" => PHP_VERSION
        ]);
    }

    if ($action === 'login') {
        $email = trim($input['email'] ?? '');
        $password = $input['password'] ?? ''; // No trim para permitir espacios si existen

        if (empty($email) || empty($password)) {
            sendJson(["error" => "Email y contraseña requeridos"], 400);
        }

        $stmt = $pdo->prepare("SELECT * FROM usuarios WHERE LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?) LIMIT 1");
        $stmt->execute([$email, $email]);
        $user = $stmt->fetch();

        if (!$user) {
            sendJson(["error" => "El usuario no existe"], 401);
        }

        $dbPass = $user['password'];
        $isValid = false;

        // --- SISTEMA DE VALIDACIÓN MULTI-FORMATO ---
        // 1. Comparación directa (Texto plano)
        if ($password === $dbPass || trim($password) === trim($dbPass)) {
            $isValid = true;
        } 
        // 2. Bcrypt (Estándar moderno)
        else if (password_verify($password, $dbPass)) {
            $isValid = true;
        }
        // 3. MD5 (Legacy / Migraciones)
        else if (md5($password) === $dbPass) {
            $isValid = true;
        }

        if ($isValid) {
            unset($user['password']);
            sendJson($user);
        } else {
            sendJson(["error" => "Contraseña incorrecta"], 401);
        }
    }

    if ($action === 'signup') {
        $email = trim($input['email'] ?? '');
        $pass = $input['password'] ?? '';
        $nombre = trim($input['nombre'] ?? '');
        $rol = $input['rol'] ?? 'Vendedor';
        $adminCode = trim($input['admin_code'] ?? '');
        $adminAsignado = $input['admin_id_asignado'] ?? '';

        if (empty($email) || empty($pass)) throw new Exception("Datos incompletos.");
        if ($rol === 'Administrador' && $adminCode !== $ADMIN_SECRET_CODE) throw new Exception("Código incorrecto.");

        // Hasheamos la contraseña para nuevos usuarios
        $hashedPass = password_hash($pass, PASSWORD_DEFAULT);
        $newAdminId = ($rol === 'Administrador') ? md5(uniqid($email, true)) : $adminAsignado;
        
        $stmt = $pdo->prepare("INSERT INTO usuarios (admin_id, username, password, email, nombre, rol) VALUES (?, ?, ?, ?, ?, ?)");
        $stmt->execute([$newAdminId, $email, $hashedPass, $email, $nombre, $rol]);
        sendJson(["success" => true]);
    }

    if ($action === 'get_administradores') {
        $stmt = $pdo->query("SELECT admin_id as id, nombre FROM usuarios WHERE rol = 'Administrador' ORDER BY nombre ASC");
        sendJson(["success" => true, "data" => $stmt->fetchAll()]);
    }

    if (in_array($action, ['fetch', 'save', 'delete'])) {
        if (empty($baseTable)) throw new Exception("Tabla requerida.");
    }

    function resolveLatestAdminId($id, $pdo) {
        if (empty($id) || $id === 'undefined' || $id === 'null') {
            $stmt = $pdo->query("SELECT admin_id FROM usuarios WHERE rol = 'Administrador' ORDER BY id DESC LIMIT 1");
            $res = $stmt->fetch();
            return $res ? (string)$res['admin_id'] : '0ca6373096fdcc9b858b2edc942e0284';
        }
        return (string)$id;
    }

    $adminId = resolveLatestAdminId($providedAdminId, $pdo);
    $nameMap = ['articulos'=>'articulo', 'presupuestos'=>'presupuesto', 'pedidos'=>'pedidos', 'clientes'=>'clientes', 'proveedores'=>'proveedores', 'caja'=>'caja', 'configuracion'=>'configuracion', 'usuarios'=>'usuarios', 'agentes'=>'agentes', 'transportistas'=>'transportistas', 'empresa' => 'empresa'];
    
    $baseName = $nameMap[$baseTable] ?? $baseTable;
    $globalTables = ['usuarios', 'configuracion', 'caja', 'empresa', 'agentes', 'transportistas'];
    $isGlobal = in_array($baseTable, $globalTables);
    $isJUser = ($adminId == '0ca6373096fdcc9b858b2edc942e0284' || $adminId == 'c2e0ab9bcd978e1560f67ec35772851dd880' || $adminId == '1' || $adminId == '573652235');
    $suffix = $isJUser ? '_j' : '_n';
    
    $tableName = $isGlobal ? $baseName : ($baseName . $suffix);
    
    if (!empty($tableName)) {
        $check = $pdo->query("SHOW TABLES LIKE '$tableName'");
        if ($check->rowCount() == 0) { $tableName = $baseName; }
    }

    if (empty($tableName)) throw new Exception("Tabla no válida.");

    $qCols = $pdo->query("DESCRIBE `$tableName` ");
    $validColumns = $qCols->fetchAll(PDO::FETCH_COLUMN);
    $hasAdminId = in_array('admin_id', $validColumns);
    
    $idField = 'admin_id'; 
    if (in_array('presupuesto_id', $validColumns)) $idField = 'presupuesto_id';
    else if (in_array('id', $validColumns)) $idField = 'id';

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
        sendJson(["status" => "success", "last_id" => $finalId]);
    }

    if ($action === 'delete') {
        $idToDelete = $_GET['id'] ?? $input['id'] ?? null;
        if (!$idToDelete) throw new Exception("ID requerido.");
        $sql = "DELETE FROM `$tableName` WHERE `$idField` = ?";
        if ($hasAdminId) { $stmt = $pdo->prepare($sql . " AND admin_id = ?"); $stmt->execute([$idToDelete, $adminId]); }
        else { $stmt = $pdo->prepare($sql); $stmt->execute([$idToDelete]); }
        sendJson(["status" => "success"]);
    }

} catch (Exception $e) {
    sendJson(["error" => $e->getMessage()], 500);
}
?>