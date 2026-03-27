<?php
/**
 * GESTOR_MAS - API Bridge (v148) - FIXED ADMIN_ID HANDLING IN SAVE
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

register_shutdown_function(function() {
    $error = error_get_last();
    if ($error !== NULL && in_array($error['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR])) {
        sendJson([
            "error" => "Error Fatal en el Servidor",
            "details" => $error['message']
        ], 500);
    }
});

$rawData = file_get_contents('php://input');
$input = json_decode($rawData, true) ?: [];

$action = $_GET['action'] ?? $input['action'] ?? '';
$baseTable = $_GET['table'] ?? $input['table'] ?? '';
$providedAdminId = $_GET['admin_id'] ?? $input['admin_id'] ?? '';

try {
    if (!file_exists('db_connect.php')) throw new Exception("Archivo db_connect.php no encontrado.");
    require_once 'db_connect.php';
    if (!isset($pdo)) {
        $msg = isset($database_connection_error) ? $database_connection_error : "No se pudo establecer conexión.";
        throw new Exception("Error de base de datos: $msg");
    }

    // --- ACCIONES PÚBLICAS ---    if ($action === 'test') {
        sendJson(["status" => "online", "v" => 148, "db" => "connected"]);
    }

    if ($action === 'get_administradores') {
        $stmt = $pdo->query("SELECT admin_id as id, nombre FROM usuarios WHERE rol = 'Administrador' ORDER BY nombre");
        sendJson(["success" => true, "data" => $stmt->fetchAll()]);
    }

    if ($action === 'login') {
        $email = trim($input['email'] ?? '');
        $pass = trim($input['password'] ?? '');
        
        if (empty($email) || empty($pass)) sendJson(["error" => "Campos requeridos"], 400);

        $stmt = $pdo->prepare("SELECT * FROM usuarios WHERE email = ? OR username = ? LIMIT 1");
        $stmt->execute([$email, $email]);
        $user = $stmt->fetch();
        
        if ($user) {
            if ($pass === $user['password'] || password_verify($pass, $user['password'])) {
                unset($user['password']);
                sendJson($user);
            }
        }
        sendJson(["error" => "Credenciales incorrectas."], 401);
    }

    // --- ACCIONES PRIVADAS ---

    $adminId = trim((string)$providedAdminId);
    if (empty($adminId)) throw new Exception("Sesión no válida.");

    // Mapeo de sufijos
    $j_users = ['0ca6373096fdcc9b858b2edc942e0284', '1', '573652235', 'c2e0ab9bcd978e1560f67ec35772851dd880'];
    $suffix = in_array($adminId, $j_users) ? '_j' : '_n';

    // Función para encontrar la tabla correcta    $allTables = $pdo->query("SHOW TABLES")->fetchAll(PDO::FETCH_COLUMN);
    function getRealTable($base, $suffix, $allTables) {
        $target = $base . $suffix;
        if (in_array($target, $allTables)) return $target;
        if (in_array($base, $allTables)) return $base;
        return $target;
    }

    $nameMap = [
        'articulos'=>'articulo', 'presupuestos'=>'presupuesto', 'pedidos'=>'pedidos', 
        'clientes'=>'clientes', 'proveedores'=>'proveedores', 'usuarios'=>'usuarios', 
        'agentes'=>'agentes', 'transportistas'=>'transportistas', 'empresa' => 'empresa', 'caja' => 'caja',
        'configuracion' => 'configuracion'
    ];
    
    $baseName = $nameMap[$baseTable] ?? $baseTable;
    $dynamicTables = ['articulo', 'presupuesto', 'pedidos', 'clientes', 'proveedores'];
    
    if (in_array($baseName, $dynamicTables)) {
        $tableName = getRealTable($baseName, $suffix, $allTables);
    } else {
        $tableName = $baseName;
    }

    if ($action === 'sync_all') {
        $syncMap = [
            'agents' => 'agentes', 'transporters' => 'transportistas', 
            'clients' => getRealTable('clientes', $suffix, $allTables),
            'providers' => getRealTable('proveedores', $suffix, $allTables),
            'articles' => getRealTable('articulo', $suffix, $allTables),
            'budgets' => getRealTable('presupuesto', $suffix, $allTables),
            'orders' => getRealTable('pedidos', $suffix, $allTables),
            'users' => 'usuarios', 'empresa' => 'empresa'
        ];
        
        $res = [];
        foreach ($syncMap as $key => $t) {
            try {
                $q = $pdo->query("DESCRIBE `$t` ");
                $cols = $q->fetchAll(PDO::FETCH_COLUMN);
                $sql = "SELECT * FROM `$t` WHERE 1=1";
                $params = [];
                if (in_array('admin_id', $cols)) { $sql .= " AND admin_id = ?"; $params[] = $adminId; }
                $idF = in_array('id', $cols) ? 'id' : (in_array('presupuesto_id', $cols) ? 'presupuesto_id' : '');
                if ($idF) $sql .= " ORDER BY `$idF` DESC";
                $stmt = $pdo->prepare($sql);
                $stmt->execute($params);
                $res[$key] = ["data" => $stmt->fetchAll() ?: []];
            } catch (Exception $e) { 
                $res[$key] = ["data" => [], "error" => $e->getMessage()]; 
            }
        }
        sendJson($res);
    }

    if ($action === 'fetch') {
        $q = $pdo->query("DESCRIBE `$tableName` ");
        $cols = $q->fetchAll(PDO::FETCH_COLUMN);
        $sql = "SELECT * FROM `$tableName` WHERE 1=1";
        $params = [];
        if (in_array('admin_id', $cols)) { $sql .= " AND admin_id = ?"; $params[] = $adminId; }
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        sendJson($stmt->fetchAll());
    }

    if ($action === 'save') {
        $qCols = $pdo->query("DESCRIBE `$tableName` ");
        $validCols = $qCols->fetchAll(PDO::FETCH_COLUMN);
        $idField = in_array('id', $validCols) ? 'id' : (in_array('presupuesto_id', $validCols) ? 'presupuesto_id' : 'admin_id');

        $idVal = $input[$idField] ?? $input['id'] ?? null;
        $isUpdate = ($idVal !== null && $idVal !== '' && $idVal !== 'null');

        $dataToSet = [];
        $inputLower = array_change_key_case($input, CASE_LOWER);

        foreach ($validCols as $col) {
            $colLower = strtolower($col);
            // Handle admin_id first: set it to session admin_id and skip input processing
            if ($colLower === 'admin_id') {
                $dataToSet[$col] = $adminId;
                continue;
            }
            // Skip primary key column (if not admin_id) and system columns            if ($colLower === strtolower($idField) || $colLower === 'created_at' || $colLower === 'updated_at') {
                continue;
            }
            // Process input fields
            if (array_key_exists($colLower, $inputLower)) {
                $val = $inputLower[$colLower];
                $dataToSet[$col] = (is_array($val) || is_object($val)) ? json_encode($val) : $val;
            }
        }

        if ($isUpdate) {
            $sets = []; $params = [];
            foreach ($dataToSet as $c => $v) { $sets[] = "`$c` = ?"; $params[] = $v; }
            $sql = "UPDATE `$tableName` SET " . implode(", ", $sets) . " WHERE `$idField` = ?";
            $params[] = $idVal;
            if (in_array('admin_id', $validCols)) { $sql .= " AND admin_id = ?"; $params[] = $adminId; }
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            $finalId = $idVal;
        } else {
            $cols = array_keys($dataToSet);
            $sql = "INSERT INTO `$tableName` (`" . implode("`, `", $cols) . "`) VALUES (" . implode(", ", array_fill(0, count($cols), "?")) . ")";
            $stmt = $pdo->prepare($sql);
            $stmt->execute(array_values($dataToSet));
            $finalId = $pdo->lastInsertId();
        }
        sendJson(["status" => "success", "last_id" => $finalId]);
    }

    if ($action === 'delete') {
        $idD = $_GET['id'] ?? $input['id'] ?? null;
        if (!$idD) throw new Exception("ID no proporcionado.");
        
        $qCols = $pdo->query("DESCRIBE `$tableName` ");
        $validCols = $qCols->fetchAll(PDO::FETCH_COLUMN);
        $idField = in_array('id', $validCols) ? 'id' : (in_array('presupuesto_id', $validCols) ? 'presupuesto_id' : 'id');
        
        $sql = "DELETE FROM `$tableName` WHERE `$idField` = ?";
        $params = [$idD];
        if (in_array('admin_id', $validCols)) { $sql .= " AND admin_id = ?"; $params[] = $adminId; }
        $pdo->prepare($sql)->execute($params);
        sendJson(["status" => "success"]);
    }

    throw new Exception("Acción no reconocida.");

} catch (Exception $e) { 
    sendJson(["error" => $e->getMessage()], 500); 
}
?>