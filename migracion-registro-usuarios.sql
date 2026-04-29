-- ======================================================
-- GESTOR_MAS - Migración: Registro de Usuarios con Rol y Admin
-- Ejecutar en PHPMyAdmin para habilitar el nuevo sistema de registro
-- ======================================================

-- Asegurar que la tabla usuarios tenga la estructura correcta
-- La columna 'rol' ya existe, solo validamos que acepte los valores correctos
-- Roles válidos: 'Administrador', 'Vendedor', 'Logística'

-- Verificar estructura actual
DESCRIBE usuarios;

-- Ejemplo: Crear un administrador base (modificar datos según necesidad)
-- INSERT INTO usuarios (admin_id, username, password, email, nombre, rol)
-- VALUES (MD5(CONCAT('admin@tuempresa.com', NOW())), 'admin@tuempresa.com', 
--         '$2y$10$...hash...', 'admin@tuempresa.com', 'Administrador Principal', 'Administrador');

-- Los usuarios Vendedor y Logística se registran desde el formulario
-- y heredan el admin_id del administrador seleccionado.
-- Esto les permite operar sobre las mismas tablas que su administrador.

-- Verificar usuarios registrados
SELECT id, admin_id, email, nombre, rol, created_at FROM usuarios ORDER BY created_at DESC;
