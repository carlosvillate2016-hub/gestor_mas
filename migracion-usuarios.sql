-- Script de migración para el nuevo sistema de usuarios
-- Ejecutar en PHPMyAdmin después de actualizar la estructura

-- PASO 1: Backup de datos actuales
CREATE TABLE IF NOT EXISTS usuarios_backup AS SELECT * FROM usuarios;

-- PASO 2: Limpiar tabla usuarios para nueva estructura
-- (Ejecutar manualmente si es necesario)

-- PASO 3: Crear administradores (ejemplo)
-- INSERT INTO usuarios (admin_id, username, password, email, nombre, rol) VALUES
-- (NULL, 'admin1@example.com', '$2y$10$hash', 'admin1@example.com', 'Administrador 1', 'Administrador'),
-- (NULL, 'admin2@example.com', '$2y$10$hash', 'admin2@example.com', 'Administrador 2', 'Administrador');

-- PASO 4: Migrar vendedores existentes asignándolos a administradores
-- (Esto debe hacerse manualmente según corresponda)

-- PASO 5: Actualizar admin_id en otras tablas
-- UPDATE articulo_n SET admin_id = (SELECT id FROM usuarios WHERE admin_id = articulo_n.admin_id);
-- UPDATE clientes_n SET admin_id = (SELECT id FROM usuarios WHERE admin_id = clientes_n.admin_id);
-- (Repetir para todas las tablas)

-- Verificar estructura después de migración
DESCRIBE usuarios;
SELECT id, admin_id, email, nombre, rol FROM usuarios;