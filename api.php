<?php
/**
 * GESTOR_MAS - API Bridge v154 (Anti-403 Shield)
 */
// Limpiar cualquier salida previa para evitar errores de cabeceras
while (ob_get_level()) ob_end_clean();
ob_start();

error_reporting(0);
ini_set('display_errors', 0);

// Encabezados CORS ultra-permisivos
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS, DELETE, PUT");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, Origin, Accept, User-Agent");
header("Content-Type: application/json; charset=UTF-8");

// Manejo de Preflight (OPTIONS)
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

function endWithJson($data, $code = 200) {
    ob_clean();
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PARTIAL_OUTPUT_ON_ERROR);
    exit;
}

try {
    if (!file_exists('db_connect.php')) throw new Exception("Error de base de datos");
    require_once 'db_connect.php';
    if (!isset($pdo)) throw new Exception("Error de conexión PDO");

    $input = json_decode(file_get_contents('php://input'), true) ?: [];
    $action = $_GET['action'] ?? $input['action'] ?? '';
    $adminId = $_GET['admin_id'] ?? $input['admin_id'] ?? '';

    if ($action === 'test') {
        endWithJson(["status" => "ok", "v" => 154, "shield" => "active"]);
    }

    if ($action === 'login') {
        $email = trim($input['email'] ?? '');
        $pass = trim($input['password'] ?? '');
        $stmt = $pdo->prepare("SELECT * FROM usuarios WHERE email = ? OR username = ? LIMIT 1");
        $stmt->execute([$email, $email]);
        $u = $stmt->fetch();
        if ($u && ($pass === $u['password'] || password_verify($pass, $u['password']))) {
            unset($u['password']);
            endWithJson($u);
        }
        endWithJson(["error" => "Credenciales incorrectas"], 401);
    }

    if (empty($adminId)) throw new Exception("Sesión inválida");

    $j_list = ['0ca6373096fdcc9b858b2edc942e0284', '1', '573652235', 'c2e0ab9bcd978e1560f67ec35772851dd880'];
    $suffix = in_array($adminId, $j_list) ? '_j' : '_n';
    $allT = $pdo->query("SHOW TABLES")->fetchAll(PDO::FETCH_COLUMN);

    if ($action === 'sync_all') {
        $out = [];
        $sync = [
            'agents'=>'agentes', 'transporters'=>'transportistas', 'users'=>'usuarios', 'empresa'=>'empresa',
            'clients'=>'clientes'.$suffix, 'providers'=>'proveedores'.$suffix, 'articles'=>'articulo'.$suffix,
            'budgets'=>'presupuesto'.$suffix, 'orders'=>'pedidos'.$suffix
        ];
        foreach($sync as $key => $table) {
            if (!in_array($table, $allT)) { $out[$key] = ["data"=>[]]; continue; }
            $q = $pdo->prepare("SELECT * FROM `$table` WHERE admin_id = ?");
            $q->execute([$adminId]);
            $out[$key] = ["data" => $q->fetchAll() ?: []];
        }
        endWithJson($out);
    }

    endWithJson(["status" => "connected", "admin" => $adminId, "suffix" => $suffix]);

} catch (Exception $e) {
    endWithJson(["error" => $e->getMessage()], 500);
}