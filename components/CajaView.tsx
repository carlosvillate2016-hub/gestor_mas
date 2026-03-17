import React, { useState, useMemo, useEffect } from 'react';
import { 
  Wallet, TrendingUp, TrendingDown, DollarSign, Plus, 
  Calendar, Trash2, ArrowUpCircle, ArrowDownCircle, RefreshCw, Loader2,
  CheckCircle2, ShoppingCart, AlertCircle, Scale, Edit2, XCircle
} from 'lucide-react';

// Helper para obtener fecha actual en Argentina (YYYY-MM-DD)
const getArgentinaDate = () => {
  return new Intl.DateTimeFormat('sv-SE', { 
    timeZone: 'America/Argentina/Buenos_Aires' 
  }).format(new Date());
};

interface CajaViewProps {
  budgets?: any[];
}

const CajaView: React.FC<CajaViewProps> = ({ budgets = [] }) => {
  const [movements, setMovements] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState(getArgentinaDate());

  const [newMovement, setNewMovement] = useState({
    tipo: 'Ingreso',
    categoria: 'Ventas',
    descripcion: '',
    monto: '',
    metodo_pago: 'Efectivo'
  });

  const categories = {
    Ingreso: ['Ventas', 'Cobros', 'Inicio de Caja'],
    Egreso: ['Gastos', 'Pago a Proveedor', 'Otros']
  };

  const loadMovements = async () => {
    setIsLoading(true);
    try {
      const session = JSON.parse(localStorage.getItem('gestor_mas_session') || '{}');
      if (!session.admin_id) return;
      
      const res = await fetch(`./api.php?action=fetch&table=caja&admin_id=${session.admin_id}&fecha=${selectedDate}`);
      const data = await res.json();
      if (Array.isArray(data)) setMovements(data);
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

  const handleAddMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMovement.monto || Number(newMovement.monto) <= 0) return;
    
    setIsSaving(true);
    try {
      const session = JSON.parse(localStorage.getItem('gestor_mas_session') || '{}');
      const payload = {
        ...newMovement,
        monto: Number(newMovement.monto),
        fecha: selectedDate,
        id: editingId
      };
      
      await fetch(`./api.php?action=save&table=caja&admin_id=${session.admin_id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      handleCancelEdit();
      loadMovements();
    } catch (e) {
      console.error(e);
    } finally {
      setIsSaving(false);
    }
  };

  const handleEdit = (m: any) => {
    setEditingId(m.id);
    setNewMovement({
      tipo: m.tipo,
      categoria: m.categoria,
      descripcion: m.descripcion || '',
      monto: m.monto.toString(),
      metodo_pago: m.metodo_pago || 'Efectivo'
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setNewMovement({ tipo: 'Ingreso', categoria: 'Ventas', descripcion: '', monto: '', metodo_pago: 'Efectivo' });
  };

  const handleDelete = async (id: number) => {
    if (!confirm('¿Eliminar este movimiento?')) return;
    const session = JSON.parse(localStorage.getItem('gestor_mas_session') || '{}');
    await fetch(`./api.php?action=delete&table=caja&id=${id}&admin_id=${session.admin_id}`);
    loadMovements();
  };

  const totals = useMemo(() => {
    const cashTotals = movements.reduce((acc, m) => {
      if (m.tipo === 'Ingreso') acc.ingresos += Number(m.monto);
      else acc.egresos += Number(m.monto);
      return acc;
    }, { ingresos: 0, egresos: 0 });

    const totalIngresosGral = cashTotals.ingresos + totalFacturadoDia;
    const balance = totalIngresosGral - cashTotals.egresos;

    return {
      manualIngresos: cashTotals.ingresos,
      ingresos: totalIngresosGral,
      egresos: cashTotals.egresos,
      balance
    };
  }, [movements, totalFacturadoDia]);

  const changeType = (tipo: 'Ingreso' | 'Egreso') => {
    setNewMovement({
      ...newMovement,
      tipo,
      categoria: categories[tipo][0]
    });
  };

  return (
    <div className="space-y-6 animate-m3-sheet pb-40 lg:pb-12 px-2 sm:px-0">
      <header className="bg-emerald-700 p-6 sm:p-8 rounded-[2rem] sm:rounded-[3rem] text-white shadow-xl flex flex-col md:flex-row justify-between items-center gap-6 relative overflow-hidden">
        <div className="flex items-center gap-4 relative z-10 w-full md:w-auto">
          <div className="p-3 sm:p-4 bg-white/20 rounded-2xl sm:rounded-3xl backdrop-blur-md shadow-lg border border-white/10 shrink-0">
            <Wallet size={28}/>
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tighter uppercase leading-tight">Control de Caja MySQL</h2>
          </div>
        </div>
        <div className="flex items-center gap-2 relative z-10 w-full md:w-auto">
          <input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} className="pl-4 pr-4 py-3 bg-white/10 border border-white/20 rounded-2xl font-black text-[11px] outline-none text-white uppercase" />
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-black/5 flex flex-col justify-between h-40">
           <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Ingresos Totales</p>
           <h3 className="text-3xl font-black text-emerald-700 tracking-tighter">$ {totals.ingresos.toLocaleString()}</h3>
        </div>
        <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-black/5 flex flex-col justify-between h-40">
           <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Egresos Totales</p>
           <h3 className="text-3xl font-black text-rose-600 tracking-tighter">$ {totals.egresos.toLocaleString()}</h3>
        </div>
        <div className={`p-8 rounded-[2.5rem] shadow-2xl text-white flex flex-col justify-between h-40 ${totals.balance >= 0 ? 'bg-slate-900' : 'bg-rose-700'}`}>
           <p className="text-[9px] font-black text-white/50 uppercase tracking-[0.2em]">Saldo Neto Final</p>
           <h3 className="text-4xl font-black tracking-tighter">$ {totals.balance.toLocaleString()}</h3>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4 bg-white p-8 rounded-[3rem] shadow-xl border border-black/5">
           <h3 className="text-[10px] font-black text-slate-900 uppercase tracking-widest mb-6">Registro Manual</h3>
           <form onSubmit={handleAddMovement} className="space-y-4">
              
              <div className="flex bg-slate-100 p-1.5 rounded-[1.5rem] mb-4">
                 <button 
                   type="button"
                   onClick={() => changeType('Ingreso')}
                   className={`flex-1 py-3.5 rounded-[1.2rem] font-black text-[10px] uppercase tracking-widest transition-all ${newMovement.tipo === 'Ingreso' ? 'bg-emerald-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-200'}`}
                 >
                    Ingreso
                 </button>
                 <button 
                   type="button"
                   onClick={() => changeType('Egreso')}
                   className={`flex-1 py-3.5 rounded-[1.2rem] font-black text-[10px] uppercase tracking-widest transition-all ${newMovement.tipo === 'Egreso' ? 'bg-rose-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-200'}`}
                 >
                    Egreso
                 </button>
              </div>

              <div className="space-y-1">
                <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest ml-2">Categoría</label>
                <select 
                  value={newMovement.categoria} 
                  onChange={e => setNewMovement({...newMovement, categoria: e.target.value})} 
                  className="w-full px-5 py-4 bg-slate-50 border-2 border-transparent focus:border-emerald-500 rounded-2xl font-black text-xs outline-none transition-all appearance-none"
                >
                  {(newMovement.tipo === 'Ingreso' ? categories.Ingreso : categories.Egreso).map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest ml-2">Monto del Movimiento</label>
                <input type="number" step="0.01" value={newMovement.monto} onChange={e => setNewMovement({...newMovement, monto: e.target.value})} className="w-full px-5 py-4 bg-slate-50 border-2 border-transparent focus:border-emerald-500 rounded-2xl font-black text-lg outline-none transition-all" placeholder="0.00" required />
              </div>

              <div className="space-y-1">
                <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest ml-2">Descripción / Motivo</label>
                <textarea value={newMovement.descripcion} onChange={e => setNewMovement({...newMovement, descripcion: e.target.value})} className="w-full px-5 py-4 bg-slate-50 border-2 border-transparent focus:border-emerald-500 rounded-2xl font-bold text-[11px] outline-none transition-all" rows={3} placeholder="Detalle..." />
              </div>

              <button disabled={isSaving} className={`w-full py-5 text-white rounded-[1.8rem] font-black text-[10px] uppercase tracking-widest shadow-xl flex items-center justify-center gap-2 transition-all active:scale-95 ${newMovement.tipo === 'Ingreso' ? 'bg-emerald-600' : 'bg-rose-600'}`}>
                {isSaving ? <Loader2 className="animate-spin" /> : <CheckCircle2 />} Guardar {newMovement.tipo}
              </button>
           </form>
        </div>
        <div className="lg:col-span-8 space-y-4">
           {movements.map(m => (
             <div key={m.id} className="bg-white p-6 rounded-[2rem] shadow-sm border border-black/5 flex items-center justify-between group">
                <div>
                   <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{m.categoria}</p>
                   <h4 className="text-sm font-black text-slate-800 uppercase tracking-tight">{m.descripcion || 'Sin detalle'}</h4>
                </div>
                <div className="flex items-center gap-4">
                   <span className={`text-lg font-black tracking-tighter ${m.tipo === 'Ingreso' ? 'text-emerald-700' : 'text-rose-600'}`}>
                      {m.tipo === 'Ingreso' ? '+' : '-'} $ {Number(m.monto).toLocaleString()}
                   </span>
                   <button onClick={() => handleDelete(m.id)} className="p-2.5 text-slate-200 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all opacity-0 group-hover:opacity-100"><Trash2 size={16} /></button>
                </div>
             </div>
           ))}
        </div>
      </div>
    </div>
  );
};

export default CajaView;