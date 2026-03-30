<?php
/**
 * GESTOR_MAS - API Bridge v160 (Completa)
 */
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
    if (!file_exists('db_connect.php')) throw new Exception("Archivo de conexión no encontrado");
    require_once 'db_connect.php';
    if (!isset($pdo)) throw new Exception("Error de conexión a la base de datos");

    $input = json_decode(file_get_contents('php://input'), true) ?: [];
    $action = $_GET['action'] ?? $input['action'] ?? '';
    $adminId = $_GET['admin_id'] ?? $input['admin_id'] ?? '';

    if ($action === 'test') {
        endWithJson(["status" => "ok", "v" => 160]);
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
        $stmt = $pdo->query("SELECT admin_id as id, nombre FROM usuarios WHERE rol = 'Administrador' ORDER BY nombre");
        endWithJson(["success" => true, "data" => $stmt->fetchAll()]);
    }

    if (empty($adminId)) throw new Exception("Sesión no válida");

    // Lógica de mapeo de tablas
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

    // ACCIÓN: SYNC ALL
    if ($action === 'sync_all') {
        $out = [];
        $sync = [
            'agents'=>'agentes', 'transporters'=>'transportistas', 'users'=>'usuarios', 'empresa'=>'empresa',
            'clients'=>'clientes'.$suffix, 'providers'=>'proveedores'.$suffix, 'articles'=>'articulo'.$suffix,
            'budgets'=>'presupuesto'.$suffix, 'orders'=>'pedidos'.$suffix
        ];
        foreach($sync as $key => $table) {
            $q = $pdo->prepare("SELECT * FROM `$table` WHERE admin_id = ?");
            $q->execute([$adminId]);
            $out[$key] = ["data" => $q->fetchAll() ?: []];
        }
        endWithJson($out);
    }

    // ACCIÓN: FETCH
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

    // ACCIÓN: DELETE
    if ($action === 'delete') {
        $id = $_GET['id'] ?? $input['id'] ?? '';
        if (empty($id)) throw new Exception("ID no proporcionado");
        
        $pk = ($requestedTable === 'presupuestos') ? 'presupuesto_id' : 'id';
        if ($requestedTable === 'empresa') $pk = 'admin_id';

        $stmt = $pdo->prepare("DELETE FROM `$tableName` WHERE `$pk` = ? AND admin_id = ?");
        $stmt->execute([$id, $adminId]);
        endWithJson(["status" => "success", "deleted" => $id]);
    }

    // ACCIÓN: SAVE
    if ($action === 'save') {
        $data = $input;
        unset($data['action'], $data['table']);
        $data['admin_id'] = $adminId;

        $pk = ($requestedTable === 'presupuestos') ? 'presupuesto_id' : 'id';
        if ($requestedTable === 'empresa') $pk = 'admin_id';
        
        $id = $data[$pk] ?? null;
        unset($data[$pk]);

        // Convertir arrays/objetos a JSON para MySQL
        foreach ($data as $key => $val) {
            if (is_array($val)) $data[$key] = json_encode($val, JSON_UNESCAPED_UNICODE);
        }

        if ($id && $requestedTable !== 'empresa') {
            $cols = [];
            foreach ($data as $key => $val) $cols[] = "`$key` = ?";
            $stmt = $pdo->prepare("UPDATE `$tableName` SET " . implode(', ', $cols) . " WHERE `$pk` = ? AND admin_id = ?");
            $stmt->execute(array_merge(array_values($data), [$id, $adminId]));
            endWithJson(["status" => "success", "updated" => $id]);
        } else {
            if ($requestedTable === 'empresa') {
                $pdo->prepare("DELETE FROM empresa WHERE admin_id = ?")->execute([$adminId]);
            }
            $cols = array_keys($data);
            $placeholders = array_fill(0, count($cols), '?');
            $stmt = $pdo->prepare("INSERT INTO `$tableName` (" . implode(', ', $cols) . ") VALUES (" . implode(', ', $placeholders) . ")");
            $stmt->execute(array_values($data));
            endWithJson(["status" => "success", "last_id" => $pdo->lastInsertId()]);
        }
    }

    endWithJson(["error" => "Acción no reconocida"], 400);

} catch (Exception $e) {
    endWithJson(["error" => $e->getMessage()], 500);
}