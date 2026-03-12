
import React, { useState, useMemo, useEffect } from 'react';
import { 
  ArrowLeftRight, Calendar, RefreshCw, Loader2, Search, FilterX,
  TrendingUp, TrendingDown, DollarSign, ArrowUpCircle, ArrowDownCircle, Trash2, ShoppingCart, Scale
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

const getLocalDate = () => {
  return new Date().toLocaleDateString('sv-SE');
};

interface CashMovementsViewProps {
  budgets?: any[];
}

const CashMovementsView: React.FC<CashMovementsViewProps> = ({ budgets = [] }) => {
  const [movements, setMovements] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(getLocalDate());

  const loadMovements = async () => {
    setIsLoading(true);
    try {
      const { data: { user } } = await (supabase.auth as any).getUser();
      if (!user) return;
      
      const { data, error } = await supabase
        .from('caja')
        .select('*')
        .eq('admin_id', user.id)
        .eq('fecha', selectedDate)
        .order('created_at', { ascending: false });
      
      if (!error) setMovements(data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadMovements();
  }, [selectedDate]);

  const totalFacturadoDia = useMemo(() => {
    return budgets.reduce((acc, b) => {
      if (b.fecha === selectedDate && b.estado !== 'Anulado') {
        return acc + (Number(b.total) || 0);
      }
      return acc;
    }, 0);
  }, [budgets, selectedDate]);

  const stats = useMemo(() => {
    const manualIngresos = movements
      .filter(m => m.tipo === 'Ingreso')
      .reduce((acc, curr) => acc + Number(curr.monto), 0);
    
    const egresos = movements
      .filter(m => m.tipo === 'Egreso')
      .reduce((acc, curr) => acc + Number(curr.monto), 0);
    
    const totalIngresos = manualIngresos + totalFacturadoDia;
    const balance = totalIngresos - egresos;

    return { totalIngresos, egresos, balance, manualIngresos };
  }, [movements, totalFacturadoDia]);

  const handleDelete = async (id: number) => {
    if (!confirm('¿Eliminar este movimiento?')) return;
    const { data: { user } } = await (supabase.auth as any).getUser();
    if (!user) return;
    
    const { error } = await supabase.from('caja')
      .delete()
      .eq('id', id)
      .eq('admin_id', user.id);
      
    if (!error) loadMovements();
  };

  return (
    <div className="space-y-6 animate-m3-sheet pb-40 lg:pb-12 px-2 sm:px-0">
      <header className="bg-slate-800 p-6 sm:p-8 rounded-[2rem] sm:rounded-[3rem] text-white shadow-xl flex flex-col md:flex-row justify-between items-center gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 rotate-12 pointer-events-none">
            <ArrowLeftRight size={180} />
        </div>
        <div className="flex items-center gap-4 relative z-10 w-full md:w-auto">
          <div className="p-3 sm:p-4 bg-white/10 rounded-2xl sm:rounded-3xl backdrop-blur-md shadow-lg border border-white/10 shrink-0">
            <ArrowLeftRight size={28}/>
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tighter uppercase leading-tight">Movimientos de Caja</h2>
            <p className="text-[9px] font-bold opacity-80 uppercase tracking-widest">Auditoría y Reporte Diario</p>
          </div>
        </div>
        <div className="flex items-center gap-2 relative z-10 w-full md:w-auto">
          <div className="relative flex-1 md:flex-none">
            <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="date" 
              value={selectedDate} 
              onChange={e => setSelectedDate(e.target.value)}
              className="w-full pl-11 pr-4 py-3.5 bg-white/10 border border-white/20 rounded-2xl font-black text-[11px] outline-none text-white backdrop-blur-md shadow-inner uppercase"
            />
          </div>
          <button onClick={loadMovements} className="p-3.5 bg-white/20 rounded-2xl text-white active:scale-95 transition-all shadow-lg border border-white/10 shrink-0">
             <RefreshCw size={18} className={isLoading ? 'animate-spin' : ''} />
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-6 rounded-[2rem] shadow-xl border border-black/5">
           <div className="flex justify-between items-start mb-4">
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl"><TrendingUp size={20}/></div>
              <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Ingresos Totales</span>
           </div>
           <h3 className="text-2xl font-black text-emerald-700 tracking-tighter">$ {stats.totalIngresos.toLocaleString()}</h3>
           <div className="mt-2 flex gap-2 text-[7px] font-black uppercase text-slate-400">
              <span>Sist: ${totalFacturadoDia.toLocaleString()}</span>
              <span>•</span>
              <span>Man: ${stats.manualIngresos.toLocaleString()}</span>
           </div>
        </div>

        <div className="bg-white p-6 rounded-[2rem] shadow-xl border border-black/5">
           <div className="flex justify-between items-start mb-4">
              <div className="p-3 bg-rose-50 text-rose-600 rounded-2xl"><TrendingDown size={20}/></div>
              <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Egresos Totales</span>
           </div>
           <h3 className="text-2xl font-black text-rose-600 tracking-tighter">$ {stats.egresos.toLocaleString()}</h3>
           <p className="mt-2 text-[7px] font-black uppercase text-slate-300">Gastos y Compras</p>
        </div>

        <div className={`p-6 rounded-[2rem] shadow-2xl text-white flex flex-col justify-between relative overflow-hidden ${stats.balance >= 0 ? 'bg-slate-900' : 'bg-rose-700'}`}>
           <div className="flex justify-between items-start mb-4">
              <div className="p-3 bg-white/10 text-white rounded-2xl border border-white/10"><Scale size={20}/></div>
              <span className="text-[8px] font-black text-white/50 uppercase tracking-widest">Balance del Día</span>
           </div>
           <h3 className="text-3xl font-black tracking-tighter">$ {stats.balance.toLocaleString()}</h3>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] shadow-xl border border-black/5 overflow-hidden">
        <div className="p-6 border-b border-slate-50 flex items-center gap-3">
          <ArrowLeftRight size={18} className="text-slate-400" />
          <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-widest">Cronología de Movimientos</h4>
        </div>
        
        <div className="divide-y divide-slate-50">
          {totalFacturadoDia > 0 && (
            <div className="p-6 flex items-center justify-between bg-emerald-50/20 group">
               <div className="flex items-center gap-4">
                  <div className="p-3 bg-emerald-100 text-emerald-700 rounded-2xl">
                     <ShoppingCart size={22} />
                  </div>
                  <div>
                     <p className="text-[9px] font-black text-emerald-600 uppercase tracking-widest">SISTEMA</p>
                     <h5 className="text-sm font-black text-slate-800 uppercase tracking-tight">Ventas Consolidadas del Día</h5>
                  </div>
               </div>
               <div className="text-right">
                  <span className="text-lg font-black text-emerald-700 tracking-tighter">+ $ {totalFacturadoDia.toLocaleString()}</span>
               </div>
            </div>
          )}

          {movements.map(m => (
            <div key={m.id} className="p-6 flex items-center justify-between group hover:bg-slate-50/50 transition-all">
               <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-2xl ${m.tipo === 'Ingreso' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-500'}`}>
                     {m.tipo === 'Ingreso' ? <ArrowUpCircle size={22}/> : <ArrowDownCircle size={22}/>}
                  </div>
                  <div>
                     <p className={`text-[9px] font-black uppercase tracking-widest ${m.tipo === 'Ingreso' ? 'text-emerald-500' : 'text-rose-400'}`}>{m.categoria}</p>
                     <h5 className="text-sm font-black text-slate-800 uppercase tracking-tight">{m.descripcion || 'Sin detalle'}</h5>
                     <p className="text-[8px] font-bold text-slate-300 uppercase tracking-widest mt-0.5">{m.metodo_pago}</p>
                  </div>
               </div>
               <div className="flex items-center gap-6">
                  <div className="text-right">
                     <span className={`text-lg font-black tracking-tighter ${m.tipo === 'Ingreso' ? 'text-emerald-700' : 'text-rose-600'}`}>
                       {m.tipo === 'Ingreso' ? '+' : '-'} $ {Number(m.monto).toLocaleString()}
                     </span>
                  </div>
                  <button onClick={() => handleDelete(m.id)} className="p-2.5 text-slate-200 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all shadow-sm opacity-0 group-hover:opacity-100">
                     <Trash2 size={16} />
                  </button>
               </div>
            </div>
          ))}

          {movements.length === 0 && totalFacturadoDia === 0 && !isLoading && (
            <div className="p-24 text-center">
               <FilterX size={48} className="mx-auto text-slate-100 mb-4" />
               <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">No se registran movimientos para esta fecha</p>
            </div>
          )}

          {isLoading && (
            <div className="p-24 flex justify-center">
               <Loader2 size={32} className="animate-spin text-slate-200" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CashMovementsView;
