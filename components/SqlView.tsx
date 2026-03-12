
import React, { useState } from 'react';
import { Database, Copy, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { SQL_SCHEMA } from '../constants';

const SqlView: React.FC = () => {
  const [copied, setCopied] = useState<string | null>(null);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text.trim());
    setCopied(id);
    setTimeout(() => setCopied(null), 3000);
  };

  const REPAIR_SEQUENCES_SQL = `-- SCRIPT DE REPARACIÓN DE SECUENCIAS (CONTADORES ID)
-- Ejecuta este script si recibes errores de "duplicate key" o "id ya existe".

DO $$ 
DECLARE
    table_rec RECORD;
    target_table TEXT;
    pk_column TEXT;
    seq_name TEXT;
BEGIN
    -- Iteramos sobre las tablas principales del sistema
    FOR target_table, pk_column IN 
        VALUES 
        ('agentes', 'id'),
        ('clientes', 'id'),
        ('proveedores', 'id'),
        ('articulos', 'id'),
        ('presupuestos', 'presupuesto_id'),
        ('pedidos', 'id'),
        ('caja', 'id'),
        ('clientes_j', 'id'),
        ('articulo_j', 'id'),
        ('presupuesto_j', 'presupuesto_id'),
        ('pedidos_j', 'id'),
        ('proveedores_j', 'id'),
        ('clientes_n', 'id'),
        ('articulo_n', 'id'),
        ('presupuesto_n', 'presupuesto_id'),
        ('pedidos_n', 'id'),
        ('proveedores_n', 'id')
    LOOP
        -- Detectar el nombre de la secuencia asociada a la columna PK
        SELECT pg_get_serial_sequence(target_table, pk_column) INTO seq_name;

        IF seq_name IS NOT NULL THEN
            -- Resetea la secuencia al valor máximo actual + 1
            EXECUTE format('SELECT setval(%L, COALESCE((SELECT MAX(%I) FROM %I), 0) + 1, false)', seq_name, pk_column, target_table);
        END IF;
    END LOOP;
END $$;`;

  return (
    <div className="space-y-6 animate-m3-sheet pb-20">
      <div className="bg-emerald-600 p-8 rounded-[3rem] text-white shadow-xl flex flex-col md:flex-row justify-between items-center gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 rotate-12">
            <Database size={120} />
        </div>
        <div className="flex items-center gap-4 relative z-10">
          <div className="p-4 bg-white/20 rounded-3xl backdrop-blur-md"><Database size={32}/></div>
          <div>
            <h2 className="text-2xl font-black tracking-tighter uppercase leading-tight">Consola gestor_mas</h2>
            <p className="text-[10px] font-bold opacity-80 uppercase tracking-widest">Herramientas de Base de Datos</p>
          </div>
        </div>
        <div className="flex gap-2 w-full md:w-auto relative z-10">
          <button 
            onClick={() => handleCopy(SQL_SCHEMA, 'all')}
            className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all active:scale-95 shadow-lg ${copied === 'all' ? 'bg-emerald-400 text-emerald-900' : 'bg-white text-emerald-700'}`}
          >
            {copied === 'all' ? <CheckCircle2 size={18} /> : <Copy size={18} />}
            <span>{copied === 'all' ? 'Copiado' : 'Copiar Esquema'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-rose-50 border-2 border-rose-200 p-6 rounded-[2.5rem] flex items-start gap-4 shadow-sm">
          <div className="p-3 bg-rose-500 text-white rounded-2xl shrink-0">
            <AlertTriangle size={20} />
          </div>
          <div>
            <h4 className="text-xs font-black text-rose-900 uppercase tracking-widest mb-1">¿Error de Artículo Duplicado?</h4>
            <p className="text-[10px] font-bold text-rose-800 leading-relaxed mb-3">
              Si el sistema indica que un registro ya existe pero no es así, los contadores de ID están desincronizados. Copia este script optimizado para corregirlo.
            </p>
            <button 
              onClick={() => handleCopy(REPAIR_SEQUENCES_SQL, 'repair')}
              className="flex items-center gap-2 px-4 py-2 bg-rose-600 text-white rounded-xl text-[9px] font-black uppercase tracking-widest active:scale-95 transition-all shadow-lg"
            >
              {copied === 'repair' ? <CheckCircle2 size={14} /> : <Copy size={14} />}
              Copiar Script de Reparación
            </button>
          </div>
        </div>

        <div className="bg-blue-50 border-2 border-blue-100 p-6 rounded-[2.5rem] flex items-start gap-4 shadow-sm">
          <div className="p-3 bg-blue-500 text-white rounded-2xl shrink-0">
            <Info size={20} />
          </div>
          <div>
            <h4 className="text-xs font-black text-blue-900 uppercase tracking-widest mb-1">Instrucciones de Uso</h4>
            <ol className="text-[10px] font-bold text-blue-800 space-y-1 list-decimal ml-4">
              <li>Copia el script deseado usando los botones superiores.</li>
              <li>Entra a <b>Supabase.com</b> y ve a tu proyecto.</li>
              <li>Busca <b>SQL Editor</b> en la barra lateral.</li>
              <li>Pega el código, selecciona todo y presiona <b>Run</b>.</li>
            </ol>
          </div>
        </div>
      </div>

      <div className="bg-slate-900 rounded-[3rem] overflow-hidden shadow-2xl border border-slate-800">
        <div className="flex items-center justify-between px-6 py-4 bg-slate-800/50 border-b border-slate-700">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-rose-500"></div>
            <div className="w-3 h-3 rounded-full bg-amber-500"></div>
            <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
            <span className="text-slate-400 text-[10px] font-mono ml-4 uppercase tracking-widest">
              {copied === 'repair' ? 'reparar_ids.sql' : 'esquema_base.sql'}
            </span>
          </div>
        </div>
        <div className="p-6 md:p-10 overflow-x-auto max-h-[400px] scrollbar-hide">
          <pre className="text-emerald-400 font-mono text-[11px] leading-relaxed whitespace-pre">
            {copied === 'repair' ? REPAIR_SEQUENCES_SQL : SQL_SCHEMA.trim()}
          </pre>
        </div>
      </div>
    </div>
  );
};

export default SqlView;
