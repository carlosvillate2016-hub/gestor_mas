<?php
/**
 * db_connect.php - Configuración de Base de Datos Optimizada para Hostinger
 */

$host = 'bisque-anteater-998469.hostingersite.com';
$db   = 'u573652235_gestor_mas';
$user = 'u573652235_gestor';
// Se utiliza la contraseña del archivo de configuración mysql_config.json
$pass = 'Jesus1980eduardo'; 
$port = 3306;
$charset = 'utf8mb4';

$options = [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES   => false,
    PDO::ATTR_TIMEOUT            => 10,
];

try {
    // Intento 1: Conexión local (rápida en Hostinger)
    $dsn = "mysql:host=localhost;dbname=$db;charset=$charset;port=$port";
    $pdo = new PDO($dsn, $user, $pass, $options);
} catch (PDOException $e) {
    try {
        // Intento 2: Conexión vía Host externo
        $dsn = "mysql:host=$host;dbname=$db;charset=$charset;port=$port";
        $pdo = new PDO($dsn, $user, $pass, $options);
    } catch (PDOException $e2) {
        // Guardar error para diagnóstico de la API
        $database_connection_error = $e2->getMessage();
    }
}
?>