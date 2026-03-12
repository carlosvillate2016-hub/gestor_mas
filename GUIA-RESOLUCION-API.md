# GESTOR_MAS - Guía de Resolución de Problemas API

## Problema Actual
La API está devolviendo respuestas HTML de errores PHP en lugar de JSON válido, causando "Unexpected token '<', "<br /><b>"... is not valid JSON".

## ✅ Soluciones Implementadas

### 1. Limpieza de db_connect.php
- Eliminado SQL mezclado en el archivo de conexión
- Archivo ahora contiene solo la configuración PDO limpia
- Agregada verificación de disponibilidad de $pdo

### 2. Mejorado Manejo de Errores en API
- Verificación de existencia de $pdo antes de usar
- Manejo más robusto de errores en obtención de rol de usuario
- Simplificada lógica de inserción en tabla empresa

### 3. Archivos de Diagnóstico Creados
- **`diagnostico-rapido.html`** - Interfaz web para pruebas paso a paso
- **`tablas-basicas.sql`** - Script SQL simplificado para crear tablas
- **`crear-usuario-prueba.sql`** - Script para usuarios de prueba

## 🚀 Pasos para Resolver (Actualizado)

### Paso 1: Subir Archivos Modificados
```bash
# Subir al servidor Hostinger:
- api.php (modificado)
- db_connect.php (limpio)
- diagnostico-rapido.html
- tablas-basicas.sql
- crear-usuario-prueba.sql
```

### Paso 2: Ejecutar Diagnóstico Rápido
1. Abrir `diagnostico-rapido.html` en el navegador
2. Ejecutar pruebas en orden:
   - **Test Endpoint** → Verifica que PHP funciona
   - **Conexión DB** → Verifica db_connect.php
   - **Tablas** → Lista tablas existentes
   - **Login** → Prueba autenticación
   - **Fetch** → Prueba operaciones de datos

### Paso 3: Crear Tablas si Faltan
Si "Listar Tablas" muestra errores:
1. Ir a PHPMyAdmin
2. Ejecutar contenido de `tablas-basicas.sql`

### Paso 4: Crear Usuarios de Prueba
Si "Login" falla:
1. En PHPMyAdmin ejecutar `crear-usuario-prueba.sql`

### Paso 5: Verificar Funcionamiento
1. Recargar `diagnostico-rapido.html`
2. Todas las pruebas deberían pasar en verde
3. La aplicación frontend debería funcionar

## 🔧 Archivos Modificados
- `api.php`: Verificación de $pdo, manejo robusto de errores
- `db_connect.php`: Limpieza completa, solo conexión PDO
- `diagnostico-rapido.html`: Nuevo archivo de diagnóstico
- `tablas-basicas.sql`: Nuevo script SQL simplificado
- `crear-usuario-prueba.sql`: Script de usuarios de prueba

## 📊 Resultados Esperados
Después de seguir estos pasos:
- ✅ Test Endpoint: Respuesta JSON válida
- ✅ Conexión DB: Conexión exitosa
- ✅ Tablas: Lista de tablas existente
- ✅ Login: Token de autenticación
- ✅ Fetch: Datos de tablas

## 🚨 Si Persisten Problemas

### Error: "Archivo db_connect.php no encontrado"
- Verificar que el archivo está en el mismo directorio que api.php

### Error: "Conexión a base de datos no disponible"
- Verificar credenciales en db_connect.php
- Verificar que la base de datos existe en Hostinger

### Error: "Tabla X no existe"
- Ejecutar tablas-basicas.sql en PHPMyAdmin

### Error: HTML en lugar de JSON
- Indica error PHP fatal, verificar logs del servidor
- Los cambios implementados deberían resolver esto

## 🔑 Credenciales de Prueba
- **Admin**: `admin@test.com` / `admin123`
- **Vendedor**: `vendedor@test.com` / `admin123`

## 📞 Soporte
Si después de seguir esta guía persisten los problemas:
1. Compartir resultados del diagnóstico rápido
2. Incluir mensajes de error específicos
3. Verificar logs de error de Hostinger