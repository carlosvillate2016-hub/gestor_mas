<?php
/**
 * GESTOR_MAS - API Bridge (v108) - FIX MASS PRICE UPDATE (REPLACE VS SUM)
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
$input = json_decode($rawData, true) ?: [];
$inputNormalized = array_change_key_case($input, CASE_LOWER);

$action = $_GET['action'] ?? $input['action'] ?? '';
$baseTable = $_GET['table'] ?? $input['table'] ?? '';
$providedAdminId = $_GET['admin_id'] ?? $inputNormalized['admin_id'] ?? '';

try {
    if (!file_exists('db_connect.php')) throw new Exception("Error en conexión.");
    require_once 'db_connect.php';
    if (!isset($pdo)) throw new Exception("Conexión no disponible.");

    if ($action === 'test') sendJson(["status" => "online", "v" => 108]);

    $adminId = (string)$providedAdminId;
    if (empty($adminId) || $adminId === 'undefined') {
        $adminId = '0ca6373096fdcc9b858b2edc942e0284'; 
    }

    $j_users = ['0ca6373096fdcc9b858b2edc942e0284', '1', '573652235', 'c2e0ab9bcd978e1560f67ec35772851dd880'];
    $suffix = in_array($adminId, $j_users) ? '_j' : '_n';

    if ($action === 'login') {
        $email = trim($inputNormalized['email'] ?? '');
        $password = $inputNormalized['password'] ?? '';
        $stmt = $pdo->prepare("SELECT * FROM usuarios WHERE LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?) LIMIT 1");
        $stmt->execute([$email, $email]);
        $user = $stmt->fetch();
        if ($user && ($password === $user['password'] || password_verify($password, $user['password']))) {
            unset($user['password']); sendJson($user);
        } else { sendJson(["error" => "Credenciales inválidas"], 401); }
    }

    if ($action === 'sync_all') {
        $map = [
            'agents' => 'agentes', 'transporters' => 'transportistas', 
            'clients' => 'clientes' . $suffix, 'providers' => 'proveedores' . $suffix, 
            'articles' => 'articulo' . $suffix, 'budgets' => 'presupuesto' . $suffix, 
            'orders' => 'pedidos' . $suffix, 'users' => 'usuarios', 'empresa' => 'empresa'
        ];
        $res = [];
        foreach ($map as $key => $tName) {
            try {
                $check = $pdo->query("SHOW TABLES LIKE '$tName'");
                if ($check->rowCount() == 0) $tName = str_replace(['_j', '_n'], '', $tName);
                $qCols = $pdo->query("DESCRIBE `$tName` ");
                $cols = $qCols->fetchAll(PDO::FETCH_COLUMN);
                $sql = "SELECT * FROM `$tName` WHERE 1=1";
                $params = [];
                if (in_array('admin_id', $cols)) { $sql .= " AND admin_id = ?"; $params[] = $adminId; }
                $idF = in_array('id', $cols) ? 'id' : (in_array('presupuesto_id', $cols) ? 'presupuesto_id' : null);
                if ($idF) $sql .= " ORDER BY `$idF` DESC";
                $stmt = $pdo->prepare($sql); $stmt->execute($params);
                $res[$key] = $stmt->fetchAll() ?: [];
            } catch (Exception $e) { $res[$key] = []; }
        }
        sendJson($res);
    }

    if ($action === 'update_prices') {
        $articleIds = $input['articleIds'] ?? [];
        $target = $input['target'] ?? 'costo';
        $method = $input['method'] ?? 'porcentaje';
        $type = $input['type'] ?? 'aumento';
        $val = floatval($input['value'] ?? 0);
        $tableName = 'articulo' . $suffix;

        if (empty($articleIds)) sendJson(["error" => "No se seleccionaron artículos"], 400);

        $idsString = implode(',', array_map('intval', $articleIds));
        
        if ($method === 'porcentaje') {
            $factor = ($type === 'aumento') ? (1 + $val/100) : (1 - $val/100);
            if ($target === 'costo') {
                $sql = "UPDATE `$tableName` SET costo = costo * $factor, precio_venta = (costo * $factor) * (1 + porcentaje/100) WHERE id IN ($idsString) AND admin_id = '$adminId'";
            } else if ($target === 'precio_venta') {
                $sql = "UPDATE `$tableName` SET precio_venta = precio_venta * $factor, porcentaje = ((precio_venta * $factor / NULLIF(costo, 0)) - 1) * 100 WHERE id IN ($idsString) AND admin_id = '$adminId'";
            } else {
                $sql = "UPDATE `$tableName` SET costo = costo * $factor, precio_venta = precio_venta * $factor WHERE id IN ($idsString) AND admin_id = '$adminId'";
            }
        } else {
            // REEMPLAZO FIJO: Se usa el valor directo ($val)
            if ($target === 'costo') {
                $sql = "UPDATE `$tableName` SET costo = $val, precio_venta = $val * (1 + porcentaje/100) WHERE id IN ($idsString) AND admin_id = '$adminId'";
            } else if ($target === 'precio_venta') {
                $sql = "UPDATE `$tableName` SET precio_venta = $val, porcentaje = (($val / NULLIF(costo, 0)) - 1) * 100 WHERE id IN ($idsString) AND admin_id = '$adminId'";
            } else {
                $sql = "UPDATE `$tableName` SET costo = $val, precio_venta = $val WHERE id IN ($idsString) AND admin_id = '$adminId'";
            }
        }

        $pdo->exec($sql);
        sendJson(["status" => "success"]);
    }

    if (!empty($baseTable)) {
        $nameMap = [
            'articulos'=>'articulo', 'presupuestos'=>'presupuesto', 'pedidos'=>'pedidos', 
            'clientes'=>'clientes', 'proveedores'=>'proveedores', 'usuarios'=>'usuarios', 
            'agentes'=>'agentes', 'transportistas'=>'transportistas', 'empresa' => 'empresa'
        ];
        $baseName = $nameMap[$baseTable] ?? $baseTable;
        $isGlobal = in_array($baseTable, ['usuarios', 'empresa', 'agentes', 'transportistas']);
        $tableName = $isGlobal ? $baseName : ($baseName . $suffix);
        
        $check = $pdo->query("SHOW TABLES LIKE '$tableName'");
        if ($check->rowCount() == 0) $tableName = $baseName;

        $qCols = $pdo->query("DESCRIBE `$tableName` ");
        $validCols = $qCols->fetchAll(PDO::FETCH_COLUMN);
        
        $idField = in_array('id', $validCols) ? 'id' : (in_array('presupuesto_id', $validCols) ? 'presupuesto_id' : 'admin_id');

        if ($action === 'save') {
            $idVal = $inputNormalized[$idField] ?? $inputNormalized['id'] ?? null;
            $data = [];
            foreach ($validCols as $col) {
                $cl = strtolower($col);
                if ($cl === strtolower($idField) && (!$idVal || $idVal === 'null')) continue;
                if ($cl === 'created_at' || $cl === 'updated_at') continue;
                if ($cl === 'admin_id') { $data[$col] = $adminId; continue; }
                if (array_key_exists($cl, $inputNormalized)) {
                    $v = $inputNormalized[$cl];
                    $data[$col] = (is_array($v) || is_object($v)) ? json_encode($v) : $v;
                }
            }
            
            if ($idVal && $idVal !== 'null' && $idVal !== '') {
                $sets = []; $p = [];
                foreach ($data as $c => $v) { $sets[] = "`$c` = ?"; $p[] = $v; }
                $p[] = $idVal;
                $sql = "UPDATE `$tableName` SET " . implode(", ", $sets) . " WHERE `$idField` = ?";
                if (in_array('admin_id', $validCols)) { $sql .= " AND admin_id = ?"; $p[] = $adminId; }
                $pdo->prepare($sql)->execute($p);
                $finalId = $idVal;
            } else {
                if (in_array('admin_id', $validCols)) $data['admin_id'] = $adminId;
                $cols = array_keys($data);
                $sql = "INSERT INTO `$tableName` (`" . implode("`, `", $cols) . "`) VALUES (" . implode(",", array_fill(0, count($cols), "?")) . ")";
                $pdo->prepare($sql)->execute(array_values($data));
                $finalId = $pdo->lastInsertId();
            }
            sendJson(["status" => "success", "last_id" => $finalId]);
        }

        if ($action === 'delete') {
            $idD = $_GET['id'] ?? $inputNormalized['id'] ?? null;
            $sql = "DELETE FROM `$tableName` WHERE `$idField` = ?";
            if (in_array('admin_id', $validCols)) $pdo->prepare($sql . " AND admin_id = ?")->execute([$idD, $adminId]);
            else $pdo->prepare($sql)->execute([$idD]);
            sendJson(["status" => "success"]);
        }
    }

} catch (Exception $e) { sendJson(["error" => $e->getMessage()], 500); }
?>