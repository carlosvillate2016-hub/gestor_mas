<?php
/**
 * GESTOR_MAS - API Bridge (v66) - FIX ELIMINACIÓN & ROBUSTEZ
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
    
    if (!isset($pdo)) throw new Exception("Base de datos no conectada.");

    $action = $_GET['action'] ?? '';
    $baseTable = $_GET['table'] ?? '';
    $adminId = $_GET['admin_id'] ?? '';

    if ($action === 'test') sendJson(["status" => "success"]);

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
                "admin_id" => $user['admin_id'] ?: $user['id'],
                "nombre" => $user['nombre'],
                "rol" => $user['rol']
            ]);
        }
        sendJson(["error" => "Credenciales incorrectas"], 401);
    }

    if (!$adminId && $action !== 'login') throw new Exception("admin_id requerido");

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
    
    $isJUser = ($adminId == 'c2e0ab9bcd978e1560f67ec35772851dd880' || $adminId == '1' || $adminId == '573652235');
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
    $idField = in_array('presupuesto_id', $validColumns) ? 'presupuesto_id' : (in_array('id', $validColumns) ? 'id' : null);

    if ($action === 'fetch') {
        $sql = "SELECT * FROM `$tableName`";
        $params = [];
        if ($hasAdminId) {
            $sql .= " WHERE admin_id = ?";
            $params[] = $adminId;
        }
        if ($idField) $sql .= " ORDER BY `$idField` DESC";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $results = $stmt->fetchAll() ?: [];
        
        if (count($results) === 0 && $hasAdminId) {
            $sqlAll = "SELECT * FROM `$tableName` " . ($idField ? "ORDER BY `$idField` DESC" : "") . " LIMIT 100";
            $results = $pdo->query($sqlAll)->fetchAll() ?: [];
        }
        sendJson($results);
    }

    if ($action === 'save') {
        $input = json_decode(file_get_contents("php://input"), true);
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

        if ($idVal) {
            $sets = []; $p = [];
            foreach ($data as $c => $v) { $sets[] = "`$c` = ?"; $p[] = $v; }
            $p[] = $idVal;
            $sql = "UPDATE `$tableName` SET " . implode(", ", $sets) . " WHERE `$idField` = ?";
            if ($hasAdminId) { $sql .= " AND (admin_id = ? OR admin_id IS NULL)"; $p[] = $adminId; }
            $pdo->prepare($sql)->execute($p);
        } else {
            $cols = array_keys($data);
            $sql = "INSERT INTO `$tableName` (`" . implode("`, `", $cols) . "`) VALUES (" . implode(",", array_fill(0, count($cols), "?")) . ")";
            $pdo->prepare($sql)->execute(array_values($data));
        }
        sendJson(["status" => "success"]);
    }

    if ($action === 'delete') {
        $idToDelete = $_GET['id'];
        // Intentamos borrar primero con el admin_id
        $sql = "DELETE FROM `$tableName` WHERE `$idField` = ?";
        $p = [$idToDelete];
        
        if ($hasAdminId) {
            $sqlWithAdmin = $sql . " AND admin_id = ?";
            $stmt = $pdo->prepare($sqlWithAdmin);
            $stmt->execute([$idToDelete, $adminId]);
            
            // Si no borró nada, intentamos borrarlo sin el filtro de admin_id (para registros huérfanos)
            if ($stmt->rowCount() === 0) {
                $stmt = $pdo->prepare($sql);
                $stmt->execute([$idToDelete]);
            }
        } else {
            $stmt = $pdo->prepare($sql);
            $stmt->execute([$idToDelete]);
        }
        
        sendJson(["status" => "success", "affected" => $stmt->rowCount()]);
    }

} catch (Exception $e) {
    sendJson(["error" => $e->getMessage()], 500);
}
?>