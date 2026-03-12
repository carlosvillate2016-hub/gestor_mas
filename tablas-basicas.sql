-- Script SQL simplificado para crear tablas básicas de GESTOR_MAS
-- Ejecutar en PHPMyAdmin

-- Tabla de usuarios (base) - ESTRUCTURA CORREGIDA
CREATE TABLE IF NOT EXISTS usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,           -- usuario_id único del usuario
    admin_id INT NULL,                           -- ID del administrador al que pertenece (NULL para administradores)
    username VARCHAR(255),
    password VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    nombre VARCHAR(255),
    rol VARCHAR(50) DEFAULT 'Vendedor',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (admin_id) REFERENCES usuarios(id) ON DELETE SET NULL
);

-- Tabla de empresa
CREATE TABLE IF NOT EXISTS empresa (
    id INT AUTO_INCREMENT PRIMARY KEY,
    admin_id VARCHAR(255),
    nombre VARCHAR(255),
    direccion TEXT,
    telefono VARCHAR(50),
    localidad VARCHAR(255),
    actividad VARCHAR(255)
);

-- Tabla de configuración
CREATE TABLE IF NOT EXISTS configuracion (
    id INT AUTO_INCREMENT PRIMARY KEY,
    admin_id VARCHAR(255),
    clave VARCHAR(255) NOT NULL,
    valor TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de caja
CREATE TABLE IF NOT EXISTS caja (
    id INT AUTO_INCREMENT PRIMARY KEY,
    admin_id VARCHAR(255),
    fecha DATE,
    tipo VARCHAR(20),
    descripcion TEXT,
    importe DECIMAL(10,2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de agentes (compartida, asignable por usuario_id)
CREATE TABLE IF NOT EXISTS agentes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NULL,
    nombre VARCHAR(255),
    telefono VARCHAR(50),
    email VARCHAR(255),
    notas TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL
);

-- Tabla de transportistas (compartida, asignable por usuario_id)
CREATE TABLE IF NOT EXISTS transportistas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NULL,
    nombre VARCHAR(255),
    telefono VARCHAR(50),
    email VARCHAR(255),
    direccion TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL
);
    id INT AUTO_INCREMENT PRIMARY KEY,
    admin_id VARCHAR(255),
    nombre VARCHAR(255),
    telefono VARCHAR(50),
    email VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS proveedores_n (
    id INT AUTO_INCREMENT PRIMARY KEY,
    admin_id VARCHAR(255),
    nombre VARCHAR(255),
    telefono VARCHAR(50),
    email VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS agentes_n (
    id INT AUTO_INCREMENT PRIMARY KEY,
    admin_id VARCHAR(255),
    nombre VARCHAR(255),
    telefono VARCHAR(50),
    email VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- REMOVIDO: transportistas_n ya no se usa, usar tabla transportistas compartida

CREATE TABLE IF NOT EXISTS pedidos_n (
    id INT AUTO_INCREMENT PRIMARY KEY,
    admin_id VARCHAR(255),
    fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    total DECIMAL(10,2),
    estado VARCHAR(50) DEFAULT 'pendiente',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS presupuesto_n (
    presupuesto_id INT AUTO_INCREMENT PRIMARY KEY,
    admin_id VARCHAR(255),
    fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    total DECIMAL(10,2),
    estado VARCHAR(50) DEFAULT 'borrador',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tablas con sufijos _j
CREATE TABLE IF NOT EXISTS articulo_j (
    id INT AUTO_INCREMENT PRIMARY KEY,
    admin_id VARCHAR(255),
    descripcion VARCHAR(255),
    precio DECIMAL(10,2),
    stock INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS clientes_j (
    id INT AUTO_INCREMENT PRIMARY KEY,
    admin_id VARCHAR(255),
    razon_social VARCHAR(255),
    telefono VARCHAR(50),
    email VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS proveedores_j (
    id INT AUTO_INCREMENT PRIMARY KEY,
    admin_id VARCHAR(255),
    razon_social VARCHAR(255),
    telefono VARCHAR(50),
    email VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);



CREATE TABLE IF NOT EXISTS pedidos_j (
    id INT AUTO_INCREMENT PRIMARY KEY,
    admin_id VARCHAR(255),
    fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    total DECIMAL(10,2),
    estado VARCHAR(50) DEFAULT 'pendiente',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS presupuesto_j (
    presupuesto_id INT AUTO_INCREMENT PRIMARY KEY,
    admin_id VARCHAR(255),
    fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    total DECIMAL(10,2),
    estado VARCHAR(50) DEFAULT 'borrador',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Crear índices para mejorar rendimiento
CREATE INDEX idx_admin_id ON usuarios(admin_id);
CREATE INDEX idx_admin_id ON empresa(admin_id);
CREATE INDEX idx_admin_id ON configuracion(admin_id);
CREATE INDEX idx_admin_id ON caja(admin_id);
CREATE INDEX idx_admin_id ON articulo_n(admin_id);
CREATE INDEX idx_admin_id ON clientes_n(admin_id);
CREATE INDEX idx_admin_id ON proveedores_n(admin_id);
CREATE INDEX idx_admin_id ON pedidos_n(admin_id);
CREATE INDEX idx_admin_id ON presupuesto_n(admin_id);
CREATE INDEX idx_admin_id ON articulo_j(admin_id);
CREATE INDEX idx_admin_id ON clientes_j(admin_id);
CREATE INDEX idx_admin_id ON proveedores_j(admin_id);
CREATE INDEX idx_admin_id ON pedidos_j(admin_id);
CREATE INDEX idx_admin_id ON presupuesto_j(admin_id);

-- Índices para tablas compartidas (agentes y transportistas)
CREATE INDEX idx_usuario_id ON agentes(usuario_id);
CREATE INDEX idx_usuario_id ON transportistas(usuario_id);