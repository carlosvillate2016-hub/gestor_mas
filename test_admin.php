<?php
/**
 * Script de prueba para verificar administradores
 */
require_once 'db_connect.php';

try {
    $stmt = $pdo->prepare("SELECT id, nombre FROM usuarios WHERE rol = 'Administrador' ORDER BY nombre");
    $stmt->execute();
    $admins = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo "Administradores encontrados: " . count($admins) . "\n";
    foreach($admins as $admin) {
        echo $admin['id'] . ': ' . $admin['nombre'] . "\n";
    }
} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
?>