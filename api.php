<?php
/**
 * GESTOR_MAS - API Bridge (v142) - ENHANCED MAPPING & DATA CLEANING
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
    if (!isset($pdo)) throw new Exception("Error de conexión a la base de datos.");

    // --- ACCIONES PÚBLICAS ---

    if ($action === 'test') {
        sendJson(["status" => "online", "v" => 142]);
    }

    if ($action === 'get_administradores') {
        $stmt = $pdo->query("SELECT admin_id as id, nombre FROM usuarios WHERE rol = 'Administrador' ORDER BY nombre");
        sendJson(["success" => true, "data" => $stmt->fetchAll()]);
    }

    if ($action === 'login') {
        $email = trim($input['email'] ?? '');
        $pass = trim($input['password'] ?? '');
        
        if (empty($email) || empty($pass)) {
            sendJson(["error" => "Email y contraseña son requeridos"], 400);
        }

        $stmt = $pdo->prepare("SELECT * FROM usuarios WHERE email = ? OR username = ? LIMIT 1");
        $stmt->execute([$email, $email]);
        $user = $stmt->fetch();
        
        if ($user) {
            $isValid = ($pass === $user['password']) || (password_verify($pass, $user['password']));
            if ($isValid) {
                unset($user['password']);
                sendJson($user);
            }
        }
        sendJson(["error" => "Credenciales incorrectas."], 401);
    }

    if ($action === 'signup') {
        $email = trim($input['email'] ?? '');
        $pass = trim($input['password'] ?? '');
        $nombre = trim($input['nombre'] ?? '');
        $rol = $input['rol'] ?? 'Vendedor';
        $admin_id_asignado = $input['admin_id_asignado'] ?? '';

        if (empty($email) || empty($pass) || empty($nombre)) throw new Exception("Campos obligatorios vacíos.");

        $stmt = $pdo->prepare("SELECT id FROM usuarios WHERE email = ?");
        $stmt->execute([$email]);
        if ($stmt->fetch()) throw new Exception("El email ya está registrado.");

        $adminId = ($rol === 'Administrador') ? substr(md5(uniqid($email, true)), 0, 12) : $admin_id_asignado;
        
        $stmt = $pdo->prepare("INSERT INTO usuarios (admin_id, username, email, password, nombre, rol) VALUES (?, ?, ?, ?, ?, ?)");
        $stmt->execute([$adminId, $email, $email, $pass, $nombre, $rol]);
        sendJson(["status" => "success", "admin_id" => $adminId]);
    }

    // --- ACCIONES PRIVADAS ---

    $adminId = trim((string)$providedAdminId);
    if (empty($adminId)) throw new Exception("Sesión no válida.");

    $j_users = ['0ca6373096fdcc9b858b2edc942e0284', '1', '573652235', 'c2e0ab9bcd978e1560f67ec35772851dd880'];
    $suffix = in_array($adminId, $j_users) ? '_j' : '_n';

    // Mapeo centralizado de nombres de tabla
    $nameMap = [
        'articulos'=>'articulo', 'presupuestos'=>'presupuesto', 'pedidos'=>'pedidos', 
        'clientes'=>'clientes', 'proveedores'=>'proveedores', 'usuarios'=>'usuarios', 
        'agentes'=>'agentes', 'transportistas'=>'transportistas', 'empresa' => 'empresa', 'caja' => 'caja'
    ];
    $baseName = $nameMap[$baseTable] ?? $baseTable;
    $dynamicTables = ['articulo', 'presupuesto', 'pedidos', 'clientes', 'proveedores'];
    $tableName = in_array($baseName, $dynamicTables) ? ($baseName . $suffix) : $baseName;

    if ($action === 'sync_all') {
        $syncMap = [
            'agents' => 'agentes', 'transporters' => 'transportistas', 
            'clients' => 'clientes' . $suffix, 'providers' => 'proveedores' . $suffix, 
            'articles' => 'articulo' . $suffix, 'budgets' => 'presupuesto' . $suffix, 
            'orders' => 'pedidos' . $suffix, 'users' => 'usuarios', 'empresa' => 'empresa'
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
                $stmt = $pdo->prepare($sql); $stmt->execute($params);
                $res[$key] = ["data" => $stmt->fetchAll() ?: []];
            } catch (Exception $e) { $res[$key] = ["data" => [], "error" => "Tabla $t no disponible"]; }
        }
        sendJson($res);
    }

    if ($action === 'save') {
        $qCols = $pdo->query("DESCRIBE `$tableName` ");
        $validCols = $qCols->fetchAll(PDO::FETCH_COLUMN);
        $idField = in_array('id', $validCols) ? 'id' : (in_array('presupuesto_id', $validCols) ? 'presupuesto_id' : 'admin_id');

        $idVal = $input[$idField] ?? $input['id'] ?? null;
        $isUpdate = ($idVal !== null && $idVal !== '' && $idVal !== 'null' && $idVal !== 'undefined');

        $dataToSet = [];
        $inputLower = array_change_key_case($input, CASE_LOWER);

        foreach ($validCols as $col) {
            $colLower = strtolower($col);
            
            // Saltamos campos automáticos
            if ($colLower === strtolower($idField) || $colLower === 'created_at' || $colLower === 'updated_at') continue;
            
            // REGLA 1: Forzar el admin_id de la sesión
            if ($colLower === 'admin_id') {
                $dataToSet[$col] = $adminId; 
                continue;
            }

            // REGLA 2: Mapeo de Venta -> Pedido (Nombres de columnas proveedor_xxx)
            if ($baseName === 'pedidos') {
                // Prioridad 1: Si enviamos 'proveedor' directamente (nuevo código)
                if ($colLower === 'proveedor' && isset($input['proveedor'])) { 
                    $dataToSet[$col] = $input['proveedor']; 
                    continue; 
                }
                // Prioridad 2: Si no hay proveedor pero hay cliente (viejo código)
                if ($colLower === 'proveedor' && isset($input['cliente'])) { 
                    $dataToSet[$col] = $input['cliente']; 
                    continue; 
                }

                if ($colLower === 'proveedor_id' && isset($input['cliente_id'])) { $dataToSet[$col] = $input['cliente_id']; continue; }
                if ($colLower === 'proveedor_direccion' && isset($input['direccion'])) { $dataToSet[$col] = $input['direccion']; continue; }
                if ($colLower === 'proveedor_localidad' && isset($input['localidad'])) { $dataToSet[$col] = $input['localidad']; continue; }
                if ($colLower === 'proveedor_telefono' && isset($input['telefono'])) { $dataToSet[$col] = $input['telefono']; continue; }
                
                // Mapeo de items si la columna se llama articulos
                if ($colLower === 'articulos' && isset($input['items'])) { 
                    $dataToSet[$col] = (is_array($input['items']) || is_object($input['items'])) ? json_encode($input['items']) : $input['items']; 
                    continue; 
                }
            }

            // REGLA 3: Datos directos (presupuesto_id, total, fecha, items, etc.)
            if (array_key_exists($colLower, $inputLower)) {
                $val = $inputLower[$colLower];
                
                // Limpieza de números (coma por punto) para evitar rechazo de MySQL
                if (in_array($colLower, ['total', 'monto', 'costo', 'precio_venta', 'porcentaje', 'comision']) && is_string($val)) {
                    $val = str_replace(',', '.', $val);
                }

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
            $success = $stmt->execute($params);
            if (!$success) {
                $errorInfo = $stmt->errorInfo();
                sendJson(["error" => "Error en UPDATE SQL: " . $errorInfo[2], "sql" => $sql], 500);
            }
            $finalId = $idVal;
        } else {
            $cols = array_keys($dataToSet);
            $sql = "INSERT INTO `$tableName` (`" . implode("`, `", $cols) . "`) VALUES (" . implode(", ", array_fill(0, count($cols), "?")) . ")";
            $stmt = $pdo->prepare($sql);
            $success = $stmt->execute(array_values($dataToSet));
            
            if (!$success) {
                $errorInfo = $stmt->errorInfo();
                sendJson(["error" => "Error en INSERT SQL: " . $errorInfo[2], "sql" => $sql], 500);
            }
            
            $finalId = $pdo->lastInsertId();
        }
        sendJson(["status" => "success", "last_id" => $finalId]);
    }

    if ($action === 'delete') {
        $qCols = $pdo->query("DESCRIBE `$tableName` ");
        $validCols = $qCols->fetchAll(PDO::FETCH_COLUMN);
        $idField = in_array('id', $validCols) ? 'id' : (in_array('presupuesto_id', $validCols) ? 'presupuesto_id' : 'id');
        
        $idD = $_GET['id'] ?? $input['id'] ?? null;
        if (!$idD) throw new Exception("ID no proporcionado para eliminación.");

        $sql = "DELETE FROM `$tableName` WHERE `$idField` = ?";
        $params = [$idD];
        if (in_array('admin_id', $validCols)) { $sql .= " AND admin_id = ?"; $params[] = $adminId; }
        $pdo->prepare($sql)->execute($params);
        sendJson(["status" => "success"]);
    }

    throw new Exception("Acción no reconocida: $action");

} catch (Exception $e) { 
    sendJson(["error" => $e->getMessage()], 500); 
}
?>