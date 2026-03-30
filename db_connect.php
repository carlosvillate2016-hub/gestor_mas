<?php
/**
 * db_connect.php - Conexión robusta para Hostinger
 */
$host = 'localhost'; // Cambiado a localhost por ser estándar en Hostinger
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
} catch (PDOException $e) {
    // Fallback a IP local si localhost falla
    try {
        $pdo = new PDO("mysql:host=127.0.0.1;dbname=$db;charset=$charset", $user, $pass, $options);
    } catch (PDOException $e2) {
        // El error será capturado por api.php
    }
}
?>