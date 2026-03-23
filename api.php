<?php
/**
 * GESTOR_MAS - API Bridge (v124) - SOLUCIÓN DE RAÍZ: MAPEO ESTRICTO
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

$rawData = file_get_contents('php://input');
$input = json_decode($rawData, true);
if (json_last_error() !== JSON_ERROR_NONE && !empty($rawData)) {
    sendJson(["error" => "JSON inválido"], 400);
}
$input = $input ?: [];
$inputNormalized = array_change_key_case($input, CASE_LOWER);

$action = $_GET['action'] ?? $inputNormalized['action'] ?? '';
$baseTable = $_GET['table'] ?? $inputNormalized['table'] ?? '';
$providedAdminId = $_GET['admin_id'] ?? $inputNormalized['admin_id'] ?? '';

try {
    if (!file_exists('db_connect.php')) throw new Exception("Archivo de conexión no encontrado.");
    require_once 'db_connect.php';
    if (!isset($pdo)) throw new Exception("Base de datos no conectada.");

    $adminId = trim((string)$providedAdminId);
    if (empty($adminId) && !in_array($action, ['login', 'test', 'get_administradores', 'signup'])) {
        throw new Exception("Sesión inválida.");
    }

    // Determinación de sufijo (SOLO _j o _n)
    $j_users = ['0ca6373096fdcc9b858b2edc942e0284', '1', '573652235', 'c2e0ab9bcd978e1560f67ec35772851dd880'];
    $suffix = in_array($adminId, $j_users) ? '_j' : '_n';

    if ($action === 'test') {
        sendJson(["status" => "online", "v" => 124, "admin_id" => $adminId, "suffix" => $suffix]);
    }

    // Lógica de Mapeo de Raíz
    $nameMap = [
        'articulos'=>'articulo', 'presupuestos'=>'presupuesto', 'pedidos'=>'pedidos', 
        'clientes'=>'clientes', 'proveedores'=>'proveedores', 'usuarios'=>'usuarios', 
        'agentes'=>'agentes', 'transportistas'=>'transportistas', 'empresa' => 'empresa', 'caja' => 'caja'
    ];

    $baseName = $nameMap[$baseTable] ?? $baseTable;
    $dynamicTables = ['articulo', 'presupuesto', 'pedidos', 'clientes', 'proveedores'];
    
    // FORZADO: Si es dinámica, lleva sufijo. Si es global, no.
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
                $p = [];
                if (in_array('admin_id', $cols)) { $sql .= " AND admin_id = ?"; $p[] = $adminId; }
                $idF = in_array('id', $cols) ? 'id' : (in_array('presupuesto_id', $cols) ? 'presupuesto_id' : '');
                if ($idF) $sql .= " ORDER BY `$idF` DESC";
                $stmt = $pdo->prepare($sql); $stmt->execute($p);
                $res[$key] = ["data" => $stmt->fetchAll(PDO::FETCH_ASSOC) ?: []];
            } catch (Exception $e) { $res[$key] = ["data" => [], "error" => "Tabla $t no encontrada"]; }
        }
        sendJson($res);
    }

    if ($action === 'save') {
        try {
            $qCols = $pdo->query("DESCRIBE `$tableName` ");
            $validCols = $qCols->fetchAll(PDO::FETCH_COLUMN);
        } catch (Exception $e) {
            throw new Exception("Error Crítico: La tabla '$tableName' no existe en la base de datos.");
        }

        $idField = in_array('id', $validCols) ? 'id' : (in_array('presupuesto_id', $validCols) ? 'presupuesto_id' : 'admin_id');
        $idVal = $inputNormalized[$idField] ?? $inputNormalized['id'] ?? null;
        
        $data = [];
        foreach ($validCols as $col) {
            $cl = strtolower($col);
            if ($cl === strtolower($idField) && (empty($idVal) || $idVal === 'null' || $idVal === '')) continue;
            if ($cl === 'created_at' || $cl === 'updated_at') continue;
            if ($cl === 'admin_id') { $data[$col] = $adminId; continue; }

            // Normalización para Pedidos (Viene de Ventas)
            if ($baseName === 'pedidos') {
                if ($cl === 'proveedor' && isset($inputNormalized['cliente'])) { $data[$col] = $inputNormalized['cliente']; continue; }
                if ($cl === 'proveedor_id' && isset($inputNormalized['cliente_id'])) { $data[$col] = $inputNormalized['cliente_id']; continue; }
            }
            
            if (array_key_exists($cl, $inputNormalized)) {
                $v = $inputNormalized[$cl];
                $data[$col] = (is_array($v) || is_object($v)) ? json_encode($v) : $v;
            }
        }

        if (empty($data)) throw new Exception("No hay campos válidos para guardar en $tableName.");

        if (!empty($idVal) && $idVal !== 'null' && $idVal !== '') {
            $sets = []; $params = [];
            foreach ($data as $c => $v) { $sets[] = "`$c` = ?"; $params[] = $v; }
            $params[] = $idVal;
            $sql = "UPDATE `$tableName` SET " . implode(", ", $sets) . " WHERE `$idField` = ?";
            if (in_array('admin_id', $validCols)) { $sql .= " AND admin_id = ?"; $params[] = $adminId; }
            $pdo->prepare($sql)->execute($params);
            $finalId = $idVal;
        } else {
            $cols = array_keys($data);
            $sql = "INSERT INTO `$tableName` (`" . implode("`, `", $cols) . "`) VALUES (" . implode(",", array_fill(0, count($cols), "?")) . ")";
            $pdo->prepare($sql)->execute(array_values($data));
            $finalId = $pdo->lastInsertId();
        }
        sendJson(["status" => "success", "last_id" => $finalId, "table" => $tableName]);
    }

    if ($action === 'delete') {
        $idD = $_GET['id'] ?? $inputNormalized['id'] ?? null;
        if (empty($idD)) throw new Exception("ID requerido.");
        $q = $pdo->query("DESCRIBE `$tableName` ");
        $cols = $q->fetchAll(PDO::FETCH_COLUMN);
        $idF = in_array('id', $cols) ? 'id' : (in_array('presupuesto_id', $cols) ? 'presupuesto_id' : 'admin_id');
        $sql = "DELETE FROM `$tableName` WHERE `$idF` = ?";
        if (in_array('admin_id', $cols)) $pdo->prepare($sql . " AND admin_id = ?")->execute([$idD, $adminId]);
        else $pdo->prepare($sql)->execute([$idD]);
        sendJson(["status" => "success"]);
    }

} catch (Exception $e) { sendJson(["error" => $e->getMessage()], 500); }
?>