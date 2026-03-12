
import React, { useState } from 'react';
import { Wrench, Copy, CheckCircle2, AlertTriangle, RefreshCw, Trash2, Database, Info } from 'lucide-react';

const SqlMaintenanceView: React.FC = () => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const scripts = [
    {
      id: 'fix-1048',
      title: 'SOLUCIÓN DEFINITIVA ERROR 1048',
      description: 'Borra físicamente la columna cliente_id que bloquea los guardados en el servidor.',
      warning: 'ESTE ES EL SCRIPT QUE DEBES EJECUTAR PARA REPARAR EL ERROR DE LA IMAGEN.',
      sql: `-- ELIMINACIÓN FORZADA DE COLUMNA CONFLICTIVA
-- Ejecutar uno por uno o todo junto en la pestaña SQL de phpMyAdmin

ALTER TABLE pedidos_j DROP COLUMN IF EXISTS cliente_id;
ALTER TABLE pedidos_n DROP COLUMN IF EXISTS cliente_id;

-- RE-ASEGURAR QUE EXISTAN LOS CAMPOS CORRECTOS
ALTER TABLE pedidos_j ADD COLUMN IF NOT EXISTS presupuesto_id BIGINT NULL AFTER admin_id;
ALTER TABLE pedidos_n ADD COLUMN IF NOT EXISTS presupuesto_id BIGINT NULL AFTER admin_id;`,
      icon: Database,
      color: 'blue'
    },
    {
      id: 'clean-data',
      title: 'Limpieza Total (Truncate)',
      description: 'Borra todos los registros de pedidos y presupuestos y reinicia los contadores a 1.',
      warning: '¡ACCIÓN IRREVERSIBLE! Borrará todos los datos de ventas y compras actuales.',
      sql: `-- RESET TOTAL DE VENTAS Y COMPRAS
SET FOREIGN_KEY_CHECKS = 0;

TRUNCATE TABLE pedidos_j;
ALTER TABLE pedidos_j AUTO_INCREMENT = 1;

TRUNCATE TABLE presupuesto_j;
ALTER TABLE presupuesto_j AUTO_INCREMENT = 1;

TRUNCATE TABLE pedidos_n;
ALTER TABLE pedidos_n AUTO_INCREMENT = 1;

TRUNCATE TABLE presupuesto_n;
ALTER TABLE presupuesto_n AUTO_INCREMENT = 1;

SET FOREIGN_KEY_CHECKS = 1;`,
      icon: Trash2,
      color: 'rose'
    },
    {
      id: 'sync-corrupt',
      title: 'Reparar Datos Corruptos',
      description: 'Actualiza pedidos_j con proveedor, fecha y total desde su presupuesto_j vinculado.',
      warning: 'Repara registros donde el presupuesto fue modificado o guardado parcialmente.',
      sql: `-- REPARACIÓN DE DATOS PEDIDOS_J USANDO JOIN
UPDATE pedidos_j p
JOIN presupuesto_j pr ON p.presupuesto_id = pr.presupuesto_id
SET p.proveedor = pr.cliente, 
    p.fecha = pr.fecha,
    p.total = pr.total;`,
      icon: RefreshCw,
      color: 'emerald'
    }
  ];

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 3000);
  };

  return (
    <div className="space-y-8 animate-m3-sheet pb-32 max-w-7xl mx-auto px-2 lg:px-4">
      <header className="bg-slate-900 p-8 rounded-[2.5rem] lg:rounded-[3.5rem] text-white shadow-2xl flex flex-col md:flex-row justify-between items-center gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 rotate-12 pointer-events-none">
            <Wrench size={180} />
        </div>
        <div className="flex items-center gap-6 relative z-10 w-full md:w-auto">
          <div className="p-4 bg-emerald-600 rounded-3xl shadow-2xl shrink-0">
            <Wrench size={32}/>
          </div>
          <div>
            <h2 className="text-2xl lg:text-3xl font-black tracking-tighter uppercase leading-tight italic">Panel de Mantenimiento</h2>
            <p className="text-[9px] font-bold opacity-60 uppercase tracking-widest text-emerald-400 mt-1">Scripts de Corrección v42</p>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {scripts.map((script) => (
          <div key={script.id} className="bg-white rounded-[2.5rem] shadow-xl border border-black/5 flex flex-col overflow-hidden group hover:border-emerald-500/20 transition-all">
             <div className="p-6 lg:p-8 space-y-4 flex-1">
                <div className="flex items-center gap-4">
                   <div className={`p-4 rounded-2xl bg-slate-50 text-slate-600`}>
                      <script.icon size={24} />
                   </div>
                   <h3 className="font-black text-slate-800 text-sm lg:text-base uppercase tracking-tight leading-tight">{script.title}</h3>
                </div>
                
                <p className="text-[10px] font-bold text-slate-400 leading-relaxed uppercase">{script.description}</p>
                
                <div className={`p-4 rounded-2xl border-2 border-dashed ${script.id === 'fix-1048' ? 'border-blue-200 bg-blue-50 text-blue-700' : script.id === 'clean-data' ? 'border-rose-100 bg-rose-50 text-rose-700' : 'border-slate-100 bg-slate-50 text-slate-600'} flex items-start gap-3`}>
                   <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                   <p className="text-[9px] font-black uppercase tracking-tight leading-tight">{script.warning}</p>
                </div>
             </div>

             <div className="p-6 bg-slate-50 border-t border-black/5">
                <button 
                  onClick={() => handleCopy(script.sql, script.id)}
                  className={`w-full py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-3 transition-all active:scale-95 shadow-lg ${copiedId === script.id ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-white hover:bg-slate-800'}`}
                >
                  {copiedId === script.id ? <CheckCircle2 size={18} /> : <Copy size={18} />}
                  <span>{copiedId === script.id ? 'Copiado al Portapapeles' : 'Copiar Script SQL'}</span>
                </button>
             </div>
          </div>
        ))}
      </div>

      <div className="bg-blue-50 border-2 border-blue-100 p-8 rounded-[3rem] flex flex-col md:flex-row items-center gap-6 shadow-sm">
         <div className="p-5 bg-blue-500 text-white rounded-3xl shadow-xl shrink-0"><Info size={32} /></div>
         <div className="space-y-2">
            <h4 className="text-base font-black text-blue-900 uppercase tracking-tighter">¿Cómo eliminar este error?</h4>
            <p className="text-[11px] font-bold text-blue-800 leading-relaxed uppercase">
              1. Copia el primer script (SOLUCIÓN DEFINITIVA ERROR 1048). <br/>
              2. Ve a phpMyAdmin en Hostinger. <br/>
              3. Pega y ejecuta el código en la pestaña SQL. <br/>
              4. Refresca la aplicación Gestor_Mas y vuelve a intentar el guardado.
            </p>
         </div>
      </div>
    </div>
  );
};

export default SqlMaintenanceView;
