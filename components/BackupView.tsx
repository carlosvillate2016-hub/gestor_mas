
import React, { useState } from 'react';
import { DownloadCloud, FileJson, ShieldCheck, Database, Info, FileCode, CheckCircle2, Loader2 } from 'lucide-react';

interface BackupViewProps {
  data: any;
}

const BackupView: React.FC<BackupViewProps> = ({ data }) => {
  const [isExportingSQL, setIsExportingSQL] = useState(false);

  const handleExportJSON = () => {
    const backupData = {
      version: '1.0',
      timestamp: new Date().toISOString(),
      content: data
    };
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `GESTOR_MAS_BACKUP_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const escapeSQL = (val: any) => {
    if (val === null || val === undefined) return 'NULL';
    if (typeof val === 'number') return val;
    if (typeof val === 'boolean') return val ? '1' : '0';
    if (typeof val === 'object') return `'${JSON.stringify(val).replace(/'/g, "''")}'`;
    return `'${String(val).replace(/'/g, "''")}'`;
  };

  const handleExportMySQL = () => {
    setIsExportingSQL(true);
    
    setTimeout(() => {
      let sql = `-- ======================================================\n`;
      sql += `-- GESTOR-MAS: DATA EXPORT FOR MYSQL\n`;
      sql += `-- GENERATED: ${new Date().toLocaleString()}\n`;
      sql += `-- ======================================================\n\n`;
      sql += `SET NAMES utf8mb4;\nSET FOREIGN_KEY_CHECKS = 0;\n\n`;

      const tableMapping: Record<string, { table: string, dataKey: string }> = {
        'agentes': { table: 'agentes', dataKey: 'agents' },
        'clientes': { table: 'clientes', dataKey: 'clients' },
        'proveedores': { table: 'proveedores', dataKey: 'providers' },
        'articulos': { table: 'articulos', dataKey: 'articles' },
        'presupuestos': { table: 'presupuestos', dataKey: 'budgets' },
        'pedidos': { table: 'pedidos', dataKey: 'orders' },
        'usuarios': { table: 'usuarios', dataKey: 'users' }
      };

      Object.entries(tableMapping).forEach(([key, info]) => {
        const items = data[info.dataKey] || [];
        if (items.length > 0) {
          sql += `-- DATA FOR TABLE: ${info.table}\n`;
          items.forEach((item: any) => {
            const columns = Object.keys(item).filter(k => k !== 'created_at' && k !== 'updated_at');
            const values = columns.map(col => escapeSQL(item[col]));
            sql += `INSERT INTO ${info.table} (${columns.join(', ')}) VALUES (${values.join(', ')});\n`;
          });
          sql += `\n`;
        }
      });

      sql += `SET FOREIGN_KEY_CHECKS = 1;\n`;

      const blob = new Blob([sql], { type: 'text/sql' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `GESTOR_MAS_DATOS_MYSQL_${new Date().toISOString().split('T')[0]}.sql`;
      link.click();
      URL.revokeObjectURL(url);
      setIsExportingSQL(false);
    }, 1000);
  };

  return (
    <div className="space-y-6 animate-m3-sheet pb-32">
      <header className="bg-emerald-600 p-8 rounded-[3rem] text-white shadow-xl flex flex-col md:flex-row justify-between items-center gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 rotate-12">
            <Database size={120} />
        </div>
        <div className="flex items-center gap-4 relative z-10">
          <div className="p-4 bg-white/20 rounded-3xl backdrop-blur-md"><DownloadCloud size={32}/></div>
          <div>
            <h2 className="text-2xl font-black tracking-tighter uppercase leading-tight">Copia de Seguridad</h2>
            <p className="text-[10px] font-bold opacity-80 uppercase tracking-widest">Resguardo y Migración de Datos</p>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* EXPORTACIÓN JSON */}
        <div className="bg-white p-8 rounded-[3rem] shadow-xl border border-black/5 flex flex-col items-center text-center space-y-6 group hover:border-emerald-200 transition-all">
           <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-[2rem] flex items-center justify-center group-hover:scale-110 transition-transform">
              <FileJson size={40} />
           </div>
           <div>
              <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight">Copia Local (JSON)</h3>
              <p className="text-[11px] font-medium text-slate-400 mt-2">Ideal para restaurar datos dentro de esta misma aplicación.</p>
           </div>
           <button 
             onClick={handleExportJSON}
             className="w-full py-4 bg-slate-100 text-slate-600 rounded-2xl font-black text-xs uppercase tracking-widest active:scale-95 transition-all flex items-center justify-center gap-3"
           >
             <DownloadCloud size={18} />
             Descargar JSON
           </button>
        </div>

        {/* EXPORTACIÓN SQL PARA MYSQL */}
        <div className="bg-white p-8 rounded-[3rem] shadow-xl border border-black/5 flex flex-col items-center text-center space-y-6 group hover:border-blue-200 transition-all">
           <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-[2rem] flex items-center justify-center group-hover:scale-110 transition-transform">
              <FileCode size={40} />
           </div>
           <div>
              <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight">Exportar para MySQL</h3>
              <p className="text-[11px] font-medium text-slate-400 mt-2">Genera un script .sql con todos tus datos actuales para tu servidor propio.</p>
           </div>
           <button 
             onClick={handleExportMySQL}
             disabled={isExportingSQL}
             className="w-full py-4 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
           >
             {isExportingSQL ? <Loader2 size={18} className="animate-spin" /> : <Database size={18} />}
             {isExportingSQL ? 'Generando Script...' : 'Descargar Script SQL'}
           </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-blue-50 border-2 border-blue-100 p-6 rounded-[2.5rem] flex items-start gap-4">
          <Info size={24} className="text-blue-600 shrink-0 mt-1" />
          <div>
            <h4 className="text-xs font-black text-blue-900 uppercase tracking-widest mb-1">Migración Externa</h4>
            <p className="text-[11px] font-medium text-blue-800 leading-relaxed">
              El archivo SQL contiene sentencias <code>INSERT</code> compatibles con MySQL 5.7 o superior. Asegúrese de haber creado primero las tablas con el esquema proporcionado en la sección de SISTEMA SQL.
            </p>
          </div>
        </div>

        <div className="bg-slate-900 p-8 rounded-[3rem] text-white shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10"><ShieldCheck size={80}/></div>
          <h4 className="text-[10px] font-black uppercase text-emerald-400 mb-4 tracking-widest flex items-center gap-2">
            <CheckCircle2 size={14} /> Integridad de Datos
          </h4>
          <p className="text-[11px] font-medium leading-relaxed opacity-80">
            Esta herramienta exporta los datos que tienes sincronizados actualmente en tu dispositivo. Se recomienda realizar una sincronización completa antes de exportar.
          </p>
        </div>
      </div>
    </div>
  );
};

export default BackupView;