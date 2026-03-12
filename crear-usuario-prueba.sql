-- Script para crear usuario de prueba en GESTOR_MAS
-- Ejecutar en PHPMyAdmin o MySQL Workbench

-- Usuario administrador de prueba
INSERT INTO usuarios (admin_id, username, password, email, nombre, rol) VALUES
('1', 'admin@test.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin@test.com', 'Administrador', 'Administrador')
ON DUPLICATE KEY UPDATE
username = VALUES(username),
password = VALUES(password),
email = VALUES(email),
nombre = VALUES(nombre),
rol = VALUES(rol);

-- Usuario vendedor de prueba
INSERT INTO usuarios (admin_id, username, password, email, nombre, rol) VALUES
('c2e0ab9bcd978e1560f67ec35772851dd880', 'vendedor@test.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'vendedor@test.com', 'Vendedor Demo', 'Vendedor')
ON DUPLICATE KEY UPDATE
username = VALUES(username),
password = VALUES(password),
email = VALUES(email),
nombre = VALUES(nombre),
rol = VALUES(rol);

-- Verificar usuarios creados
SELECT admin_id, email, nombre, rol FROM usuarios WHERE email IN ('admin@test.com', 'vendedor@test.com');