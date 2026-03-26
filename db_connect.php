<?php
/**
 * db_connect.php - Configuración de Base de Datos Optimizada para Hostinger
 */

// Usamos 127.0.0.1 para forzar TCP y evitar problemas de sockets o resolución de nombres externos
$host = '127.0.0.1';
$db   = 'u573652235_gestor_mas';
$user = 'u573652235_gestor';
// Se utiliza la contraseña correcta definida en la configuración del servidor
$pass = 'Jesus1980eduardo'; 
$port = 3306;
$charset = 'utf8mb4';

$options = [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES   => false,
    PDO::ATTR_TIMEOUT            => 5, // Reducimos el timeout para que el error se detecte rápido
];

try {
    $dsn = "mysql:host=$host;dbname=$db;charset=$charset;port=$port";
    $pdo = new PDO($dsn, $user, $pass, $options);
} catch (PDOException $e) {
    // Si falla 127.0.0.1, intentamos con localhost
    try {
        $dsn = "mysql:host=localhost;dbname=$db;charset=$charset;port=$port";
        $pdo = new PDO($dsn, $user, $pass, $options);
    } catch (PDOException $e2) {
        $database_connection_error = $e2->getMessage();
    }
}
?>