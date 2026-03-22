<?php
/**
 * db_connect.php - Configuración de Base de Datos Optimizada para Hostinger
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
    PDO::ATTR_TIMEOUT            => 5, // Timeout corto para evitar colgar el servidor
];

try {
    // Intentamos conectar. En Hostinger 'localhost' es casi siempre la opción correcta para scripts internos.
    $dsn = "mysql:host=localhost;dbname=$db;charset=$charset;port=$port";
    $pdo = new PDO($dsn, $user, $pass, $options);
} catch (PDOException $e) {
    try {
        // Fallback al host remoto si localhost falla
        $dsn = "mysql:host=$host;dbname=$db;charset=$charset;port=$port";
        $pdo = new PDO($dsn, $user, $pass, $options);
    } catch (PDOException $e2) {
        // No imprimimos el error directamente aquí para evitar romper el JSON de la API
        $database_connection_error = $e2->getMessage();
    }
}
?>