<?php
/**
 * db_connect.php - Configuración Inteligente de Base de Datos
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
    // Si el script corre en Hostinger, 'localhost' es obligatorio
    // Si corre fuera, usamos el host externo
    $isLocal = ($_SERVER['REMOTE_ADDR'] === '127.0.0.1' || $_SERVER['HTTP_HOST'] === 'localhost');
    $currentHost = $isLocal ? $host : 'localhost'; 

    $dsn = "mysql:host=$currentHost;dbname=$db;charset=$charset;port=$port";
    
    try {
        $pdo = new PDO($dsn, $user, $pass, $options);
    } catch (PDOException $e) {
        // Segundo intento con el otro host si el primero falla
        $fallbackHost = ($currentHost === 'localhost') ? $host : 'localhost';
        $dsn = "mysql:host=$fallbackHost;dbname=$db;charset=$charset;port=$port";
        $pdo = new PDO($dsn, $user, $pass, $options);
    }
} catch (PDOException $e) {
    header('Content-Type: application/json');
    echo json_encode(["error" => "Error de conexión: " . $e->getMessage()]);
    exit;
}
?>