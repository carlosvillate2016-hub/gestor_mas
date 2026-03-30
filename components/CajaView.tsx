import React, { useState, useMemo, useEffect } from 'react';
import { 
  Wallet, TrendingUp, TrendingDown, DollarSign, Plus, 
  Calendar, Trash2, ArrowUpCircle, ArrowDownCircle, RefreshCw, Loader2,
  CheckCircle2, ShoppingCart, AlertCircle, Scale, Edit2, XCircle, CreditCard
} from 'lucide-react';
import ConfirmDialog from './ConfirmDialog';

const getArgentinaDate = () => {
  return new Intl.DateTimeFormat('sv-SE', { 
    timeZone: 'America/Argentina/Buenos_Aires' 
  }).format(new Date());
};

const fN = (val: number) => (val || 0).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

interface CajaViewProps {
  budgets?: any[];
  addToast: (msg: string, type?: 'success' | 'error') => void;
}

const CajaView: React.FC<CajaViewProps> = ({ budgets = [], addToast }) => {
  const [movements, setMovements] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState(getArgentinaDate());
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const [newMovement, setNewMovement] = useState({
    tipo: 'Ingreso', categoria: 'Cobros', descripcion: '', monto: '', metodo_pago: 'Efectivo'
  });

  const categories = {
    Ingreso: ['Ventas', 'Cobros', 'Inicio de Caja', 'Otros'],
    Egreso: ['Gastos', 'Pago a Proveedor', 'Retiro de Socio', 'Otros']
  };

  const loadMovements = async () => {
    setIsLoading(true);
    try {
      const session = JSON.parse(sessionStorage.getItem('gestor_mas_session') || '{}');
      if (!session.admin_id) return;
      const res = await fetch(`./api.php?action=fetch&table=caja&admin_id=${session.admin_id}&fecha=${selectedDate}`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setMovements(data);
      } else {
        setMovements([]);
      }
    } catch (e) { 
      console.error(e); 
      setMovements([]);
    } finally { 
      setIsLoading(false); 
    }
  };

  useEffect(() => { loadMovements(); }, [selectedDate]);

  const totals = useMemo(() => {
    // 1. Calcular ventas automáticas del día desde presupuestos
    const totalVentasDia = budgets
      .filter((b: any) => String(b.fecha || '').split(' ')[0] === selectedDate && b.estado !== 'Anulado')
      .reduce((acc: number, curr: any) => acc + (Number(curr.total) || 0), 0);

    // 2. Calcular movimientos manuales distinguiendo Ingresos y Egresos (case-insensitive)
    const manualTotals = movements.reduce((acc, m) => {
      const tipo = String(m.tipo || '').toLowerCase();
      const monto = Number(m.monto) || 0;
      if (tipo === 'ingreso') acc.ingresos += monto;
      else if (tipo === 'egreso') acc.egresos += monto;
      return acc;
    }, { ingresos: 0, egresos: 0 });
    
    const ingresosTotales = manualTotals.ingresos + totalVentasDia;
    const egresosTotales = manualTotals.egresos;
    const balanceNeto = ingresosTotales - egresosTotales;
    
    return { 
      ventasAuto: totalVentasDia,
      ingresosManual: manualTotals.ingresos,
      ingresosTotales, 
      egresosTotales, 
      balance: balanceNeto 
    };
  }, [movements, budgets, selectedDate]);

  const handleAddMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMovement.monto || Number(newMovement.monto) <= 0) {
        addToast("Ingrese un monto válido", "error");
        return;
    }
    setIsSaving(true);
    try {
      const session = JSON.parse(sessionStorage.getItem('gestor_mas_session') || '{}');
      await fetch(`./api.php?action=save&table=caja&admin_id=${session.admin_id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newMovement, monto: Number(newMovement.monto), fecha: selectedDate, id: editingId })
      });
      setEditingId(null);
      setNewMovement({ tipo: newMovement.tipo, categoria: newMovement.tipo === 'Ingreso' ? 'Cobros' : 'Gastos', descripcion: '', monto: '', metodo_pago: 'Efectivo' });
      addToast("Movimiento registrado correctamente");
      loadMovements();
    } catch (e) { console.error(e); } finally { setIsSaving(false); }
  };

  const executeDelete = async () => {
    if (!confirmDeleteId) return;
    const session = JSON.parse(sessionStorage.getItem('gestor_mas_session') || '{}');
    await fetch(`./api.php?action=delete&table=caja&id=${confirmDeleteId}&admin_id=${session.admin_id}`);
    setConfirmDeleteId(null);
    addToast("Movimiento eliminado");
    loadMovements();
  };

  const combinedList = useMemo(() => {
    const list = [...movements.map(m => ({ ...m, isAuto: false }))];
    const dailySales = budgets
      .filter((b: any) => String(b.fecha || '').split(' ')[0] === selectedDate && b.estado !== 'Anulado');
    
    dailySales.forEach(s => {
      list.push({
        id: `auto-${s.presupuesto_id || s.id}`,
        tipo: 'Ingreso',
        categoria: 'Ventas (Auto)',
        descripcion: `Venta N° ${s.numero || s.id} - ${s.nombre_comercial || s.cliente}`,
        monto: s.total,
        metodo_pago: s.condicion || 'Efectivo',
        isAuto: true
      });
    });

    return list.sort((a, b) => (b.id && !String(b.id).startsWith('auto') ? 1 : -1));
  }, [movements, budgets, selectedDate]);

  return (
    <div className="space-y-6 animate-m3-sheet pb-40 lg:pb-12 px-2 sm:px-0">
      <header className="bg-emerald-700 p-6 sm:p-8 rounded-[2rem] sm:rounded-[3rem] text-white shadow-xl flex flex-col md:flex-row justify-between items-center gap-6 relative overflow-hidden">
        <div className="flex items-center gap-4 relative z-10 w-full md:w-auto">
          <div className="p-3 sm:p-4 bg-white/20 rounded-2xl sm:rounded-3xl backdrop-blur-md shadow-lg border border-white/10 shrink-0">
            <Wallet size={28}/>
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tighter uppercase leading-tight">Control de Caja</h2>
            <p className="text-[10px] font-bold opacity-70 uppercase tracking-widest">Balance del día seleccionado</p>
          </div>
        </div>
        <div className="flex items-center gap-2 relative z-10 w-full md:w-auto">
          <input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} className="w-full pl-4 pr-4 py-3 bg-white/10 border border-white/20 rounded-2xl font-black text-[11px] outline-none text-white uppercase" />
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-black/5 flex flex-col justify-between min-h-[160px]">
           <div>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Total Entradas</p>
              <h3 className="text-3xl font-black text-emerald-700 tracking-tighter">$ {fN(totals.ingresosTotales)}</h3>
           </div>
           <div className="flex gap-4 mt-4 pt-4 border-t border-slate-50">
              <div className="flex flex-col">
                 <span className="text-[7px] font-black text-slate-400 uppercase">Auto</span>
                 <span className="text-[11px] font-black text-emerald-600">$ {fN(totals.ventasAuto)}</span>
              </div>
              <div className="flex flex-col">
                 <span className="text-[7px] font-black text-slate-400 uppercase">Manual</span>
                 <span className="text-[11px] font-black text-slate-600">$ {fN(totals.ingresosManual)}</span>
              </div>
           </div>
        </div>

        <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-black/5 flex flex-col justify-between min-h-[160px]">
           <div>
              <p className="text-[9px] font-black text-rose-400 uppercase tracking-[0.2em] mb-1">Total Salidas (Egresos)</p>
              <h3 className="text-3xl font-black text-rose-600 tracking-tighter">$ {fN(totals.egresosTotales)}</h3>
           </div>
           <p className="text-[8px] font-bold text-slate-300 uppercase mt-4">Gastos y pagos realizados</p>
        </div>

        <div className={`p-8 rounded-[2.5rem] shadow-2xl text-white flex flex-col justify-between min-h-[160px] relative overflow-hidden ${totals.balance >= 0 ? 'bg-slate-900' : 'bg-rose-700'}`}>
           <div className="relative z-10">
              <p className="text-[9px] font-black text-white/50 uppercase tracking-[0.2em] mb-1">Saldo Neto en Caja</p>
              <h3 className="text-4xl font-black tracking-tighter">$ {fN(totals.balance)}</h3>
           </div>
           <Scale size={80} className="absolute -right-4 -bottom-4 opacity-10 text-white transform rotate-12" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4 bg-white p-8 rounded-[3rem] shadow-xl border border-black/5">
           <h3 className="text-[10px] font-black text-slate-900 uppercase tracking-widest mb-6">Registro Manual</h3>
           <form onSubmit={handleAddMovement} className="space-y-4">
              <div className="flex bg-slate-100 p-1.5 rounded-[1.5rem] mb-4">
                 <button type="button" onClick={() => setNewMovement({...newMovement, tipo: 'Ingreso', categoria: 'Cobros'})} className={`flex-1 py-3.5 rounded-[1.2rem] font-black text-[10px] uppercase tracking-widest transition-all ${newMovement.tipo === 'Ingreso' ? 'bg-emerald-600 text-white shadow-lg' : 'text-slate-400'}`}>Ingreso</button>
                 <button type="button" onClick={() => setNewMovement({...newMovement, tipo: 'Egreso', categoria: 'Gastos'})} className={`flex-1 py-3.5 rounded-[1.2rem] font-black text-[10px] uppercase tracking-widest transition-all ${newMovement.tipo === 'Egreso' ? 'bg-rose-600 text-white shadow-lg' : 'text-slate-400'}`}>Egreso</button>
              </div>
              <div className="space-y-1">
                <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest ml-2">Categoría</label>
                <select value={newMovement.categoria} onChange={e => setNewMovement({...newMovement, categoria: e.target.value})} className="w-full px-5 py-4 bg-slate-50 border-2 border-transparent focus:border-emerald-500 rounded-2xl font-black text-xs outline-none transition-all appearance-none">
                  {(newMovement.tipo === 'Ingreso' ? categories.Ingreso : categories.Egreso).map(cat => <option key={cat} value={cat}>{cat}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest ml-2">Monto</label>
                <input type="number" step="0.01" value={newMovement.monto} onChange={e => setNewMovement({...newMovement, monto: e.target.value})} className="w-full px-5 py-4 bg-slate-50 border-2 border-transparent focus:border-emerald-500 rounded-2xl font-black text-lg outline-none transition-all" placeholder="0.00" required />
              </div>
              <div className="space-y-1">
                <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest ml-2">Descripción</label>
                <textarea value={newMovement.descripcion} onChange={e => setNewMovement({...newMovement, descripcion: e.target.value})} className="w-full px-5 py-4 bg-slate-50 border-2 border-transparent focus:border-emerald-500 rounded-2xl font-bold text-[11px] outline-none transition-all" rows={3} placeholder="Detalle del movimiento..." />
              </div>
              <button disabled={isSaving} className={`w-full py-5 text-white rounded-[1.8rem] font-black text-[10px] uppercase tracking-widest shadow-xl flex items-center justify-center gap-2 transition-all active:scale-95 ${newMovement.tipo === 'Ingreso' ? 'bg-emerald-600' : 'bg-rose-600'}`}>
                {isSaving ? <Loader2 className="animate-spin" /> : <CheckCircle2 />} Guardar {newMovement.tipo}
              </button>
           </form>
        </div>
        
        <div className="lg:col-span-8 space-y-4">
           <div className="bg-white p-6 rounded-[2.5rem] shadow-xl border border-black/5 overflow-hidden">
             <div className="flex items-center gap-3 mb-6">
                <RefreshCw size={18} className={`text-slate-400 ${isLoading ? 'animate-spin' : ''}`} />
                <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-widest">Cronología de Caja</h4>
             </div>
             
             <div className="divide-y divide-slate-50">
               {combinedList.length === 0 && !isLoading ? (
                 <div className="p-20 text-center">
                    <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">No hay actividad para hoy</p>
                 </div>
               ) : (
                 combinedList.map((m, idx) => (
                   <div key={m.id || idx} className="py-5 flex items-center justify-between group hover:bg-slate-50/50 transition-all rounded-2xl px-4">
                      <div className="flex items-center gap-4">
                         <div className={`p-3 rounded-2xl ${String(m.tipo).toLowerCase() === 'ingreso' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-500'}`}>
                            {String(m.tipo).toLowerCase() === 'ingreso' ? <ArrowUpCircle size={22}/> : <ArrowDownCircle size={22}/>}
                         </div>
                         <div>
                            <p className={`text-[9px] font-black uppercase tracking-widest ${String(m.tipo).toLowerCase() === 'ingreso' ? 'text-emerald-500' : 'text-rose-400'}`}>{m.categoria}</p>
                            <h4 className="text-sm font-black text-slate-800 uppercase tracking-tight">{m.descripcion || 'Sin detalle'}</h4>
                            <p className="text-[8px] font-bold text-slate-300 uppercase tracking-widest mt-0.5">{m.metodo_pago}</p>
                         </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className={`text-lg font-black tracking-tighter ${String(m.tipo).toLowerCase() === 'ingreso' ? 'text-emerald-700' : 'text-rose-600'}`}>
                          {String(m.tipo).toLowerCase() === 'ingreso' ? '+' : '-'} $ {fN(Number(m.monto))}
                        </span>
                        {!m.isAuto && (
                          <button onClick={() => setConfirmDeleteId(m.id)} className="p-2.5 text-slate-200 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all opacity-0 group-hover:opacity-100">
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                   </div>
                 ))
               )}
             </div>
           </div>
        </div>
      </div>

      <ConfirmDialog 
        isOpen={confirmDeleteId !== null}
        title="Eliminar Movimiento"
        message="¿Seguro que desea borrar este registro de caja? El saldo neto se recalculará inmediatamente."
        onConfirm={executeDelete}
        onCancel={() => setConfirmDeleteId(null)}
      />
    </div>
  );
};

export default CajaView;