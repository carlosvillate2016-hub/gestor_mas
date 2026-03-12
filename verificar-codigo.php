<?php
/**
 * Verificación de versión del código API
 */

echo "<h1>Verificación de Código API</h1>";

// Verificar si agentes y transportistas están en tablas globales
$globalTables = ['usuarios', 'configuracion', 'caja', 'empresa', 'agentes', 'transportistas'];
$testTable = 'agentes';

echo "<p>Tablas globales definidas: " . implode(', ', $globalTables) . "</p>";
echo "<p>¿'$testTable' es global? " . (in_array($testTable, $globalTables) ? 'SÍ' : 'NO') . "</p>";

// Simular lógica de mapeo
$adminId = '573652235';
$userRol = 'Vendedor'; // Simular rol

if ($userRol === 'Administrador') {
    $suffix = ($adminId === 'c2e0ab9bcd978e1560f67ec35772851dd880') ? '_j' : '_n';
} else {
    $suffix = ($adminId === 'c2e0ab9bcd978e1560f67ec35772851dd880') ? '_j' : '_n';
}

$nameMap = [
    'articulos'=>'articulo', 'presupuestos'=>'presupuesto',
    'pedidos'=>'pedidos', 'clientes'=>'clientes',
    'proveedores'=>'proveedores', 'caja'=>'caja', 'configuracion'=>'configuracion',
    'usuarios'=>'usuarios', 'agentes'=>'agentes', 'transportistas'=>'transportistas',
    'empresa' => 'empresa'
];

$isGlobal = in_array($testTable, ['usuarios', 'configuracion', 'caja', 'empresa', 'agentes', 'transportistas']);
$tableName = $isGlobal ? ($nameMap[$testTable] ?? $testTable) : (($nameMap[$testTable] ?? $testTable) . $suffix);

echo "<p>Para tabla '$testTable':</p>";
echo "<ul>";
echo "<li>isGlobal: " . ($isGlobal ? 'true' : 'false') . "</li>";
echo "<li>suffix: '$suffix'</li>";
echo "<li>tableName: '$tableName'</li>";
echo "</ul>";

// Verificar archivo actual
echo "<h2>Contenido actual del archivo api.php (líneas relevantes):</h2>";
$lines = file('api.php');
$relevantLines = [];

foreach ($lines as $lineNum => $line) {
    if (strpos($line, 'agentes') !== false || strpos($line, 'transportistas') !== false || strpos($line, '$isGlobal') !== false) {
        $relevantLines[] = ($lineNum + 1) . ": " . htmlspecialchars(trim($line));
    }
}

echo "<pre>";
foreach ($relevantLines as $line) {
    echo $line . "\n";
}
echo "</pre>";
?>