<?php
/**
 * GESTOR_MAS - API Bridge (v70) - RESOLUCIÓN DINÁMICA DE ADMIN_ID
 */
ob_start();
error_reporting(0); 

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
    require_once 'db_connect.php';
    if (!isset($pdo)) throw new Exception("Base de datos no disponible.");

    $action = $_GET['action'] ?? '';
    $baseTable = $_GET['table'] ?? '';
    $providedAdminId = $_GET['admin_id'] ?? '';

    // Función para resolver el admin_id real desde la DB
    function resolveLatestAdminId($id, $pdo) {
        $masterId = '0ca6373096fdcc9b858b2edc942e0284';
        
        if (empty($id)) {
            $stmt = $pdo->query("SELECT admin_id FROM usuarios WHERE rol = 'Administrador' ORDER BY id DESC LIMIT 1");
            $res = $stmt->fetch();
            return $res ? $res['admin_id'] : $masterId;
        }

        $stmt = $pdo->prepare("SELECT admin_id FROM usuarios WHERE admin_id = ? LIMIT 1");
        $stmt->execute([$id]);
        if ($stmt->rowCount() > 0) {
            return $id;
        }

        return $masterId;
    }

    if ($action === 'test') sendJson(["status" => "success", "database" => "connected"]);

    if ($action === 'login') {
        $input = json_decode(file_get_contents("php://input"), true);
        $email = $input['email'] ?? '';
        $pass = $input['password'] ?? '';
        $stmt = $pdo->prepare("SELECT * FROM usuarios WHERE email = ?");
        $stmt->execute([$email]);
        $user = $stmt->fetch();
        if ($user && password_verify($pass, $user['password'])) {
            sendJson([
                "status" => "success",
                "admin_id" => (string)($user['admin_id'] ?: $user['id']),
                "nombre" => $user['nombre'],
                "rol" => $user['rol']
            ]);
        }
        sendJson(["error" => "Credenciales incorrectas"], 401);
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
    
    // El ID 0ca6373096fdcc9b858b2edc942e0284 es JM (Tablas _j)
    $isJUser = (
        $adminId == '0ca6373096fdcc9b858b2edc942e0284' || 
        $adminId == 'c2e0ab9bcd978e1560f67ec35772851dd880' || 
        $adminId == '1' || 
        $adminId == '573652235'
    );
    $suffix = $isJUser ? '_j' : '_n';
    
    $tableName = $isGlobal ? $baseName : ($baseName . $suffix);
    
    $check = $pdo->query("SHOW TABLES LIKE '$tableName'");
    if ($check->rowCount() == 0) {
        $altSuffix = $isJUser ? '_n' : '_j';
        $altTable = $baseName . $altSuffix;
        $checkAlt = $pdo->query("SHOW TABLES LIKE '$altTable'");
        $tableName = ($checkAlt->rowCount() > 0) ? $altTable : $baseName;
    }

    $qCols = $pdo->query("DESCRIBE `$tableName` ");
    $validColumns = $qCols->fetchAll(PDO::FETCH_COLUMN);
    $hasAdminId = in_array('admin_id', $validColumns);
    $idField = in_array('presupuesto_id', $validColumns) ? 'presupuesto_id' : 'id';

    if ($action === 'fetch') {
        $sql = "SELECT * FROM `$tableName`";
        $params = [];
        if ($hasAdminId) {
            $sql .= " WHERE admin_id = ?";
            $params[] = (string)$adminId;
        }
        $sql .= " ORDER BY `$idField` DESC";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $results = $stmt->fetchAll() ?: [];
        sendJson($results);
    }

    if ($action === 'save') {
        $input = json_decode(file_get_contents("php://input"), true);
        $idVal = $input[$idField] ?? $input['id'] ?? null;
        
        $data = [];
        foreach ($validColumns as $col) {
            if ($col === $idField || $col === 'created_at' || $col === 'updated_at') continue;
            if ($col === 'admin_id') { $data['admin_id'] = (string)$adminId; continue; }
            if (isset($input[$col])) {
                $val = $input[$col];
                $data[$col] = (is_array($val) || is_object($val)) ? json_encode($val) : $val;
            }
        }

        if ($idVal) {
            $sets = []; $p = [];
            foreach ($data as $c => $v) { $sets[] = "`$c` = ?"; $p[] = $v; }
            $p[] = $idVal;
            $sql = "UPDATE `$tableName` SET " . implode(", ", $sets) . " WHERE `$idField` = ?";
            $pdo->prepare($sql)->execute($p);
        } else {
            $cols = array_keys($data);
            $sql = "INSERT INTO `$tableName` (`" . implode("`, `", $cols) . "`) VALUES (" . implode(",", array_fill(0, count($cols), "?")) . ")";
            $pdo->prepare($sql)->execute(array_values($data));
        }
        sendJson(["status" => "success", "resolved_admin_id" => $adminId]);
    }

    if ($action === 'delete') {
        $idToDelete = $_GET['id'];
        $sql = "DELETE FROM `$tableName` WHERE `$idField` = ?";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([$idToDelete]);
        sendJson(["status" => "success"]);
    }

} catch (Exception $e) {
    sendJson(["error" => $e->getMessage()], 500);
}
?>