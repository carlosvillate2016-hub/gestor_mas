<?php
/**
 * GESTOR_MAS - API Bridge (v70) - MEJORA EN GUARDADO Y ERRORES
 */
ob_start();
error_reporting(E_ALL); 
ini_set('display_errors', 0); // No mostrar errores como HTML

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

// Capturador de errores fatales para devolver JSON
register_shutdown_function(function() {
    $error = error_get_last();
    if ($error && ($error['type'] === E_ERROR || $error['type'] === E_PARSE || $error['type'] === E_COMPILE_ERROR)) {
        sendJson(["error" => "Error crítico del servidor: " . $error['message']], 500);
    }
});

try {
    if (!file_exists('db_connect.php')) throw new Exception("Archivo de conexión no encontrado.");
    require_once 'db_connect.php';
    if (!isset($pdo)) throw new Exception("Base de datos no disponible.");

    $action = $_GET['action'] ?? '';
    $baseTable = $_GET['table'] ?? '';
    $providedAdminId = $_GET['admin_id'] ?? '';

    // Resolución de admin_id
    function resolveAdminId($id, $pdo) {
        $masterId = '0ca6373096fdcc9b858b2edc942e0284';
        if (empty($id) || $id === 'undefined' || $id === 'null') {
            $stmt = $pdo->query("SELECT admin_id FROM usuarios WHERE rol = 'Administrador' ORDER BY id DESC LIMIT 1");
            $res = $stmt->fetch();
            return $res ? $res['admin_id'] : $masterId;
        }
        return $id;
    }

    if ($action === 'test') sendJson(["status" => "success", "database" => "connected"]);

    // LOGIN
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

    $adminId = resolveAdminId($providedAdminId, $pdo);

    // MAPEADO DE TABLAS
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
    
    $isJUser = (in_array($adminId, ['0ca6373096fdcc9b858b2edc942e0284', 'c2e0ab9bcd978e1560f67ec35772851dd880', '1', '573652235']));
    $suffix = $isJUser ? '_j' : '_n';
    
    $tableName = $isGlobal ? $baseName : ($baseName . $suffix);
    
    // Verificar existencia de tabla
    $check = $pdo->query("SHOW TABLES LIKE '$tableName'");
    if ($check->rowCount() == 0) {
        $tableName = $baseName; // Fallback a tabla sin sufijo
    }

    $qCols = $pdo->query("DESCRIBE `$tableName` ");
    $validColumns = $qCols->fetchAll(PDO::FETCH_COLUMN);
    $hasAdminId = in_array('admin_id', $validColumns);
    $idField = in_array('presupuesto_id', $validColumns) ? 'presupuesto_id' : 'id';

    // FETCH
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
        sendJson($stmt->fetchAll() ?: []);
    }

    // SAVE
    if ($action === 'save') {
        $input = json_decode(file_get_contents("php://input"), true);
        if (!$input) throw new Exception("Datos de entrada inválidos o vacíos.");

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

        if ($idVal && $idVal !== 'null' && $idVal !== '') {
            // UPDATE
            $sets = []; $p = [];
            foreach ($data as $c => $v) { $sets[] = "`$c` = ?"; $p[] = $v; }
            $p[] = $idVal;
            $sql = "UPDATE `$tableName` SET " . implode(", ", $sets) . " WHERE `$idField` = ?";
            $stmt = $pdo->prepare($sql);
            $stmt->execute($p);
        } else {
            // INSERT
            $cols = array_keys($data);
            $sql = "INSERT INTO `$tableName` (`" . implode("`, `", $cols) . "`) VALUES (" . implode(",", array_fill(0, count($cols), "?")) . ")";
            $stmt = $pdo->prepare($sql);
            $stmt->execute(array_values($data));
        }
        sendJson(["status" => "success", "resolved_admin_id" => $adminId]);
    }

    // DELETE
    if ($action === 'delete') {
        $idToDelete = $_GET['id'] ?? null;
        if (!$idToDelete) throw new Exception("ID no proporcionado para eliminar.");
        $sql = "DELETE FROM `$tableName` WHERE `$idField` = ?";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([$idToDelete]);
        sendJson(["status" => "success"]);
    }

} catch (Exception $e) {
    sendJson(["error" => $e->getMessage()], 500);
}
?>