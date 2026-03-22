<?php
/**
 * GESTOR_MAS - API Bridge (v96) - FIX NULL DATA
 */
ob_start();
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

// Captura robusta de JSON
$rawData = file_get_contents('php://input');
$input = json_decode($rawData, true);

// Si json_decode falla, intentar limpiar posibles caracteres invisibles (BOM, etc)
if (json_last_error() !== JSON_ERROR_NONE && !empty($rawData)) {
    $rawData = preg_replace('/[\x00-\x1F\x80-\xFF]/', '', $rawData);
    $input = json_decode($rawData, true);
}

// Fallback a $_POST si no es JSON
if (!$input) { $input = $_POST ?: []; }

// Normalizar claves del input a minúsculas para facilitar el mapeo
$inputNormalized = array_change_key_case($input, CASE_LOWER);

$action = $_GET['action'] ?? $input['action'] ?? '';
$baseTable = $_GET['table'] ?? $input['table'] ?? '';
$providedAdminId = $_GET['admin_id'] ?? $input['admin_id'] ?? '';

try {
    require_once 'db_connect.php';
    if (!isset($pdo)) throw new Exception("Base de datos no disponible.");

    if ($action === 'test') {
        sendJson(["status" => "online", "database" => "connected", "received_keys" => array_keys($input ?: [])]);
    }

    if ($action === 'login') {
        $email = trim($inputNormalized['email'] ?? '');
        $password = $inputNormalized['password'] ?? '';
        if (empty($email) || empty($password)) sendJson(["error" => "Email y contraseña requeridos"], 400);

        $stmt = $pdo->prepare("SELECT * FROM usuarios WHERE LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?) LIMIT 1");
        $stmt->execute([$email, $email]);
        $user = $stmt->fetch();

        if (!$user) sendJson(["error" => "El usuario no existe"], 401);

        $dbPass = $user['password'];
        $isValid = ($password === $dbPass || trim($password) === trim($dbPass) || password_verify($password, $dbPass) || md5($password) === $dbPass);

        if ($isValid) { unset($user['password']); sendJson($user); } 
        else { sendJson(["error" => "Contraseña incorrecta"], 401); }
    }

    // Resolución de Admin ID
    if (empty($providedAdminId) || $providedAdminId === 'undefined' || $providedAdminId === 'null') {
        $stmt = $pdo->query("SELECT admin_id FROM usuarios WHERE rol = 'Administrador' ORDER BY id DESC LIMIT 1");
        $res = $stmt->fetch();
        $adminId = $res ? (string)$res['admin_id'] : '0ca6373096fdcc9b858b2edc942e0284';
    } else {
        $adminId = (string)$providedAdminId;
    }

    $isJUser = ($adminId == '0ca6373096fdcc9b858b2edc942e0284' || $adminId == '1' || $adminId == '573652235');
    $suffix = $isJUser ? '_j' : '_n';

    if ($action === 'sync_all') {
        $tablesToSync = [
            'agents' => 'agentes', 'transporters' => 'transportistas', 'clients' => 'clientes' . $suffix,
            'providers' => 'proveedores' . $suffix, 'articles' => 'articulo' . $suffix,
            'budgets' => 'presupuesto' . $suffix, 'orders' => 'pedidos' . $suffix,
            'users' => 'usuarios', 'empresa' => 'empresa'
        ];
        $response = [];
        foreach ($tablesToSync as $key => $tableName) {
            try {
                $check = $pdo->query("SHOW TABLES LIKE '$tableName'");
                if ($check->rowCount() == 0) { $tableName = str_replace(['_j', '_n'], '', $tableName); }
                $qCols = $pdo->query("DESCRIBE `$tableName` ");
                $cols = $qCols->fetchAll(PDO::FETCH_COLUMN);
                $sql = "SELECT * FROM `$tableName`";
                $params = [];
                if (in_array('admin_id', $cols)) { $sql .= " WHERE admin_id = ?"; $params[] = $adminId; }
                $idF = in_array('presupuesto_id', $cols) ? 'presupuesto_id' : (in_array('id', $cols) ? 'id' : null);
                if ($idF) { $sql .= " ORDER BY `$idF` DESC"; }
                $stmt = $pdo->prepare($sql); $stmt->execute($params);
                $response[$key] = $stmt->fetchAll() ?: [];
            } catch (Exception $e) { $response[$key] = []; }
        }
        sendJson($response);
    }

    $nameMap = ['articulos'=>'articulo', 'presupuestos'=>'presupuesto', 'pedidos'=>'pedidos', 'clientes'=>'clientes', 'proveedores'=>'proveedores', 'caja'=>'caja', 'configuracion'=>'configuracion', 'usuarios'=>'usuarios', 'agentes'=>'agentes', 'transportistas'=>'transportistas', 'empresa' => 'empresa'];
    $baseName = $nameMap[$baseTable] ?? $baseTable;
    $isGlobal = in_array($baseTable, ['usuarios', 'configuracion', 'caja', 'empresa', 'agentes', 'transportistas']);
    $tableName = $isGlobal ? $baseName : ($baseName . $suffix);
    
    $check = $pdo->query("SHOW TABLES LIKE '$tableName'");
    if ($check->rowCount() == 0) { $tableName = $baseName; }

    $qCols = $pdo->query("DESCRIBE `$tableName` ");
    $validColumns = $qCols->fetchAll(PDO::FETCH_COLUMN);
    if (empty($validColumns)) { if ($action === 'fetch') sendJson([]); throw new Exception("Tabla '$tableName' no encontrada."); }

    $idField = in_array('presupuesto_id', $validColumns) ? 'presupuesto_id' : (in_array('id', $validColumns) ? 'id' : 'admin_id');

    if ($action === 'fetch') {
        $sql = "SELECT * FROM `$tableName` WHERE 1=1";
        $params = [];
        if (in_array('admin_id', $validColumns)) { $sql .= " AND admin_id = ?"; $params[] = $adminId; }
        if (isset($_GET['fecha']) && in_array('fecha', $validColumns)) { $sql .= " AND fecha = ?"; $params[] = $_GET['fecha']; }
        $sql .= " ORDER BY `$idField` DESC";
        $stmt = $pdo->prepare($sql); $stmt->execute($params);
        sendJson($stmt->fetchAll() ?: []);
    }

    if ($action === 'save') {
        $idVal = $inputNormalized[$idField] ?? $inputNormalized['id'] ?? null;
        $dataToSave = [];
        foreach ($validColumns as $col) {
            $colLower = strtolower($col);
            if ($colLower === strtolower($idField) || $colLower === 'created_at' || $colLower === 'updated_at') continue;
            if ($colLower === 'admin_id') { $dataToSave[$col] = $adminId; continue; }
            
            // Buscar el valor en el input normalizado
            if (array_key_exists($colLower, $inputNormalized)) {
                $val = $inputNormalized[$colLower];
                $dataToSave[$col] = (is_array($val) || is_object($val)) ? json_encode($val) : $val;
            }
        }
        
        if ($idVal && $idVal !== 'null' && $idVal !== '') {
            $sets = []; $p = [];
            foreach ($dataToSave as $c => $v) { $sets[] = "`$c` = ?"; $p[] = $v; }
            $p[] = $idVal;
            $sql = "UPDATE `$tableName` SET " . implode(", ", $sets) . " WHERE `$idField` = ?";
            if (in_array('admin_id', $validColumns)) { $sql .= " AND admin_id = ?"; $p[] = $adminId; }
            $pdo->prepare($sql)->execute($p);
            $finalId = $idVal;
        } else {
            $cols = array_keys($dataToSave);
            $sql = "INSERT INTO `$tableName` (`" . implode("`, `", $cols) . "`) VALUES (" . implode(",", array_fill(0, count($cols), "?")) . ")";
            $pdo->prepare($sql)->execute(array_values($dataToSave));
            $finalId = $pdo->lastInsertId();
        }

        // Sincronización silenciosa con Pedidos
        if ($baseName === 'presupuesto') {
            try {
                $itemsJson = $dataToSave['items'] ?? null;
                if ($itemsJson) {
                    $items = json_decode($itemsJson, true);
                    $orderTable = 'pedidos' . $suffix;
                    $checkO = $pdo->query("SHOW TABLES LIKE '$orderTable'");
                    if ($checkO->rowCount() > 0 && is_array($items)) {
                        $byProv = [];
                        foreach ($items as $it) { $pr = $it['proveedor'] ?? 'S/D'; $byProv[$pr][] = $it; }
                        foreach ($byProv as $prN => $prI) {
                            $stC = $pdo->prepare("SELECT id FROM `$orderTable` WHERE presupuesto_id = ? AND proveedor = ? AND admin_id = ? LIMIT 1");
                            $stC->execute([$finalId, $prN, $adminId]);
                            $exO = $stC->fetch();
                            $oTot = 0; foreach ($prI as $pi) { $oTot += (float)($pi['totalLinea'] ?? 0); }
                            if ($exO) { $pdo->prepare("UPDATE `$orderTable` SET items = ?, total = ?, fecha = ? WHERE id = ?")->execute([json_encode($prI), $oTot, $dataToSave['fecha'] ?? null, $exO['id']]); }
                            else { $pdo->prepare("INSERT INTO `$orderTable` (admin_id, proveedor, fecha, items, total, presupuesto_id, estado) VALUES (?, ?, ?, ?, ?, ?, ?)")->execute([$adminId, $prN, $dataToSave['fecha'] ?? null, json_encode($prI), $oTot, $finalId, 'A Pagar']); }
                        }
                    }
                }
            } catch (Exception $eS) {}
        }
        sendJson(["status" => "success", "last_id" => $finalId]);
    }

    if ($action === 'delete') {
        $idD = $_GET['id'] ?? $inputNormalized['id'] ?? null;
        if (!$idD) throw new Exception("ID requerido.");
        $sql = "DELETE FROM `$tableName` WHERE `$idField` = ?";
        if (in_array('admin_id', $validColumns)) { $pdo->prepare($sql . " AND admin_id = ?")->execute([$idD, $adminId]); }
        else { $pdo->prepare($sql)->execute([$idD]); }
        sendJson(["status" => "success"]);
    }
    sendJson(["error" => "Acción no válida"], 400);
} catch (Exception $e) { sendJson(["error" => $e->getMessage()], 500); }
?>