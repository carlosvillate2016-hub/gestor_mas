import React, { useMemo } from 'react';
import { SearchCheck, MapPin, ChevronRight, Clock, CheckCircle2 } from 'lucide-react';

interface ClientFollowUpViewProps {
  clients: any[];
  budgets: any[];
}

const ClientFollowUpView: React.FC<ClientFollowUpViewProps> = ({ clients = [], budgets = [] }) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const overdueClients = useMemo(() => {
    return clients.map(client => {
      // Normalización estricta para cruce de datos
      const rSocial = (client.razon_social || "").trim().toUpperCase();
      const nComercial = (client.nombre_comercial || "").trim().toUpperCase();

      // Buscamos el último presupuesto válido que coincida con este cliente
      const clientBudgets = budgets
        .filter(b => {
          const bCliente = (b.cliente || "").trim().toUpperCase();
          return (bCliente === rSocial || bCliente === nComercial) && b.estado !== 'Anulado';
        })
        .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());

      const lastBudget = clientBudgets[0];
      
      if (!lastBudget) return null; // Si no hay presupuesto, no hay "actividad pasada" para evaluar inactividad

      const lastDate = new Date(lastBudget.fecha + 'T00:00:00');
      const diffTime = today.getTime() - lastDate.getTime();
      const daysSince = Math.floor(diffTime / (1000 * 60 * 60 * 24));

      return {
        ...client,
        lastDate: lastBudget.fecha,
        lastAmount: lastBudget.total,
        daysSince
      };
    })
    .filter((c): c is any => c !== null && c.daysSince > 15) // Solo clientes con presupuestos de más de 15 días
    .sort((a, b) => b.daysSince - a.daysSince);
  }, [clients, budgets, today]);

  const formatDate = (dateStr: string) => {
    const parts = dateStr.split('-');
    return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : dateStr;
  };

  return (
    <div className="space-y-6 animate-m3-sheet pb-20">
      <header className="bg-rose-600 p-8 rounded-[3rem] text-white shadow-xl flex flex-col md:flex-row justify-between items-center gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 rotate-12">
            <SearchCheck size={120} />
        </div>
        <div className="flex items-center gap-4 relative z-10">
          <div className="p-4 bg-white/20 rounded-3xl backdrop-blur-md"><SearchCheck size={32}/></div>
          <div>
            <h2 className="text-2xl font-black tracking-tighter uppercase leading-tight">Seguimiento de Clientes</h2>
            <p className="text-[10px] font-bold opacity-80 uppercase tracking-widest">Control de inactividad comercial</p>
          </div>
        </div>
        {overdueClients.length > 0 && (
          <div className="bg-white/10 px-6 py-3 rounded-2xl border border-white/10 backdrop-blur-md relative z-10">
             <span className="text-[10px] font-black uppercase tracking-widest">{overdueClients.length} Clientes con más de 15 días</span>
          </div>
        )}
      </header>

      <div className="grid grid-cols-1 gap-4">
        {overdueClients.length > 0 ? (
          overdueClients.map((c, idx) => (
            <div key={idx} className="bg-white p-6 rounded-[2.5rem] shadow-xl border border-black/5 flex flex-col md:flex-row items-center justify-between gap-6 group hover:border-rose-200 transition-all">
               <div className="flex items-center gap-5 flex-1 min-w-0">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-lg ${c.daysSince > 30 ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-600'}`}>
                     <Clock size={28} />
                  </div>
                  <div className="min-w-0">
                     <h3 className="text-base font-black text-slate-800 uppercase truncate">{c.nombre_comercial || c.razon_social}</h3>
                     <div className="flex items-center gap-3 mt-1">
                        <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase"><MapPin size={12}/> {c.direccion || 'S/D'}</span>
                        <span className="w-1 h-1 bg-slate-200 rounded-full" />
                        <span className="text-[10px] font-black text-rose-500 uppercase">{c.daysSince} DÍAS SIN OPERACIONES</span>
                     </div>
                  </div>
               </div>

               <div className="flex items-center gap-8 shrink-0">
                  <div className="text-right">
                     <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Monto Últ. Venta</p>
                     <p className="text-lg font-black text-slate-700">$ {Number(c.lastAmount).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</p>
                  </div>
                  <div className="text-right">
                     <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Fecha de Operación</p>
                     <p className="text-sm font-black text-slate-500">{formatDate(c.lastDate)}</p>
                  </div>
                  <div className="p-3 bg-slate-50 text-slate-300 rounded-2xl group-hover:bg-rose-50 group-hover:text-rose-500 transition-all">
                     <ChevronRight size={20} />
                  </div>
               </div>
            </div>
          ))
        ) : (
          <div className="bg-emerald-50 border-2 border-dashed border-emerald-200 rounded-[3rem] p-20 text-center animate-m3-fade-in">
             <CheckCircle2 size={64} className="mx-auto text-emerald-400 mb-6" />
             <h3 className="text-xl font-black text-emerald-800 uppercase tracking-tighter">Cartera de cliente al día</h3>
             <p className="text-emerald-600 text-[11px] font-black uppercase mt-2 tracking-widest leading-relaxed">
               Actualizada sin inconveniente
             </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ClientFollowUpView;