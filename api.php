<?php
/**
 * GESTOR_MAS - API Bridge (v92) - SAFE SAVE & SYNC
 */
ob_start();
error_reporting(E_ALL);
ini_set('display_errors', 1);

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
$input = json_decode($rawData, true) ?: $_POST ?: [];

$action = $_GET['action'] ?? $input['action'] ?? '';
$baseTable = $_GET['table'] ?? $input['table'] ?? '';
$providedAdminId = $_GET['admin_id'] ?? $input['admin_id'] ?? '';

try {
    require_once 'db_connect.php';
    if (!isset($pdo)) throw new Exception("Base de datos no disponible.");

    if ($action === 'test') {
        sendJson(["status" => "online", "database" => "connected", "php_version" => PHP_VERSION]);
    }

    if ($action === 'login') {
        $email = trim($input['email'] ?? '');
        $password = $input['password'] ?? '';
        if (empty($email) || empty($password)) sendJson(["error" => "Email y contraseña requeridos"], 400);

        $stmt = $pdo->prepare("SELECT * FROM usuarios WHERE LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?) LIMIT 1");
        $stmt->execute([$email, $email]);
        $user = $stmt->fetch();

        if (!$user) sendJson(["error" => "El usuario no existe"], 401);

        $dbPass = $user['password'];
        $isValid = false;
        if ($password === $dbPass || trim($password) === trim($dbPass)) { $isValid = true; } 
        else if (password_verify($password, $dbPass)) { $isValid = true; }
        else if (md5($password) === $dbPass) { $isValid = true; }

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
            'agents' => 'agentes',
            'transporters' => 'transportistas',
            'clients' => 'clientes' . $suffix,
            'providers' => 'proveedores' . $suffix,
            'articles' => 'articulo' . $suffix,
            'budgets' => 'presupuesto' . $suffix,
            'orders' => 'pedidos' . $suffix,
            'users' => 'usuarios',
            'empresa' => 'empresa'
        ];

        $response = [];
        foreach ($tablesToSync as $key => $tableName) {
            try {
                $check = $pdo->query("SHOW TABLES LIKE '$tableName'");
                if ($check->rowCount() == 0) {
                    $baseName = str_replace(['_j', '_n'], '', $tableName);
                    $tableName = $baseName;
                    $checkBase = $pdo->query("SHOW TABLES LIKE '$tableName'");
                    if ($checkBase->rowCount() == 0) { $response[$key] = []; continue; }
                }

                $qCols = $pdo->query("DESCRIBE `$tableName` ");
                $cols = $qCols->fetchAll(PDO::FETCH_COLUMN);
                $hasAdminId = in_array('admin_id', $cols);
                $idField = in_array('presupuesto_id', $cols) ? 'presupuesto_id' : (in_array('id', $cols) ? 'id' : null);

                $sql = "SELECT * FROM `$tableName`";
                $params = [];
                if ($hasAdminId) { $sql .= " WHERE admin_id = ?"; $params[] = $adminId; }
                if ($idField) { $sql .= " ORDER BY `$idField` DESC"; }
                
                $stmt = $pdo->prepare($sql);
                $stmt->execute($params);
                $response[$key] = $stmt->fetchAll() ?: [];
            } catch (Exception $eTable) {
                $response[$key] = [];
            }
        }
        sendJson($response);
    }

    $nameMap = ['articulos'=>'articulo', 'presupuestos'=>'presupuesto', 'pedidos'=>'pedidos', 'clientes'=>'clientes', 'proveedores'=>'proveedores', 'caja'=>'caja', 'configuracion'=>'configuracion', 'usuarios'=>'usuarios', 'agentes'=>'agentes', 'transportistas'=>'transportistas', 'empresa' => 'empresa'];
    $baseName = $nameMap[$baseTable] ?? $baseTable;
    $globalTables = ['usuarios', 'configuracion', 'caja', 'empresa', 'agentes', 'transportistas'];
    $isGlobal = in_array($baseTable, $globalTables);
    $tableName = $isGlobal ? $baseName : ($baseName . $suffix);
    
    $check = $pdo->query("SHOW TABLES LIKE '$tableName'");
    if ($check->rowCount() == 0) { $tableName = $baseName; }

    $qCols = $pdo->query("DESCRIBE `$tableName` ");
    $validColumns = $qCols->fetchAll(PDO::FETCH_COLUMN);
    $hasAdminId = in_array('admin_id', $validColumns);
    $idField = in_array('presupuesto_id', $validColumns) ? 'presupuesto_id' : (in_array('id', $validColumns) ? 'id' : 'admin_id');

    if ($action === 'fetch') {
        $sql = "SELECT * FROM `$tableName` WHERE 1=1";
        $params = [];
        if ($hasAdminId) { $sql .= " AND admin_id = ?"; $params[] = $adminId; }
        
        if (isset($_GET['fecha']) && in_array('fecha', $validColumns)) {
            $sql .= " AND fecha = ?";
            $params[] = $_GET['fecha'];
        }

        $sql .= " ORDER BY `$idField` DESC";
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        sendJson($stmt->fetchAll() ?: []);
    }

    if ($action === 'save') {
        $idVal = $input[$idField] ?? $input['id'] ?? null;
        $data = [];
        foreach ($validColumns as $col) {
            if ($col === $idField || $col === 'created_at' || $col === 'updated_at') continue;
            if ($col === 'admin_id') { $data['admin_id'] = $adminId; continue; }
            if (isset($input[$col])) {
                $val = $input[$col];
                $data[$col] = (is_array($val) || is_object($val)) ? json_encode($val) : $val;
            }
        }
        
        if ($idVal && $idVal !== 'null') {
            $sets = []; $p = [];
            foreach ($data as $c => $v) { $sets[] = "`$c` = ?"; $p[] = $v; }
            $p[] = $idVal;
            $sql = "UPDATE `$tableName` SET " . implode(", ", $sets) . " WHERE `$idField` = ?";
            if ($hasAdminId) { $sql .= " AND admin_id = ?"; $p[] = $adminId; }
            $pdo->prepare($sql)->execute($p);
            $finalId = $idVal;
        } else {
            $cols = array_keys($data);
            $sql = "INSERT INTO `$tableName` (`" . implode("`, `", $cols) . "`) VALUES (" . implode(",", array_fill(0, count($cols), "?")) . ")";
            $pdo->prepare($sql)->execute(array_values($data));
            $finalId = $pdo->lastInsertId();
        }

        // LÓGICA ESPECIAL: Sincronización Presupuesto -> Pedidos (Protegida con Try-Catch)
        if ($baseName === 'presupuesto') {
            try {
                $presupuestoId = $finalId;
                $fecha = $data['fecha'] ?? null;
                $orderTable = 'pedidos' . $suffix;

                $checkOrderTable = $pdo->query("SHOW TABLES LIKE '$orderTable'");
                if ($checkOrderTable->rowCount() > 0) {
                    if ($presupuestoId && $fecha) {
                        $stmtUpdDate = $pdo->prepare("UPDATE `$orderTable` SET fecha = ? WHERE presupuesto_id = ? AND admin_id = ?");
                        $stmtUpdDate->execute([$fecha, $presupuestoId, $adminId]);
                    }

                    if (isset($data['items']) && ($input['tipo'] === 'Venta' || $input['estado'] === 'Firmado' || $input['estado'] === 'Cobrado')) {
                        $items = json_decode($data['items'], true);
                        if (is_array($items)) {
                            $byProvider = [];
                            foreach ($items as $it) {
                                $prov = $it['proveedor'] ?? 'S/D';
                                if (!isset($byProvider[$prov])) $byProvider[$prov] = [];
                                $byProvider[$prov][] = $it;
                            }

                            foreach ($byProvider as $provName => $provItems) {
                                $stmtCheck = $pdo->prepare("SELECT id FROM `$orderTable` WHERE presupuesto_id = ? AND proveedor = ? AND admin_id = ? LIMIT 1");
                                $stmtCheck->execute([$presupuestoId, $provName, $adminId]);
                                $existingOrder = $stmtCheck->fetch();

                                $orderTotal = 0;
                                foreach ($provItems as $pi) { $orderTotal += (float)($pi['totalLinea'] ?? 0); }

                                if ($existingOrder) {
                                    $sqlUpdOrder = "UPDATE `$orderTable` SET items = ?, total = ?, fecha = ? WHERE id = ?";
                                    $pdo->prepare($sqlUpdOrder)->execute([json_encode($provItems), $orderTotal, $fecha, $existingOrder['id']]);
                                } else {
                                    $sqlInsOrder = "INSERT INTO `$orderTable` (admin_id, proveedor, fecha, items, total, presupuesto_id, estado) VALUES (?, ?, ?, ?, ?, ?, ?)";
                                    $pdo->prepare($sqlInsOrder)->execute([$adminId, $provName, $fecha, json_encode($provItems), $orderTotal, $presupuestoId, 'A Pagar']);
                                }
                            }
                        }
                    }
                }
            } catch (Exception $eSync) {
                // No bloqueamos el guardado principal si falla la sincronización de pedidos
                error_log("Sync error: " . $eSync->getMessage());
            }
        }

        sendJson(["status" => "success", "last_id" => $finalId]);
    }

    if ($action === 'delete') {
        $idToDelete = $_GET['id'] ?? $input['id'] ?? null;
        if (!$idToDelete) throw new Exception("ID requerido.");
        $sql = "DELETE FROM `$tableName` WHERE `$idField` = ?";
        if ($hasAdminId) { $stmt = $pdo->prepare($sql . " AND admin_id = ?"); $stmt->execute([$idToDelete, $adminId]); }
        else { $stmt = $pdo->prepare($sql); $stmt->execute([$idToDelete]); }
        sendJson(["status" => "success"]);
    }

} catch (Exception $e) {
    sendJson(["error" => $e->getMessage()], 500);
}
?>