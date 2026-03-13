<?php
/**
 * db_connect.php - Configuración de Base de Datos MySQL (Hostinger)
 * Versión mejorada - Conexión más confiable
 */

// Configuración de conexión basada en mysql_config.json
$host_primary = 'bisque-anteater-998469.hostingersite.com'; // Host principal desde configuración
$host_fallback = 'localhost'; // Host de respaldo para Hostinger
$db   = 'u573652235_gestor_mas';
$user = 'u573652235_gestor';
$pass = 'Jesus1980eduardo';
$charset = 'utf8mb4';

$options = [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES   => false,
];

try {
     // Intentar con el host principal primero (desde mysql_config.json)
     $dsn = "mysql:host=$host_primary;port=3306;dbname=$db;charset=$charset";
     $pdo = new PDO($dsn, $user, $pass, $options);
} catch (\PDOException $e) {
     // Si falla el host principal, intentamos el host de respaldo
     try {
         $dsn = "mysql:host=$host_fallback;port=3306;dbname=$db;charset=$charset";
         $pdo = new PDO($dsn, $user, $pass, $options);
     } catch (\PDOException $e2) {
         header('Content-Type: application/json');
         echo json_encode(["error" => "Error crítico de conexión: " . $e2->getMessage()]);
         exit;
     }
}
?>