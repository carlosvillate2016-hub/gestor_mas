-- Script para agregar columna usuario_id a tablas existentes
-- Ejecutar en PHPMyAdmin después de crear las tablas

-- Agregar columna usuario_id a tabla agentes si no existe
ALTER TABLE agentes ADD COLUMN IF NOT EXISTS usuario_id INT NULL;
ALTER TABLE agentes ADD CONSTRAINT fk_agentes_usuario_id FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL;

-- Agregar columna usuario_id a tabla transportistas si no existe
ALTER TABLE transportistas ADD COLUMN IF NOT EXISTS usuario_id INT NULL;
ALTER TABLE transportistas ADD CONSTRAINT fk_transportistas_usuario_id FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL;

-- Verificar que las columnas se agregaron
DESCRIBE agentes;
DESCRIBE transportistas;