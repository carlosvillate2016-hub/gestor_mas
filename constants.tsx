export const SQL_SCHEMA = `-- ======================================================
-- GESTOR_MAS - SCRIPT DE REPARACIÓN TOTAL (HOSTINGER)
-- Asegura que todas las tablas tengan admin_id y columnas correctas
-- ======================================================

SET FOREIGN_KEY_CHECKS = 0;

-- 1. TABLAS GLOBALES
CREATE TABLE IF NOT EXISTS usuarios (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    admin_id VARCHAR(64) NOT NULL,
    username VARCHAR(255) NOT NULL,
    password VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    nombre VARCHAR(255),
    rol VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX (admin_id)
);

CREATE TABLE IF NOT EXISTS agentes (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    admin_id VARCHAR(64) NOT NULL,
    nombre VARCHAR(255),
    zona VARCHAR(100),
    comision DECIMAL(10,2),
    telefono VARCHAR(50),
    localidad VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX (admin_id)
);

CREATE TABLE IF NOT EXISTS transportistas (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    admin_id VARCHAR(64) NOT NULL,
    empresa VARCHAR(255),
    telefono VARCHAR(50),
    patente VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX (admin_id)
);

CREATE TABLE IF NOT EXISTS empresa (
    admin_id VARCHAR(64) PRIMARY KEY,
    nombre VARCHAR(255),
    direccion TEXT,
    telefono VARCHAR(50),
    localidad VARCHAR(255),
    actividad VARCHAR(255),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS configuracion (
    admin_id VARCHAR(64) NOT NULL,
    clave VARCHAR(100) NOT NULL,
    valor JSON NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (admin_id, clave)
);

CREATE TABLE IF NOT EXISTS caja (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    admin_id VARCHAR(64) NOT NULL,
    fecha DATE,
    tipo VARCHAR(50),
    categoria VARCHAR(100),
    descripcion TEXT,
    monto DECIMAL(15,2) DEFAULT 0.00,
    metodo_pago VARCHAR(50) DEFAULT 'Efectivo',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX (admin_id)
);

-- 2. TABLAS DINÁMICAS (VERSION _N)
CREATE TABLE IF NOT EXISTS articulo_n (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    admin_id VARCHAR(64) NOT NULL,
    codigo_barras VARCHAR(100),
    descripcion VARCHAR(255) NOT NULL,
    categoria VARCHAR(100),
    proveedor VARCHAR(255),
    costo DECIMAL(15,2) DEFAULT 0.00,
    porcentaje DECIMAL(10,2) DEFAULT 0.00,
    precio_venta DECIMAL(15,2) DEFAULT 0.00,
    unidades INT DEFAULT 0,
    unidad_bulto INT DEFAULT 1,
    cantidad_minima INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_modificacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX (admin_id)
);

CREATE TABLE IF NOT EXISTS clientes_n (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    admin_id VARCHAR(64) NOT NULL,
    cuit VARCHAR(20),
    razon_social VARCHAR(255) NOT NULL,
    nombre_comercial VARCHAR(255),
    direccion TEXT,
    telefono VARCHAR(50),
    localidad VARCHAR(255),
    horario VARCHAR(255),
    agente VARCHAR(255),
    transportista VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX (admin_id)
);

CREATE TABLE IF NOT EXISTS presupuesto_n (
    presupuesto_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    admin_id VARCHAR(64) NOT NULL,
    fecha DATE,
    cliente VARCHAR(255),
    nombre_comercial VARCHAR(255),
    direccion TEXT,
    cuit VARCHAR(20),
    tipo VARCHAR(50) DEFAULT 'Presupuesto',
    numero VARCHAR(20),
    condicion VARCHAR(50),
    estado VARCHAR(50) DEFAULT 'Pendiente',
    descuento_global DECIMAL(10,2) DEFAULT 0.00,
    total DECIMAL(15,2) DEFAULT 0.00,
    items JSON,
    agente_nombre VARCHAR(255),
    agente_tel VARCHAR(50),
    transportista_nombre VARCHAR(255),
    cliente_tel VARCHAR(50),
    cliente_localidad VARCHAR(255),
    cliente_horario VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX (admin_id)
);

CREATE TABLE IF NOT EXISTS proveedores_n (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    admin_id VARCHAR(64) NOT NULL,
    cuit VARCHAR(20),
    razon_social VARCHAR(255) NOT NULL,
    condicion_pago VARCHAR(100),
    telefono VARCHAR(50),
    direccion TEXT,
    localidad VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX (admin_id)
);

CREATE TABLE IF NOT EXISTS pedidos_n (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    admin_id VARCHAR(64) NOT NULL,
    proveedor VARCHAR(255),
    proveedor_id BIGINT,
    proveedor_telefono VARCHAR(50),
    proveedor_localidad VARCHAR(255),
    proveedor_direccion TEXT,
    fecha DATE,
    total DECIMAL(15,2) DEFAULT 0.00,
    estado VARCHAR(50) DEFAULT 'A Pagar',
    items JSON,
    presupuesto_id BIGINT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX (admin_id)
);

-- 3. TABLAS DINÁMICAS (VERSION _J)
CREATE TABLE IF NOT EXISTS articulo_j (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    admin_id VARCHAR(64) NOT NULL,
    codigo_barras VARCHAR(100),
    descripcion VARCHAR(255) NOT NULL,
    categoria VARCHAR(100),
    proveedor VARCHAR(255),
    costo DECIMAL(15,2) DEFAULT 0.00,
    porcentaje DECIMAL(10,2) DEFAULT 0.00,
    precio_venta DECIMAL(15,2) DEFAULT 0.00,
    unidades INT DEFAULT 0,
    unidad_bulto INT DEFAULT 1,
    cantidad_minima INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_modificacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX (admin_id)
);

CREATE TABLE IF NOT EXISTS clientes_j (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    admin_id VARCHAR(64) NOT NULL,
    cuit VARCHAR(20),
    razon_social VARCHAR(255) NOT NULL,
    nombre_comercial VARCHAR(255),
    direccion TEXT,
    telefono VARCHAR(50),
    localidad VARCHAR(255),
    horario VARCHAR(255),
    agente VARCHAR(255),
    transportista VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX (admin_id)
);

CREATE TABLE IF NOT EXISTS presupuesto_j (
    presupuesto_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    admin_id VARCHAR(64) NOT NULL,
    fecha DATE,
    cliente VARCHAR(255),
    nombre_comercial VARCHAR(255),
    direccion TEXT,
    cuit VARCHAR(20),
    tipo VARCHAR(50) DEFAULT 'Presupuesto',
    numero VARCHAR(20),
    condicion VARCHAR(50),
    estado VARCHAR(50) DEFAULT 'Pendiente',
    descuento_global DECIMAL(10,2) DEFAULT 0.00,
    total DECIMAL(15,2) DEFAULT 0.00,
    items JSON,
    agente_nombre VARCHAR(255),
    agente_tel VARCHAR(50),
    transportista_nombre VARCHAR(255),
    cliente_tel VARCHAR(50),
    cliente_localidad VARCHAR(255),
    cliente_horario VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX (admin_id)
);

CREATE TABLE IF NOT EXISTS proveedores_j (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    admin_id VARCHAR(64) NOT NULL,
    cuit VARCHAR(20),
    razon_social VARCHAR(255) NOT NULL,
    condicion_pago VARCHAR(100),
    telefono VARCHAR(50),
    direccion TEXT,
    localidad VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX (admin_id)
);

CREATE TABLE IF NOT EXISTS pedidos_j (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    admin_id VARCHAR(64) NOT NULL,
    proveedor VARCHAR(255),
    proveedor_id BIGINT,
    proveedor_telefono VARCHAR(50),
    proveedor_localidad VARCHAR(255),
    proveedor_direccion TEXT,
    fecha DATE,
    total DECIMAL(15,2) DEFAULT 0.00,
    estado VARCHAR(50) DEFAULT 'A Pagar',
    items JSON,
    presupuesto_id BIGINT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX (admin_id)
);

SET FOREIGN_KEY_CHECKS = 1;
`;
