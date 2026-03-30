<?php
/**
 * GESTOR_MAS - API Bridge (Optimized for Mobile/JSON Integrity)
 */
// Evitar cualquier salida previa
ob_start();
error_reporting(0); // Silenciamos avisos que podrían ensuciar el JSON
ini_set('display_errors', 0);

// Forzar cabeceras antes de cualquier lógica
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST, GET, OPTIONS, DELETE");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
header("X-Content-Type-Options: nosniff"); // Prevenir MIME sniffing en móviles

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit;
}

function sendJson($data, $code = 200) {
    // Limpiar cualquier buffer previo (avisos, espacios)
    if (ob_get_length()) ob_clean();
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PARTIAL_OUTPUT_ON_ERROR);
    exit;
}

// Captura de errores fatales para devolver JSON en lugar de HTML
register_shutdown_function(function() {
    $error = error_get_last();
    if ($error !== NULL && in_array($error['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR])) {
        sendJson([
            "error" => "Error interno del servidor",
            "details" => "Falla crítica en PHP"
        ], 500);
    }
});

$rawData = file_get_contents('php://input');
$input = json_decode($rawData, true) ?: [];

$action = $_GET['action'] ?? $input['action'] ?? '';
$baseTable = $_GET['table'] ?? $input['table'] ?? '';
$providedAdminId = $_GET['admin_id'] ?? $input['admin_id'] ?? '';
$providedFecha = $_GET['fecha'] ?? $input['fecha'] ?? '';

try {
    if (!file_exists('db_connect.php')) {
        throw new Exception("Configuración de BD ausente.");
    }
    require_once 'db_connect.php';
    if (!isset($pdo)) {
        throw new Exception("Error de conexión a base de datos.");
    }

    // --- ACCIONES PÚBLICAS ---
    if ($action === 'test') {
        sendJson(["status" => "online", "v" => 151, "db" => "connected"]);
    }

    if ($action === 'get_administradores') {
        $stmt = $pdo->query("SELECT admin_id as id, nombre FROM usuarios WHERE rol = 'Administrador' ORDER BY nombre");
        sendJson(["success" => true, "data" => $stmt->fetchAll()]);
    }

    if ($action === 'login') {
        $email = trim($input['email'] ?? '');
        $pass = trim($input['password'] ?? '');
        if (empty($email) || empty($pass)) {
            sendJson(["error" => "Email y contraseña requeridos"], 400);
        }
        $stmt = $pdo->prepare("SELECT * FROM usuarios WHERE email = ? OR username = ? LIMIT 1");
        $stmt->execute([$email, $email]);
        $user = $stmt->fetch();
        if ($user) {
            if ($pass === $user['password'] || password_verify($pass, $user['password'])) {
                unset($user['password']);
                sendJson($user);
            }
        }
        sendJson(["error" => "Credenciales inválidas."], 401);
    }

    // --- ACCIONES PRIVADAS ---
    $adminId = trim((string)$providedAdminId);
    if (empty($adminId)) {
        throw new Exception("Sesión expirada o inválida.");
    }

    // Mapeo de sufijos (J vs N)
    $j_users = ['0ca6373096fdcc9b858b2edc942e0284', '1', '573652235', 'c2e0ab9bcd978e1560f67ec35772851dd880'];
    $suffix = in_array($adminId, $j_users) ? '_j' : '_n';

    $allTables = $pdo->query("SHOW TABLES")->fetchAll(PDO::FETCH_COLUMN);

    function getRealTable($base, $suffix, $allTables) {
        $target = $base . $suffix;
        if (in_array($target, $allTables)) return $target;
        if (in_array($base, $allTables)) return $base;
        return $target;
    }

    $nameMap = [
        'articulos' => 'articulo',
        'presupuestos' => 'presupuesto',
        'pedidos' => 'pedidos',
        'clientes' => 'clientes',
        'proveedores' => 'proveedores',
        'usuarios' => 'usuarios',
        'agentes' => 'agentes',
        'transportistas' => 'transportistas',
        'empresa' => 'empresa',
        'caja' => 'caja',
        'configuracion' => 'configuracion'
    ];

    $baseName = $nameMap[$baseTable] ?? $baseTable;
    $dynamicTables = ['articulo', 'presupuesto', 'pedidos', 'clientes', 'proveedores'];

    if (in_array($baseName, $dynamicTables)) {
        $tableName = getRealTable($baseName, $suffix, $allTables);
    } else {
        $tableName = $baseName;
    }

    // --- SYNC ALL ---
    if ($action === 'sync_all') {
        $syncMap = [
            'agents' => 'agentes',
            'transporters' => 'transportistas',
            'clients' => getRealTable('clientes', $suffix, $allTables),
            'providers' => getRealTable('proveedores', $suffix, $allTables),
            'articles' => getRealTable('articulo', $suffix, $allTables),
            'budgets' => getRealTable('presupuesto', $suffix, $allTables),
            'orders' => getRealTable('pedidos', $suffix, $allTables),
            'users' => 'usuarios',
            'empresa' => 'empresa'
        ];

        $res = [];
        foreach ($syncMap as $key => $t) {
            if (!in_array($t, $allTables)) {
                $res[$key] = ["data" => []];
                continue;
            }
            try {
                $q = $pdo->query("DESCRIBE `$t` ");
                $cols = $q->fetchAll(PDO::FETCH_COLUMN);
                $sql = "SELECT * FROM `$t` WHERE 1=1";
                $params = [];
                if (in_array('admin_id', $cols)) {
                    $sql .= " AND admin_id = ?";
                    $params[] = $adminId;
                }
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

    // --- FETCH ---
    if ($action === 'fetch') {
        if (!in_array($tableName, $allTables)) sendJson([]);
        $q = $pdo->query("DESCRIBE `$tableName` ");
        $cols = $q->fetchAll(PDO::FETCH_COLUMN);
        $sql = "SELECT * FROM `$tableName` WHERE 1=1";
        $params = [];
        if (in_array('admin_id', $cols)) {
            $sql .= " AND admin_id = ?";
            $params[] = $adminId;
        }
        if (!empty($providedFecha) && in_array('fecha', $cols)) {
            $sql .= " AND fecha = ?";
            $params[] = $providedFecha;
        }
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        sendJson($stmt->fetchAll());
    }

    // --- SAVE ---
    if ($action === 'save') {
        if (!in_array($tableName, $allTables)) throw new Exception("Tabla no encontrada.");
        
        $qCols = $pdo->query("DESCRIBE `$tableName` ");
        $validCols = $qCols->fetchAll(PDO::FETCH_COLUMN);

        $primaryKey = 'id';
        if ($tableName === 'empresa') {
            $primaryKey = 'admin_id';
        } elseif (in_array('presupuesto_id', $validCols)) {
            $primaryKey = 'presupuesto_id';
        }

        $idVal = $input[$primaryKey] ?? $input['id'] ?? null;
        
        if ($tableName === 'empresa') {
            $check = $pdo->prepare("SELECT 1 FROM empresa WHERE admin_id = ?");
            $check->execute([$adminId]);
            $isUpdate = (bool)$check->fetch();
            $idVal = $adminId;
        } else {
            $isUpdate = ($idVal !== null && $idVal !== '' && $idVal !== 'null');
        }

        $dataToSet = [];
        $inputLower = array_change_key_case($input, CASE_LOWER);

        foreach ($validCols as $col) {
            $colLower = strtolower($col);
            if ($colLower === 'admin_id') {
                $dataToSet[$col] = $adminId;
                continue;
            }
            if (in_array($colLower, ['created_at', 'updated_at'])) continue;
            
            if (array_key_exists($colLower, $inputLower)) {
                $val = $inputLower[$colLower];
                $dataToSet[$col] = (is_array($val) || is_object($val)) ? json_encode($val) : $val;
            }
        }

        if ($isUpdate) {
            $sets = [];
            $params = [];
            foreach ($dataToSet as $c => $v) {
                if ($c === $primaryKey && $tableName !== 'empresa') continue;
                $sets[] = "`$c` = ?";
                $params[] = $v;
            }
            $sql = "UPDATE `$tableName` SET " . implode(", ", $sets) . " WHERE `$primaryKey` = ?";
            $params[] = $idVal;
            $pdo->prepare($sql)->execute($params);
            $finalId = $idVal;
        } else {
            $colList = [];
            $params = [];
            foreach ($dataToSet as $c => $v) {
                if ($c === $primaryKey && $tableName !== 'empresa') continue;
                $colList[] = "`$c`";
                $params[] = $v;
            }
            $sql = "INSERT INTO `$tableName` (" . implode(", ", $colList) . ") VALUES (" . implode(", ", array_fill(0, count($colList), "?")) . ")";
            $pdo->prepare($sql)->execute($params);
            $finalId = ($tableName === 'empresa') ? $adminId : $pdo->lastInsertId();
        }
        sendJson(["status" => "success", "last_id" => $finalId]);
    }

    // --- DELETE ---
    if ($action === 'delete') {
        $idD = $_GET['id'] ?? $input['id'] ?? null;
        if ($idD === null) throw new Exception("ID requerido.");

        $qCols = $pdo->query("DESCRIBE `$tableName` ");
        $validCols = $qCols->fetchAll(PDO::FETCH_COLUMN);
        
        $primaryKey = in_array('presupuesto_id', $validCols) ? 'presupuesto_id' : ($tableName === 'empresa' ? 'admin_id' : 'id');

        $sql = "DELETE FROM `$tableName` WHERE `$primaryKey` = ?";
        $params = [$idD];
        if (in_array('admin_id', $validCols)) {
            $sql .= " AND admin_id = ?";
            $params[] = $adminId;
        }
        $pdo->prepare($sql)->execute($params);
        sendJson(["status" => "success"]);
    }

    throw new Exception("Acción no reconocida.");
} catch (Exception $e) {
    sendJson(["error" => $e->getMessage()], 500);
}
?>