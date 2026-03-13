<?php
/**
 * db_connect.php - Configuración de Base de Datos Optimizada
 */

$host = 'bisque-anteater-998469.hostingersite.com';
$db   = 'u573652235_gestor_mas';
$user = 'u573652235_gestor';
$pass = 'Jesus1980eduardo';
$port = 3306;
$charset = 'utf8mb4';

$options = [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES   => false,
];

try {
    // En Hostinger, 'localhost' suele ser preferible para conexiones internas
    $isHostinger = (strpos($_SERVER['HTTP_HOST'], 'hostingersite.com') !== false);
    $connectionHost = $isHostinger ? 'localhost' : $host;

    $dsn = "mysql:host=$connectionHost;dbname=$db;charset=$charset;port=$port";
    $pdo = new PDO($dsn, $user, $pass, $options);
    
} catch (PDOException $e) {
    // Si falla el primer intento, probamos con el host remoto explícito
    try {
        $dsn = "mysql:host=$host;dbname=$db;charset=$charset;port=$port";
        $pdo = new PDO($dsn, $user, $pass, $options);
    } catch (PDOException $e2) {
        header('Content-Type: application/json');
        echo json_encode(["error" => "Error de conexión: " . $e2->getMessage()]);
        exit;
    }
}
?>