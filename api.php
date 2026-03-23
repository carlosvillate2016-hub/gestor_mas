<?php
/**
 * GESTOR_MAS - API Bridge (v120) - DEBUG MAESTRO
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

    $adminId = trim((string)$providedAdminId);
    
    if (empty($adminId) && !in_array($action, ['login', 'test', 'get_administradores', 'signup'])) {
        throw new Exception("Sesión inválida: admin_id no proporcionado.");
    }

    // Mapeo de usuarios con sufijo _j
    $j_users = ['0ca6373096fdcc9b858b2edc942e0284', '1', '573652235', 'c2e0ab9bcd978e1560f67ec35772851dd880'];
    $suffix = in_array($adminId, $j_users) ? '_j' : '_n';

    if ($action === 'test') {
        sendJson([
            "status" => "online", 
            "v" => 120, 
            "admin_id" => $adminId, 
            "suffix" => $suffix
        ]);
    }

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
                
                // Conteo total para debug
                $totalFisico = $pdo->query("SELECT COUNT(*) FROM `$tName`")->fetchColumn();
                
                $sql = "SELECT * FROM `$tName` WHERE 1=1";
                $params = [];
                if (in_array('admin_id', $cols)) { 
                    // Usamos LIKE para ser más flexibles con IDs que puedan venir como int o string
                    $sql .= " AND admin_id LIKE ?"; 
                    $params[] = $adminId; 
                }
                
                $idField = in_array('id', $cols) ? 'id' : (in_array('presupuesto_id', $cols) ? 'presupuesto_id' : '');
                if ($idField) $sql .= " ORDER BY `$idField` DESC";
                
                $stmt = $pdo->prepare($sql); 
                $stmt->execute($params);
                $rows = $stmt->fetchAll(PDO::FETCH_ASSOC) ?: [];

                $res[$key] = [
                    "data" => $rows,
                    "debug" => [
                        "tabla" => $tName,
                        "total_en_tabla" => (int)$totalFisico,
                        "encontrados_para_usuario" => count($rows),
                        "admin_id" => $adminId
                    ]
                ];
            } catch (Exception $e) { $res[$key] = ["data" => [], "error" => $e->getMessage()]; }
        }
        sendJson($res);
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
                if ($cl === strtolower($idField) && (empty($idVal) || $idVal === 'null' || $idVal === '')) continue;
                if ($cl === 'created_at') continue;
                if ($cl === 'admin_id') { $data[$col] = $adminId; continue; }

                if ($baseName === 'pedidos') {
                    if ($cl === 'proveedor' && isset($inputNormalized['cliente'])) {
                        $data[$col] = $inputNormalized['cliente'];
                        continue;
                    }
                    if ($cl === 'proveedor_id' && isset($inputNormalized['cliente_id'])) {
                        $data[$col] = $inputNormalized['cliente_id'];
                        continue;
                    }
                }
                
                if (array_key_exists($cl, $inputNormalized)) {
                    $v = $inputNormalized[$cl];
                    $data[$col] = (is_array($v) || is_object($v)) ? json_encode($v) : $v;
                }
            }
            
            if (!empty($idVal) && $idVal !== 'null' && $idVal !== '') {
                $sets = []; $p = [];
                foreach ($data as $c => $v) { $sets[] = "`$c` = ?"; $p[] = $v; }
                $p[] = $idVal;
                $sql = "UPDATE `$tableName` SET " . implode(", ", $sets) . " WHERE `$idField` = ?";
                if (in_array('admin_id', $validCols)) { $sql .= " AND admin_id = ?"; $p[] = $adminId; }
                $pdo->prepare($sql)->execute($p);
                $finalId = $idVal;
            } else {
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