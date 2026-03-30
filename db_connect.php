<?php
/**
 * db_connect.php - Conexión directa para Hostinger
 */
$host = 'localhost'; 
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

// No usamos try-catch aquí para que el error suba al script que lo llama
$pdo = new PDO($dsn, $user, $pass, $options);
?>