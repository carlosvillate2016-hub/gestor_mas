-- Script para configurar el código de habilitación de administrador
-- Ejecutar en PHPMyAdmin o MySQL Workbench

-- Insertar o actualizar el código de habilitación para administradores
INSERT INTO configuracion (admin_id, clave, valor) VALUES
('1', 'habilitar_usuario', 'ADMIN_CODE_123')
ON DUPLICATE KEY UPDATE
valor = VALUES(valor);

-- Verificar la configuración
SELECT clave, valor FROM configuracion WHERE clave = 'habilitar_usuario';