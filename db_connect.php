<?php
/**
 * db_connect.php - Optimizado para Hostinger
 */
$host = '127.0.0.1'; // IP local para mayor velocidad en Hostinger
$db   = 'u573652235_gestor_mas';
$user = 'u573652235_gestor';
$pass = 'W:Fr5B|7y7i'; 
$port = 3306;
$charset = 'utf8mb4';

$options = [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES   => false,
    PDO::ATTR_TIMEOUT            => 3, // Timeout corto para detectar fallas rápido
];

try {
    $pdo = new PDO("mysql:host=$host;dbname=$db;charset=$charset;port=$port", $user, $pass, $options);
} catch (PDOException $e) {
    try {
        // Segundo intento usando 'localhost' (algunos servidores lo prefieren)
        $pdo = new PDO("mysql:host=localhost;dbname=$db;charset=$charset", $user, $pass, $options);
    } catch (PDOException $e2) {
        // Si falla, no imprimimos nada para no romper el JSON, la API capturará la falta de $pdo
    }
}
?>