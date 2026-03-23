<?php
/**
 * db_connect.php - Configuración de Base de Datos Optimizada
 */

$host = 'bisque-anteater-998469.hostingersite.com';
$db   = 'u573652235_gestor_mas';
$user = 'u573652235_gestor';
$pass = 'Eduardo1980gestor';
$port = 3306;
$charset = 'utf8mb4';

$options = [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES   => false,
    PDO::ATTR_TIMEOUT            => 5,
];

try {
    $dsn = "mysql:host=localhost;dbname=$db;charset=$charset;port=$port";
    $pdo = new PDO($dsn, $user, $pass, $options);
    // Aseguramos el modo de excepción explícitamente
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch (PDOException $e) {
    try {
        $dsn = "mysql:host=$host;dbname=$db;charset=$charset;port=$port";
        $pdo = new PDO($dsn, $user, $pass, $options);
        $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    } catch (PDOException $e2) {
        $database_connection_error = $e2->getMessage();
    }
}
?>