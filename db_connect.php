<?php
/**
 * db_connect.php - Configuración de Base de Datos MySQL (Hostinger)
 * Versión simplificada - Solo conexión
 */

// Configuración de conexión
$host = 'localhost'; // Hostinger usa localhost internamente
$db   = 'u573652235_gestor_mas';
$user = 'u573652235_gestor';
$pass = 'Jesus1980eduardo';
$charset = 'utf8mb4';

$dsn = "mysql:host=$host;dbname=$db;charset=$charset";
$options = [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES   => false,
];

try {
     $pdo = new PDO($dsn, $user, $pass, $options);
} catch (\PDOException $e) {
     // Si falla localhost (raro en Hostinger), intentamos el host externo
     try {
         $host_ext = 'bisque-anteater-998469.hostingersite.com';
         $dsn_ext = "mysql:host=$host_ext;dbname=$db;charset=$charset";
         $pdo = new PDO($dsn_ext, $user, $pass, $options);
     } catch (\PDOException $e2) {
         header('Content-Type: application/json');
         echo json_encode(["error" => "Error crítico de conexión: " . $e2->getMessage()]);
         exit;
     }
}
?>