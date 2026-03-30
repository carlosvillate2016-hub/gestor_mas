<?php
/**
 * GESTOR_MAS - API Bridge v152 (Shielded for Mobile Integrity)
 */
ob_start(); // Iniciar captura de salida para evitar ruidos
error_reporting(0);
ini_set('display_errors', 0);

header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST, GET, OPTIONS, DELETE");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit;

function endWithJson($data, $code = 200) {
    if (ob_get_length()) ob_clean(); // Limpiar CUALQUIER texto previo (avisos, espacios)
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PARTIAL_OUTPUT_ON_ERROR);
    ob_end_flush();
    exit;
}

// Capturar errores fatales y convertirlos a JSON
register_shutdown_function(function() {
    $err = error_get_last();
    if ($err && in_array($err['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR])) {
        endWithJson(["error" => "Error interno", "detail" => $err['message']], 500);
    }
});

try {
    if (!file_exists('db_connect.php')) throw new Exception("Error de configuración (db)");
    require_once 'db_connect.php';
    if (!isset($pdo)) throw new Exception("Error de base de datos (pdo)");

    $input = json_decode(file_get_contents('php://input'), true) ?: [];
    $action = $_GET['action'] ?? $input['action'] ?? '';
    $adminId = $_GET['admin_id'] ?? $input['admin_id'] ?? '';

    // Acción de Test rápida
    if ($action === 'test') {
        endWithJson(["status" => "ok", "v" => 152, "auth" => !!$adminId]);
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

    // Lógica de sufijos y tablas
    $j_list = ['0ca6373096fdcc9b858b2edc942e0284', '1', '573652235', 'c2e0ab9bcd978e1560f67ec35772851dd880'];
    $suffix = in_array($adminId, $j_list) ? '_j' : '_n';
    
    $allT = $pdo->query("SHOW TABLES")->fetchAll(PDO::FETCH_COLUMN);
    $map = [
        'articulos'=>'articulo', 'presupuestos'=>'presupuesto', 'pedidos'=>'pedidos', 
        'clientes'=>'clientes', 'proveedores'=>'proveedores', 'usuarios'=>'usuarios',
        'agentes'=>'agentes', 'transportistas'=>'transportistas', 'empresa'=>'empresa',
        'caja'=>'caja', 'configuracion'=>'configuracion'
    ];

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

    // Respuesta genérica si no hay acción
    endWithJson(["status" => "connected", "admin" => $adminId]);

} catch (Exception $e) {
    endWithJson(["error" => $e->getMessage()], 500);
}
?>