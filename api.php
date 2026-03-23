<?php
/**
 * GESTOR_MAS - API Bridge (v128) - FIX SAVE + UPDATE PRICES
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
$input = array_change_key_case($input, CASE_LOWER);

$action = $_GET['action'] ?? $input['action'] ?? '';
$baseTable = $_GET['table'] ?? $input['table'] ?? '';
$providedAdminId = $_GET['admin_id'] ?? $input['admin_id'] ?? '';

try {
    if (!file_exists('db_connect.php')) throw new Exception("Archivo db_connect.php no encontrado.");
    require_once 'db_connect.php';
    if (!isset($pdo)) throw new Exception("Error de conexión a la base de datos.");

    // --- ACCIONES PÚBLICAS ---

    if ($action === 'test') {
        sendJson(["status" => "online", "v" => 128]);
    }

    if ($action === 'get_administradores') {
        $stmt = $pdo->query("SELECT admin_id as id, nombre FROM usuarios WHERE rol = 'Administrador' ORDER BY nombre");
        sendJson(["success" => true, "data" => $stmt->fetchAll()]);
    }

    if ($action === 'login') {
        $email = trim($input['email'] ?? '');
        $pass = trim($input['password'] ?? '');
        if (empty($email) || empty($pass)) sendJson(["error" => "Email y contraseña son requeridos"], 400);

        $stmt = $pdo->prepare("SELECT * FROM usuarios WHERE (email = ? OR username = ?) AND password = ?");
        $stmt->execute([$email, $email, $pass]);
        $user = $stmt->fetch();
        
        if ($user) {
            unset($user['password']);
            sendJson($user);
        } else {
            sendJson(["error" => "Credenciales incorrectas."], 401);
        }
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
                $res[$key] = ["data" => $stmt->fetchAll() ?: []];
            } catch (Exception $e) { $res[$key] = ["data" => [], "error" => "Tabla $t no disponible"]; }
        }
        sendJson($res);
    }

    if ($action === 'update_prices') {
        $ids = $input['articleids'] ?? [];
        $target = $input['target'] ?? 'costo';
        $method = $input['method'] ?? 'porcentaje';
        $type = $input['type'] ?? 'aumento';
        $value = floatval($input['value'] ?? 0);
        $tableName = 'articulo' . $suffix;

        foreach ($ids as $id) {
            $stmt = $pdo->prepare("SELECT costo, precio_venta, porcentaje FROM `$tableName` WHERE id = ? AND admin_id = ?");
            $stmt->execute([$id, $adminId]);
            $art = $stmt->fetch();
            if (!$art) continue;

            $newCosto = floatval($art['costo']);
            $newVenta = floatval($art['precio_venta']);
            $margin = floatval($art['porcentaje']);

            if ($method === 'porcentaje') {
                $factor = ($type === 'aumento') ? (1 + $value / 100) : (1 - $value / 100);
                if ($target === 'costo') {
                    $newCosto *= $factor;
                    $newVenta = $newCosto * (1 + $margin / 100);
                } else if ($target === 'precio_venta') {
                    $newVenta *= $factor;
                } else {
                    $newCosto *= $factor;
                    $newVenta *= $factor;
                }
            } else {
                $newCosto = $value;
                $newVenta = round($newCosto * (1 + $margin / 100));
            }
            $upd = $pdo->prepare("UPDATE `$tableName` SET costo = ?, precio_venta = ? WHERE id = ? AND admin_id = ?");
            $upd->execute([$newCosto, $newVenta, $id, $adminId]);
        }
        sendJson(["status" => "success"]);
    }

    if ($action === 'save' || $action === 'delete') {
        $nameMap = [
            'articulos'=>'articulo', 'presupuestos'=>'presupuesto', 'pedidos'=>'pedidos', 
            'clientes'=>'clientes', 'proveedores'=>'proveedores', 'usuarios'=>'usuarios', 
            'agentes'=>'agentes', 'transportistas'=>'transportistas', 'empresa' => 'empresa', 'caja' => 'caja'
        ];
        $baseName = $nameMap[$baseTable] ?? $baseTable;
        $dynamicTables = ['articulo', 'presupuesto', 'pedidos', 'clientes', 'proveedores'];
        $tableName = in_array($baseName, $dynamicTables) ? ($baseName . $suffix) : $baseName;

        $qCols = $pdo->query("DESCRIBE `$tableName` ");
        $validCols = $qCols->fetchAll(PDO::FETCH_COLUMN);
        $idField = in_array('id', $validCols) ? 'id' : (in_array('presupuesto_id', $validCols) ? 'presupuesto_id' : 'admin_id');

        if ($action === 'save') {
            $idVal = $input[$idField] ?? $input['id'] ?? null;
            $data = [];
            foreach ($validCols as $col) {
                $cl = strtolower($col);
                // NUNCA incluir el ID en el array de datos para el SET o INSERT
                if ($cl === strtolower($idField)) continue;
                if ($cl === 'created_at' || $cl === 'updated_at') continue;
                if ($cl === 'admin_id') { $data[$col] = $adminId; continue; }
                
                if ($baseName === 'pedidos') {
                    if ($cl === 'proveedor' && isset($input['cliente'])) { $data[$col] = $input['cliente']; continue; }
                    if ($cl === 'proveedor_id' && isset($input['cliente_id'])) { $data[$col] = $input['cliente_id']; continue; }
                }
                
                if (array_key_exists($cl, $input)) {
                    $v = $input[$cl];
                    $data[$col] = (is_array($v) || is_object($v)) ? json_encode($v) : $v;
                }
            }

            if (!empty($idVal) && $idVal !== 'null' && $idVal !== '') {
                $sets = []; $p = [];
                foreach ($data as $c => $v) { $sets[] = "`$c` = ?"; $p[] = $v; }
                $p[] = $idVal;
                $sql = "UPDATE `$tableName` SET " . implode(", ", $sets) . " WHERE `$idField` = ?";
                if (in_array('admin_id', $validCols)) { $sql .= " AND admin_id = ?"; $p[] = $adminId; }
                $stmt = $pdo->prepare($sql);
                $stmt->execute($p);
                $finalId = $idVal;
            } else {
                $cols = array_keys($data);
                $sql = "INSERT INTO `$tableName` (`" . implode("`, `", $cols) . "`) VALUES (" . implode(",", array_fill(0, count($cols), "?")) . ")";
                $stmt = $pdo->prepare($sql);
                $stmt->execute(array_values($data));
                $finalId = $pdo->lastInsertId();
            }
            sendJson(["status" => "success", "last_id" => $finalId]);
        }

        if ($action === 'delete') {
            $idD = $_GET['id'] ?? $input['id'] ?? null;
            $sql = "DELETE FROM `$tableName` WHERE `$idField` = ?";
            if (in_array('admin_id', $validCols)) $pdo->prepare($sql . " AND admin_id = ?")->execute([$idD, $adminId]);
            else $pdo->prepare($sql)->execute([$idD]);
            sendJson(["status" => "success"]);
        }
    }

    throw new Exception("Acción no reconocida: $action");

} catch (Exception $e) { sendJson(["error" => $e->getMessage()], 500); }
?>