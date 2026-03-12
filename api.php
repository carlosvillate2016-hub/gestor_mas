<?php
/**
 * GESTOR_MAS - API Bridge (v49) - PURE MYSQL EDITION
 */
ob_start();
// error_reporting(E_ALL); // Descomentar para debugging
// ini_set('display_errors', 1); // Descomentar para debugging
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

try {
    if (!file_exists('db_connect.php')) {
        throw new Exception("Archivo db_connect.php no encontrado en el servidor.");
    }
    
    require_once 'db_connect.php';
    
    // Verificar que $pdo esté disponible
    if (!isset($pdo) || !($pdo instanceof PDO)) {
        throw new Exception("Error: Conexión a base de datos no disponible.");
    }

    $action = $_GET['action'] ?? '';
    $baseTable = $_GET['table'] ?? '';
    $adminId = $_GET['admin_id'] ?? '';

    // LOGIN
    if ($action === 'login') {
        try {
            $input = json_decode(file_get_contents("php://input"), true);
            $email = $input['email'] ?? '';
            $pass = $input['password'] ?? '';
            
            $stmt = $pdo->prepare("SELECT * FROM usuarios WHERE email = ?");
            $stmt->execute([$email]);
            $user = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if ($user && password_verify($pass, $user['password'])) {
                sendJson([
                    "status" => "success", 
                    "usuario_id" => $user['id'],           // ID único del usuario
                    "admin_id" => $user['admin_id'],       // ID del administrador (puede ser NULL)
                    "nombre" => $user['nombre'],
                    "email" => $user['email'],
                    "rol" => $user['rol']
                ]);
            } else {
                sendJson(["error" => "Credenciales inválidas"], 401);
            }
        } catch (Exception $e) {
            sendJson(["error" => "Error en login: " . $e->getMessage()], 500);
        }
        exit;
    }

    // REGISTRO
    if ($action === 'signup') {
        $input = json_decode(file_get_contents("php://input"), true);
        $email = $input['email'] ?? '';
        $pass = password_hash($input['password'] ?? '', PASSWORD_DEFAULT);
        $nombre = $input['nombre'] ?? '';
        $rol = $input['rol'] ?? 'Vendedor'; // Rol seleccionado por el usuario
        $adminIdAsignado = $input['admin_id_asignado'] ?? null; // Administrador al que se asigna
        $adminCode = $input['admin_code'] ?? '';
        
        // Verificar código para crear administrador
        if ($rol === 'Administrador') {
            // Obtener el código de habilitación desde configuracion
            $stmt = $pdo->prepare("SELECT valor FROM configuracion WHERE clave = 'habilitar_usuario' LIMIT 1");
            $stmt->execute();
            $config = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if ($config && !empty($adminCode) && $adminCode === $config['valor']) {
                $adminIdAsignado = null;
            } elseif (empty($adminCode)) {
                // Verificar si ya existen administradores
                $stmt = $pdo->prepare("SELECT COUNT(*) as count FROM usuarios WHERE rol = 'Administrador'");
                $stmt->execute();
                $result = $stmt->fetch(PDO::FETCH_ASSOC);
                if ($result['count'] == 0) {
                    // Permitir crear el primer administrador sin código
                    $adminIdAsignado = null;
                } else {
                    sendJson(["error" => "Se requiere código de verificación para crear administrador"], 400);
                }
            } else {
                sendJson(["error" => "Usted no está habilitado para ser administrador"], 400);
            }
        }
        
        $stmt = $pdo->prepare("INSERT INTO usuarios (admin_id, username, password, email, nombre, rol) VALUES (?,?,?,?,?,?)");
        $stmt->execute([$adminIdAsignado, $email, $pass, $email, $nombre, $rol]);
        $newUserId = $pdo->lastInsertId();
        
        sendJson([
            "status" => "success", 
            "usuario_id" => $newUserId,
            "admin_id" => $adminIdAsignado,
            "rol" => $rol,
            "message" => "Usuario registrado correctamente"
        ]);
    }

    // TEST - Endpoint público para verificar conectividad
    if ($action === 'test') {
        sendJson(["status" => "success", "message" => "API funcionando correctamente", "timestamp" => date('Y-m-d H:i:s')]);
    }

    // GET ADMINISTRADORES - Endpoint público para obtener lista de administradores
    if ($action === 'get_administradores') {
        try {
            $stmt = $pdo->prepare("SELECT id, nombre FROM usuarios WHERE rol = 'Administrador' ORDER BY nombre");
            $stmt->execute();
            $admins = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            sendJson([
                "success" => true,
                "data" => $admins,
                "message" => "Administradores obtenidos correctamente"
            ]);
        } catch (Exception $e) {
            sendJson(["success" => false, "message" => "Error al obtener administradores: " . $e->getMessage()], 500);
        }
    }

    if (!$adminId && !in_array($action, ['login', 'signup', 'test'])) {
        throw new Exception("Sesión no válida. Por favor, vuelva a ingresar.");
    }

    // Obtener información del usuario para determinar rol y admin_id
    $userRol = '';
    $userId = null;      // usuario_id del usuario actual
    $userAdminId = null; // admin_id al que pertenece el usuario
    if ($adminId) {
        try {
            $stmt = $pdo->prepare("SELECT id, rol, admin_id FROM usuarios WHERE admin_id = ?");
            $stmt->execute([$adminId]);
            $user = $stmt->fetch(PDO::FETCH_ASSOC);
            $userRol = $user ? ($user['rol'] ?? '') : '';
            $userId = $user ? $user['id'] : null;
            $userAdminId = $user ? $user['admin_id'] : null;
        } catch (Exception $e) {
            // Si hay error obteniendo el rol, asumimos usuario normal
            $userRol = '';
            $userId = null;
            $userAdminId = null;
        }
    }

    // MAPEO DE TABLAS
    // Solo administradores pueden manejar ambas tablas (_j y _n)
    if ($userRol === 'Administrador') {
        // Administradores pueden acceder a ambas tablas según el admin_id específico
        $suffix = ($adminId === 'c2e0ab9bcd978e1560f67ec35772851dd880') ? '_j' : '_n';
    } else {
        // Otros usuarios solo acceden a sus propias tablas
        $suffix = ($adminId === 'c2e0ab9bcd978e1560f67ec35772851dd880') ? '_j' : '_n';
    }
    $nameMap = [
        'articulos'=>'articulo', 'presupuestos'=>'presupuesto', 
        'pedidos'=>'pedidos', 'clientes'=>'clientes', 
        'proveedores'=>'proveedores', 'caja'=>'caja', 'configuracion'=>'configuracion',
        'usuarios'=>'usuarios', 'agentes'=>'agentes', 'transportistas'=>'transportistas',
        'empresa' => 'empresa'
    ];
    
    // Determinar si la tabla es global (no usa sufijos)
    $globalTables = ['usuarios', 'configuracion', 'caja', 'empresa', 'agentes', 'transportistas'];
    $isGlobal = in_array($baseTable, $globalTables);
    
    // Calcular nombre de tabla
    if ($isGlobal) {
        $tableName = $nameMap[$baseTable] ?? $baseTable;
    } else {
        $tableName = ($nameMap[$baseTable] ?? $baseTable) . $suffix;
    }

    // Debug: Log de mapeo de tablas
    error_log("DEBUG: baseTable='$baseTable', isGlobal=" . ($isGlobal ? 'true' : 'false') . ", suffix='$suffix', tableName='$tableName', adminId='$adminId', userRol='$userRol'");

    // Verificación adicional para agentes y transportistas
    if ($baseTable === 'agentes' || $baseTable === 'transportistas') {
        $tableName = $baseTable;
        error_log("DEBUG: Verificación adicional - forzando tabla global para $baseTable -> $tableName");
    }

    switch ($action) {
        case 'fetch':
            $idField = ($baseTable === 'presupuestos') ? 'presupuesto_id' : 'id';
            
            // Lógica especial para tablas de agentes y transportistas
            if (in_array($baseTable, ['agentes', 'transportistas'])) {
                // Estas tablas son compartidas por administrador
                if ($userRol === 'Administrador') {
                    // Administradores ven todos los registros de sus vendedores
                    $sql = "SELECT * FROM `$tableName` WHERE admin_id = ?";
                    $params = [$userId];
                } else {
                    // Vendedores ven solo sus registros asignados
                    $sql = "SELECT * FROM `$tableName` WHERE usuario_id = ?";
                    $params = [$userId];
                }
            } elseif ($baseTable === 'usuarios') {
                // Tabla de usuarios: lógica especial
                if ($userRol === 'Administrador') {
                    // Administradores ven sus vendedores
                    $sql = "SELECT * FROM `$tableName` WHERE admin_id = ? OR id = ?";
                    $params = [$userId, $userId];
                } else {
                    // Vendedores solo se ven a sí mismos
                    $sql = "SELECT * FROM `$tableName` WHERE id = ?";
                    $params = [$userId];
                }
            } else {
                // Todas las demás tablas usan admin_id para filtrar por administrador
                $sql = "SELECT * FROM `$tableName` WHERE admin_id = ?";
                $params = [$userAdminId ?? $userId];
            }
            
            if ($baseTable === 'caja' && isset($_GET['fecha'])) { 
                $sql .= " AND fecha = ?"; 
                $params[] = $_GET['fecha']; 
            }
            
            try {
                // Lógica de ordenamiento por tabla
                if ($baseTable === 'empresa') {
                    $orderClause = "";
                } elseif ($baseTable === 'configuracion') {
                    $orderClause = " ORDER BY created_at DESC";
                } elseif ($baseTable === 'presupuestos') {
                    $orderClause = " ORDER BY presupuesto_id DESC";
                } else {
                    $orderClause = " ORDER BY id DESC";
                }
                
                $stmt = $pdo->prepare($sql . $orderClause);
                $stmt->execute($params);
                sendJson($stmt->fetchAll() ?: []);
            } catch (PDOException $e) {
                if ($e->getCode() == '42S02') {
                    sendJson(["error" => "Tabla '$tableName' no existe o no tiene admin_id. Ejecuta el SQL en PHPMyAdmin."], 404);
                }
                throw $e;
            }
            break;

        case 'save':
            $input = json_decode(file_get_contents("php://input"), true);
            
            // Lógica especial para tablas de agentes y transportistas
            if (in_array($baseTable, ['agentes', 'transportistas'])) {
                // Asignar al administrador correspondiente
                $input['admin_id'] = $userAdminId ?? $userId; // Administrador al que pertenece el usuario
                if ($userRol !== 'Administrador') {
                    $input['usuario_id'] = $userId; // Asignar al usuario actual si no es admin
                }
                $idField = 'id';
                $idVal = $input[$idField] ?? null;
                
                if ($idVal) {
                    // Verificar permisos
                    $checkStmt = $pdo->prepare("SELECT admin_id, usuario_id FROM `$tableName` WHERE `$idField` = ?");
                    $checkStmt->execute([$idVal]);
                    $existingRecord = $checkStmt->fetch(PDO::FETCH_ASSOC);
                    
                    $canModify = false;
                    if ($userRol === 'Administrador') {
                        $canModify = ($existingRecord['admin_id'] == $userId);
                    } else {
                        $canModify = ($existingRecord['usuario_id'] == $userId);
                    }
                    
                    if (!$canModify) {
                        sendJson(["error" => "No tienes permisos para modificar este registro"], 403);
                        break;
                    }
                    
                    $cols = []; $vals = [];
                    foreach ($input as $k => $v) { if($k != $idField) { $cols[] = "`$k` = ?"; $vals[] = is_array($v)?json_encode($v):$v; } }
                    $vals[] = $idVal;
                    $pdo->prepare("UPDATE `$tableName` SET " . implode(",", $cols) . " WHERE `$idField` = ?")->execute($vals);
                } else {
                    $cols = array_keys($input);
                    $vals = array_map(function($v){return is_array($v)?json_encode($v):$v;}, array_values($input));
                    $pdo->prepare("INSERT INTO `$tableName` (`".implode("`,`", $cols)."`) VALUES (".implode(",", array_fill(0, count($cols), "?")).")")->execute($vals);
                }
            } elseif ($baseTable === 'empresa') {
                // Campos básicos que deberían existir
                $fields = ['admin_id', 'nombre', 'direccion', 'telefono'];
                $values = [$adminId, $input['nombre'] ?? '', $input['direccion'] ?? '', $input['telefono'] ?? ''];
                
                // Agregar campos opcionales si existen
                $optionalFields = [];
                if (isset($input['localidad'])) {
                    $fields[] = 'localidad';
                    $values[] = $input['localidad'];
                    $optionalFields[] = 'localidad = VALUES(localidad)';
                }
                if (isset($input['actividad'])) {
                    $fields[] = 'actividad';
                    $values[] = $input['actividad'];
                    $optionalFields[] = 'actividad = VALUES(actividad)';
                }
                
                $placeholders = str_repeat('?,', count($fields) - 1) . '?';
                $updateClause = $optionalFields ? ' ON DUPLICATE KEY UPDATE nombre = VALUES(nombre), direccion = VALUES(direccion), telefono = VALUES(telefono)' . 
                               ($optionalFields ? ', ' . implode(', ', $optionalFields) : '') : '';
                
                $stmt = $pdo->prepare("INSERT INTO empresa (" . implode(',', $fields) . ") VALUES ($placeholders) $updateClause");
                $stmt->execute($values);
            } elseif ($baseTable === 'configuracion') {
                $stmt = $pdo->prepare("INSERT INTO `$tableName` (admin_id, clave, valor) VALUES (?,?,?) ON DUPLICATE KEY UPDATE valor = VALUES(valor)");
                $stmt->execute([$adminId, $input['clave'], is_array($input['valor']) ? json_encode($input['valor']) : $input['valor']]);
            } else {
                $input['admin_id'] = $adminId;
                $idField = ($baseTable === 'presupuestos') ? 'presupuesto_id' : 'id';
                $idVal = $input[$idField] ?? null;
                
                if ($idVal) {
                    $cols = []; $vals = [];
                    foreach ($input as $k => $v) { if($k != $idField) { $cols[] = "`$k` = ?"; $vals[] = is_array($v)?json_encode($v):$v; } }
                    $vals[] = $idVal; $vals[] = $adminId;
                    $pdo->prepare("UPDATE `$tableName` SET " . implode(",", $cols) . " WHERE `$idField` = ? AND admin_id = ?")->execute($vals);
                } else {
                    $cols = array_keys($input);
                    $vals = array_map(function($v){return is_array($v)?json_encode($v):$v;}, array_values($input));
                    $pdo->prepare("INSERT INTO `$tableName` (`".implode("`,`", $cols)."`) VALUES (".implode(",", array_fill(0, count($cols), "?")).")")->execute($vals);
                }
            }
            sendJson(["status" => "success"]);
            break;

        case 'delete':
            $idField = ($baseTable === 'presupuestos') ? 'presupuesto_id' : 'id';
            
            // Lógica especial para tablas de agentes y transportistas
            if (in_array($baseTable, ['agentes', 'transportistas'])) {
                // Verificar permisos
                $checkStmt = $pdo->prepare("SELECT admin_id, usuario_id FROM `$tableName` WHERE `$idField` = ?");
                $checkStmt->execute([$_GET['id']]);
                $existingRecord = $checkStmt->fetch(PDO::FETCH_ASSOC);
                
                $canDelete = false;
                if ($userRol === 'Administrador') {
                    $canDelete = ($existingRecord['admin_id'] == $userId);
                } else {
                    $canDelete = ($existingRecord['usuario_id'] == $userId);
                }
                
                if (!$canDelete) {
                    sendJson(["error" => "No tienes permisos para eliminar este registro"], 403);
                    break;
                }
                
                $pdo->prepare("DELETE FROM `$tableName` WHERE `$idField` = ?")->execute([$_GET['id']]);
            } else {
                $pdo->prepare("DELETE FROM `$tableName` WHERE `$idField` = ? AND admin_id = ?")->execute([$_GET['id'], $adminId]);
            }
            sendJson(["status" => "success"]);
            break;

        default:
            sendJson(["error" => "Acción no reconocida: $action"], 400);
            break;
    }
} catch (Exception $e) {
    sendJson(["error" => "Error interno del servidor: " . $e->getMessage()], 500);
}
?>