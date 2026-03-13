<?php
/**
 * db_connect.php - Configuración de Base de Datos MySQL (Hostinger)
 */

$host_primary = 'localhost'; // En Hostinger, localhost es el más rápido y seguro para scripts internos
$host_external = 'bisque-anteater-998469.hostingersite.com';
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
     // Intentar con localhost primero
     $dsn = "mysql:host=$host_primary;dbname=$db;charset=$charset";
     $pdo = new PDO($dsn, $user, $pass, $options);
} catch (\PDOException $e) {
     try {
         // Si falla localhost, intentar con el host externo
         $dsn = "mysql:host=$host_external;port=3306;dbname=$db;charset=$charset";
         $pdo = new PDO($dsn, $user, $pass, $options);
     } catch (\PDOException $e2) {
         header('Content-Type: application/json');
         echo json_encode(["error" => "Error de conexión MySQL: " . $e2->getMessage()]);
         exit;
     }
}
?>