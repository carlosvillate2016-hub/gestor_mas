<?php
/**
 * db_connect.php - Optimizado para Hostinger con credenciales originales
 */
$host = '127.0.0.1'; 
$db   = 'u573652235_gestor_mas';
$user = 'u573652235_gestor';
$pass = 'Jesus1980eduardo'; // Restaurada contraseña original
$port = 3306;
$charset = 'utf8mb4';

$options = [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES   => false,
    PDO::ATTR_TIMEOUT            => 5,
];

try {
    $pdo = new PDO("mysql:host=$host;dbname=$db;charset=$charset;port=$port", $user, $pass, $options);
} catch (PDOException $e) {
    try {
        $pdo = new PDO("mysql:host=localhost;dbname=$db;charset=$charset", $user, $pass, $options);
    } catch (PDOException $e2) {
        // La API capturará la falta de $pdo
    }
}
?>