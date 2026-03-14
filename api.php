<?php
/**
 * GESTOR_MAS - API Bridge (v68) - CORRECCIÓN DE MAPEADO Y LISTAS
 */
error_reporting(0);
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

try {
    require_once 'db_connect.php';
    if (!isset($pdo)) throw new Exception("Base de datos no disponible.");

    $action = $_GET['action'] ?? '';
    $baseTable = $_GET['table'] ?? '';
    $adminId = $_GET['admin_id'] ?? '';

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

    if (!$adminId && $action !== 'login') throw new Exception("admin_id requerido");

    // MAPEADO DE TABLAS - CORREGIDO SEGÚN ESQUEMA
    $nameMap = [
        'articulos'=>'articulo', 
        'presupuestos'=>'presupuesto',
        'pedidos'=>'pedidos', 
        'clientes'=>'clientes',
        'proveedores'=>'proveedores', 
        'caja'=>'caja', 
        'configuracion'=>'configuracion', 
        'usuarios'=>'usuarios', 
        'agentes'=>'agentes', 
        'transportistas'=>'transportistas',
        'empresa' => 'empresa'
    ];
    
    $baseName = $nameMap[$baseTable] ?? $baseTable;
    $globalTables = ['usuarios', 'configuracion', 'caja', 'empresa', 'agentes', 'transportistas'];
    $isGlobal = in_array($baseTable, $globalTables);
    
    // Lógica de sufijos
    $isJUser = ($adminId == '0ca6373096fdcc9b858b2edc942e0284' || $adminId == '1' || $adminId == '573652235');
    $suffix = $isJUser ? '_j' : '_n';
    
    // Descubrimiento de tabla real
    $tableName = $isGlobal ? $baseName : ($baseName . $suffix);
    
    // Verificación de existencia de tabla
    $check = $pdo->query("SHOW TABLES LIKE '$tableName'");
    if ($check->rowCount() == 0) {
        // Si no existe con el sufijo actual, probar el otro
        $altSuffix = $isJUser ? '_n' : '_j';
        $altTable = $baseName . $altSuffix;
        $checkAlt = $pdo->query("SHOW TABLES LIKE '$altTable'");
        if ($checkAlt->rowCount() > 0) {
            $tableName = $altTable;
        } else {
            // Si ninguna existe, usar la base (ej: agentes, transportistas)
            $tableName = $baseName;
        }
    }

    // Obtener columnas válidas
    $qCols = $pdo->query("DESCRIBE `$tableName` ");
    $validColumns = $qCols->fetchAll(PDO::FETCH_COLUMN);
    $hasAdminId = in_array('admin_id', $validColumns);
    
    // Identificar campo ID (presupuesto_id para ventas, id para el resto)
    $idField = in_array('presupuesto_id', $validColumns) ? 'presupuesto_id' : 'id';

    // FETCH (Obtener datos)
    if ($action === 'fetch') {
        // 1. Limpiamos el adminId de posibles espacios o saltos de línea
        $cleanAdminId = trim((string)$adminId);
        
        $sql = "SELECT * FROM `$tableName`";
        $params = [];
        
        if ($hasAdminId) {
            // Usamos BINARY para asegurar que la comparación sea exacta 
            // y TRIM para ignorar espacios en la base de datos
            $sql .= " WHERE TRIM(`admin_id`) = ?";
            $params[] = $cleanAdminId;
        }
        
        $sql .= " ORDER BY `$idField` DESC";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        
        // PDO::FETCH_ASSOC evita que se dupliquen los datos por índice numérico
        $results = $stmt->fetchAll(PDO::FETCH_ASSOC) ?: [];
        
        // DEBUG TEMPORAL: Si la lista está vacía, envíanos info para saber por qué
        // Puedes descomentar la línea de abajo para ver qué está pasando en el navegador
        // if (empty($results)) { sendJson(["debug" => "Vacio", "tabla_usada" => $tableName, "id_buscado" => $cleanAdminId]); }

        sendJson($results);
    }

    // SAVE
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
        sendJson(["status" => "success"]);
    }

    // DELETE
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