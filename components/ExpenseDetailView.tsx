
import React, { useState, useMemo, useEffect } from 'react';
import { 
  TrendingDown, Calendar, RefreshCw, Loader2, Search, FilterX,
  PieChart, DollarSign, Tag, ArrowDownCircle, Trash2
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

const getLocalDate = () => {
  return new Date().toLocaleDateString('sv-SE');
};

const ExpenseDetailView: React.FC = () => {
  const [expenses, setExpenses] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(getLocalDate());

  const loadExpenses = async () => {
    setIsLoading(true);
    try {
      const { data: { user } } = await (supabase.auth as any).getUser();
      if (!user) return;
      
      const { data, error } = await supabase
        .from('caja')
        .select('*')
        .eq('admin_id', user.id)
        .eq('fecha', selectedDate)
        .eq('tipo', 'Egreso')
        .order('created_at', { ascending: false });
      
      if (!error) setExpenses(data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadExpenses();
  }, [selectedDate]);

  const handleDelete = async (id: number) => {
    if (!confirm('¿Eliminar este gasto?')) return;
    const { data: { user } } = await (supabase.auth as any).getUser();
    if (!user) return;
    
    const { error } = await supabase.from('caja')
      .delete()
      .eq('id', id)
      .eq('admin_id', user.id);
      
    if (!error) loadExpenses();
  };

  const stats = useMemo(() => {
    const total = expenses.reduce((acc, curr) => acc + Number(curr.monto), 0);
    const byCategory = expenses.reduce((acc: any, curr) => {
      acc[curr.categoria] = (acc[curr.categoria] || 0) + Number(curr.monto);
      return acc;
    }, {});

    return { total, byCategory };
  }, [expenses]);

  return (
    <div className="space-y-6 animate-m3-sheet pb-40 lg:pb-12 px-2 sm:px-0">
      <header className="bg-rose-600 p-6 sm:p-8 rounded-[2rem] sm:rounded-[3rem] text-white shadow-xl flex flex-col md:flex-row justify-between items-center gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 rotate-12 pointer-events-none">
            <TrendingDown size={180} />
        </div>
        <div className="flex items-center gap-4 relative z-10 w-full md:w-auto">
          <div className="p-3 sm:p-4 bg-white/20 rounded-2xl sm:rounded-3xl backdrop-blur-md shadow-lg border border-white/10 shrink-0">
            <TrendingDown size={28}/>
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tighter uppercase leading-tight">Detalle de Gastos</h2>
            <p className="text-[9px] font-bold opacity-80 uppercase tracking-widest">Auditoría de Egresos Diarios</p>
          </div>
        </div>
        <div className="flex items-center gap-2 relative z-10 w-full md:w-auto">
          <div className="relative flex-1 md:flex-none">
            <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-rose-100" size={16} />
            <input 
              type="date" 
              value={selectedDate} 
              onChange={e => setSelectedDate(e.target.value)}
              className="w-full pl-11 pr-4 py-3.5 bg-white/10 border border-white/20 rounded-2xl font-black text-[11px] outline-none text-white backdrop-blur-md shadow-inner uppercase"
            />
          </div>
          <button onClick={loadExpenses} className="p-3.5 bg-white/20 rounded-2xl text-white active:scale-95 transition-all shadow-lg border border-white/10 shrink-0">
             <RefreshCw size={18} className={isLoading ? 'animate-spin' : ''} />
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-black/5 flex flex-col justify-center items-center text-center">
           <div className="p-4 bg-rose-50 text-rose-600 rounded-3xl mb-4">
              <DollarSign size={32} />
           </div>
           <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Gastado Hoy</p>
           <h3 className="text-4xl font-black text-rose-600 tracking-tighter">$ {stats.total.toLocaleString()}</h3>
        </div>

        <div className="lg:col-span-2 bg-white p-8 rounded-[2.5rem] shadow-xl border border-black/5">
           <div className="flex items-center gap-3 mb-6">
              <PieChart size={20} className="text-rose-600" />
              <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-widest">Gasto por Categoría</h4>
           </div>
           <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {Object.entries(stats.byCategory).map(([cat, val]: any) => (
                <div key={cat} className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                   <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest truncate">{cat}</p>
                   <p className="text-sm font-black text-slate-800">$ {val.toLocaleString()}</p>
                </div>
              ))}
              {Object.keys(stats.byCategory).length === 0 && (
                <p className="col-span-full text-center py-4 text-[10px] font-black text-slate-300 uppercase italic">Sin datos</p>
              )}
           </div>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] shadow-xl border border-black/5 overflow-hidden">
        <div className="p-6 border-b border-slate-50 flex items-center gap-3">
          <Tag size={18} className="text-rose-600" />
          <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-widest">Desglose Individual de Egresos</h4>
        </div>
        
        <div className="divide-y divide-slate-50">
          {expenses.map(exp => (
            <div key={exp.id} className="p-6 flex items-center justify-between group hover:bg-rose-50/30 transition-all">
               <div className="flex items-center gap-4">
                  <div className="p-3 bg-rose-50 text-rose-600 rounded-2xl">
                     <ArrowDownCircle size={22} />
                  </div>
                  <div>
                     <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{exp.categoria}</p>
                     <h5 className="text-sm font-black text-slate-800 uppercase tracking-tight">{exp.descripcion || 'Gasto sin descripción'}</h5>
                     <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Vía {exp.metodo_pago}</p>
                  </div>
               </div>
               <div className="flex items-center gap-6">
                  <div className="text-right">
                     <span className="text-lg font-black text-rose-600 tracking-tighter">- $ {Number(exp.monto).toLocaleString()}</span>
                  </div>
                  <button onClick={() => handleDelete(exp.id)} className="p-2.5 text-slate-200 hover:text-rose-500 hover:bg-white rounded-xl transition-all shadow-sm opacity-0 group-hover:opacity-100">
                     <Trash2 size={16} />
                  </button>
               </div>
            </div>
          ))}

          {expenses.length === 0 && !isLoading && (
            <div className="p-20 text-center">
               <FilterX size={48} className="mx-auto text-slate-100 mb-4" />
               <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">No hay gastos registrados en esta fecha</p>
            </div>
          )}

          {isLoading && (
            <div className="p-20 flex justify-center">
               <Loader2 size={32} className="animate-spin text-rose-600/20" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ExpenseDetailView;
