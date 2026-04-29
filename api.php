<?php
/**
 * GESTOR_MAS - API Bridge v165 (Smart Column Filtering)
 */
error_reporting(E_ALL);
ini_set('display_errors', 0);

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS, DELETE");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

function endWithJson($data, $code = 200) {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

try {
    if (!file_exists('db_connect.php')) throw new Exception("Archivo db_connect.php no encontrado");
    require_once 'db_connect.php';
    if (!isset($pdo)) throw new Exception("Error de conexión a la base de datos.");

    $inputJSON = file_get_contents('php://input');
    $input = json_decode($inputJSON, true) ?: [];

    $action = $_GET['action'] ?? $input['action'] ?? '';
    $adminId = $_GET['admin_id'] ?? $input['admin_id'] ?? '';

    if ($action === 'test') {
        endWithJson(["status" => "ok", "v" => 165, "db" => "connected"]);
    }

    if ($action === 'login') {
        $email = trim($input['email'] ?? '');
        $pass = trim($input['password'] ?? '');
        $stmt = $pdo->prepare("SELECT * FROM usuarios WHERE email = ? OR username = ? LIMIT 1");
        $stmt->execute([$email, $email]);
        $u = $stmt->fetch();
        if ($u && ($pass === $u['password'] || password_verify($pass, $u['password']))) {
            unset($u['password']);
            endWithJson($u);
        }
        endWithJson(["error" => "Credenciales incorrectas"], 401);
    }

    if ($action === 'get_administradores') {
        $stmt = $pdo->prepare("SELECT id, nombre, email FROM usuarios WHERE rol = 'Administrador'");
        $stmt->execute();
        $admins = $stmt->fetchAll();
        endWithJson(["success" => true, "data" => $admins]);
    }

    if ($action === 'signup') {
        $email = trim($input['email'] ?? '');
        $pass = trim($input['password'] ?? '');
        $nombre = trim($input['nombre'] ?? '');
        $rol = trim($input['rol'] ?? '');
        $adminCode = trim($input['admin_code'] ?? '');
        $adminIdAsignado = trim($input['admin_id_asignado'] ?? '');

        if (empty($email) || empty($pass) || empty($nombre)) {
            endWithJson(["error" => "Todos los campos son obligatorios"], 400);
        }
        if (!in_array($rol, ['Vendedor', 'Logística', 'Administrador'])) {
            endWithJson(["error" => "Rol no válido. Debe ser Vendedor o Logística"], 400);
        }

        $checkStmt = $pdo->prepare("SELECT id FROM usuarios WHERE email = ? OR username = ? LIMIT 1");
        $checkStmt->execute([$email, $email]);
        if ($checkStmt->fetch()) {
            endWithJson(["error" => "Ya existe un usuario con ese email"], 409);
        }

        if ($rol === 'Administrador') {
            $configStmt = $pdo->prepare("SELECT valor FROM configuracion WHERE clave = 'admin_creation_code' LIMIT 1");
            $configStmt->execute();
            $configRow = $configStmt->fetch();
            $validCode = $configRow ? json_decode($configRow['valor'], true) : 'GESTOR2024';
            if ($adminCode !== $validCode) {
                endWithJson(["error" => "Código de verificación incorrecto"], 403);
            }
            $newAdminId = md5($email . time());
            $hashedPass = password_hash($pass, PASSWORD_DEFAULT);
            $stmt = $pdo->prepare("INSERT INTO usuarios (admin_id, username, password, email, nombre, rol) VALUES (?, ?, ?, ?, ?, ?)");
            $stmt->execute([$newAdminId, $email, $hashedPass, $email, $nombre, 'Administrador']);
            endWithJson(["success" => true, "message" => "Administrador creado con éxito"]);
        }

        if (empty($adminIdAsignado)) {
            endWithJson(["error" => "Debe seleccionar un administrador"], 400);
        }
        $adminStmt = $pdo->prepare("SELECT id, admin_id FROM usuarios WHERE id = ? AND rol = 'Administrador' LIMIT 1");
        $adminStmt->execute([$adminIdAsignado]);
        $adminUser = $adminStmt->fetch();
        if (!$adminUser) {
            endWithJson(["error" => "Administrador no encontrado"], 404);
        }

        $assignedAdminId = $adminUser['admin_id'];
        $hashedPass = password_hash($pass, PASSWORD_DEFAULT);
        $stmt = $pdo->prepare("INSERT INTO usuarios (admin_id, username, password, email, nombre, rol) VALUES (?, ?, ?, ?, ?, ?)");
        $stmt->execute([$assignedAdminId, $email, $hashedPass, $email, $nombre, $rol]);
        endWithJson(["success" => true, "message" => "Usuario registrado con éxito"]);
    }

    if (empty($adminId)) throw new Exception("Sesión no válida (admin_id faltante)");

    $j_list = ['0ca6373096fdcc9b858b2edc942e0284', '1', '573652235', 'c2e0ab9bcd978e1560f67ec35772851dd880'];
    $suffix = in_array($adminId, $j_list) ? '_j' : '_n';
    
    $nameMap = [
        'articulos' => 'articulo',
        'presupuestos' => 'presupuesto',
        'pedidos' => 'pedidos',
        'clientes' => 'clientes',
        'proveedores' => 'proveedores'
    ];

    $globalTables = ['usuarios', 'agentes', 'transportistas', 'empresa', 'configuracion', 'caja'];
    $requestedTable = $_GET['table'] ?? $input['table'] ?? '';
    $isGlobal = in_array($requestedTable, $globalTables);
    $tableName = $isGlobal ? ($requestedTable) : (($nameMap[$requestedTable] ?? $requestedTable) . $suffix);

    if ($action === 'sync_all') {
        $out = [];
        $sync = [
            'agents'=>'agentes', 'transporters'=>'transportistas', 'users'=>'usuarios', 'empresa'=>'empresa',
            'clients'=>'clientes'.$suffix, 'providers'=>'proveedores'.$suffix, 'articles'=>'articulo'.$suffix,
            'budgets'=>'presupuesto'.$suffix, 'orders'=>'pedidos'.$suffix
        ];
        $existingTables = $pdo->query("SHOW TABLES")->fetchAll(PDO::FETCH_COLUMN);
        foreach($sync as $key => $table) {
            if (in_array($table, $existingTables)) {
                $q = $pdo->prepare("SELECT * FROM `$table` WHERE admin_id = ?");
                $q->execute([$adminId]);
                $out[$key] = ["data" => $q->fetchAll() ?: []];
            } else {
                $out[$key] = ["data" => []];
            }
        }
        endWithJson($out);
    }

    if ($action === 'fetch') {
        $sql = "SELECT * FROM `$tableName` WHERE admin_id = ?";
        $params = [$adminId];
        if (isset($_GET['fecha'])) {
            $sql .= " AND fecha = ?";
            $params[] = $_GET['fecha'];
        }
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        endWithJson($stmt->fetchAll());
    }

    if ($action === 'delete') {
        $id = $_GET['id'] ?? $input['id'] ?? '';
        if (empty($id)) throw new Exception("ID no proporcionado");
        $pk = ($requestedTable === 'presupuestos') ? 'presupuesto_id' : 'id';
        if ($requestedTable === 'empresa') $pk = 'admin_id';
        $stmt = $pdo->prepare("DELETE FROM `$tableName` WHERE `$pk` = ? AND admin_id = ?");
        $stmt->execute([$id, $adminId]);
        endWithJson(["status" => "success", "deleted" => $id]);
    }

    if ($action === 'save') {
        $data = $input;
        unset($data['action'], $data['table']);
        $data['admin_id'] = $adminId;
        
        $pk = ($requestedTable === 'presupuestos') ? 'presupuesto_id' : 'id';
        if ($requestedTable === 'empresa') $pk = 'admin_id';
        
        $id = $data[$pk] ?? null;
        unset($data[$pk]);

        // SMART FILTER: Obtener columnas reales de la tabla
        $stmtCols = $pdo->query("DESCRIBE `$tableName` ");
        $validCols = $stmtCols->fetchAll(PDO::FETCH_COLUMN);
        
        // Limpiar datos y filtrar solo columnas válidas
        $filteredData = [];
        foreach ($data as $key => $val) {
            if (in_array($key, $validCols)) {
                if (is_array($val)) $val = json_encode($val, JSON_UNESCAPED_UNICODE);
                $filteredData[$key] = ($val === null) ? '' : $val;
            }
        }

        if ($id && $requestedTable !== 'empresa' && $id !== 'null' && $id !== '') {
            $colsArr = [];
            foreach ($filteredData as $key => $val) $colsArr[] = "`$key` = ?";
            $stmt = $pdo->prepare("UPDATE `$tableName` SET " . implode(', ', $colsArr) . " WHERE `$pk` = ? AND admin_id = ?");
            $stmt->execute(array_merge(array_values($filteredData), [$id, $adminId]));
            endWithJson(["status" => "success", "updated" => $id]);
        } else {
            if ($requestedTable === 'empresa') $pdo->prepare("DELETE FROM empresa WHERE admin_id = ?")->execute([$adminId]);
            $cols = array_keys($filteredData);
            $escapedCols = array_map(function($c) { return "`$c`"; }, $cols);
            $placeholders = array_fill(0, count($cols), '?');
            $stmt = $pdo->prepare("INSERT INTO `$tableName` (" . implode(', ', $escapedCols) . ") VALUES (" . implode(', ', $placeholders) . ")");
            $stmt->execute(array_values($filteredData));
            endWithJson(["status" => "success", "last_id" => $pdo->lastInsertId()]);
        }
    }

    endWithJson(["error" => "Acción no reconocida"], 400);

} catch (Exception $e) {
    endWithJson(["error" => $e->getMessage()], 500);
}
?>