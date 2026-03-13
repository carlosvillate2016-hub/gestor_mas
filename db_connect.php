<?php
/**
 * db_connect.php - Configuración de Base de Datos MySQL (Hostinger)
 */

// Datos de conexión proporcionados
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
     // Intentar conexión externa (necesaria para este entorno)
     $dsn = "mysql:host=$host;port=$port;dbname=$db;charset=$charset";
     $pdo = new PDO($dsn, $user, $pass, $options);
} catch (\PDOException $e) {
     // Fallback a localhost por si el script corre dentro de Hostinger
     try {
         $dsn = "mysql:host=localhost;dbname=$db;charset=$charset";
         $pdo = new PDO($dsn, $user, $pass, $options);
     } catch (\PDOException $e2) {
         header('Content-Type: application/json');
         echo json_encode(["error" => "Error de conexión MySQL: " . $e2->getMessage()]);
         exit;
     }
}
?>