import React, { useState, useMemo, useEffect } from 'react';
import { SearchCheck, MapPin, ChevronRight, Clock, CheckCircle2, Settings, Save, Loader2, Bell, BellOff } from 'lucide-react';
 
interface ClientFollowUpViewProps {
  clients: any[];
  budgets: any[];
  session: any;
  addToast: (msg: string, type?: 'success' | 'error') => void;
}
 
const ClientFollowUpView: React.FC<ClientFollowUpViewProps> = ({ clients = [], budgets = [], session, addToast }) => {
  const [config, setConfig] = useState({ days: 15, dashboardAlert: true });
  const [isSaving, setIsSaving] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
 
  useEffect(() => {
    const loadConfig = async () => {
      try {
        const res = await fetch(`./api.php?action=fetch&table=configuracion&admin_id=${session.admin_id}`);
        const data = await res.json();
        const followUpConfig = data.find((c: any) => c.clave === 'followup_settings');
        if (followUpConfig?.valor) {
          const parsed = typeof followUpConfig.valor === 'string' ? JSON.parse(followUpConfig.valor) : followUpConfig.valor;
          setConfig(parsed);
        }
      } catch (e) { console.error(e); }
    };
    loadConfig();
  }, [session.admin_id]);
 
  const handleSaveConfig = async () => {
    setIsSaving(true);
    try {
      await fetch(`./api.php?action=save&table=configuracion&admin_id=${session.admin_id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clave: 'followup_settings', valor: config })
      });
      addToast("Configuración de seguimiento actualizada");
      setShowSettings(false);
    } catch (e) {
      addToast("Error al guardar configuración", "error");
    } finally {
      setIsSaving(false);
    }
  };
 
  const today = new Date();
  today.setHours(0, 0, 0, 0);
 
  const overdueClients = useMemo(() => {
    if (!Array.isArray(clients) || !Array.isArray(budgets)) return [];
 
    return clients.map(client => {
      const rSocial = (client.razon_social || "").trim().toUpperCase();
      const nComercial = (client.nombre_comercial || "").trim().toUpperCase();
 
      const clientBudgets = budgets
        .filter(b => {
          if (!b.cliente || b.estado === 'Anulado') return false;
          const bCliente = String(b.cliente).trim().toUpperCase();
          return bCliente === rSocial || bCliente === nComercial;
        })
        .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
 
      const lastBudget = clientBudgets[0];
      if (!lastBudget || !lastBudget.fecha) return null;
 
      const lastDate = new Date(lastBudget.fecha + 'T00:00:00');
      if (isNaN(lastDate.getTime())) return null;
 
      const diffTime = today.getTime() - lastDate.getTime();
      const daysSince = Math.floor(diffTime / (1000 * 60 * 60 * 24));
 
      return {
        ...client,
        lastDate: lastBudget.fecha,
        lastAmount: lastBudget.total,
        daysSince
      };
    })
    .filter((c): c is any => c !== null && c.daysSince >= config.days)
    .sort((a, b) => b.daysSince - a.daysSince);
  }, [clients, budgets, config.days]);
 
  const formatDate = (dateStr: string) => {
    if (!dateStr) return '-';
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
        <div className="flex items-center gap-3 relative z-10">
          <button 
            onClick={() => setShowSettings(!showSettings)}
            className={`p-4 rounded-2xl border border-white/10 backdrop-blur-md transition-all flex items-center gap-2 font-black text-[10px] uppercase tracking-widest ${showSettings ? 'bg-white text-rose-600' : 'bg-white/10 text-white hover:bg-white/20'}`}
          >
            <Settings size={20} className={showSettings ? 'animate-spin-slow' : ''} />
            Configurar
          </button>
          {overdueClients.length > 0 && (
            <div className="bg-white/10 px-6 py-3 rounded-2xl border border-white/10 backdrop-blur-md">
               <span className="text-[10px] font-black uppercase tracking-widest">{overdueClients.length} Clientes en alerta</span>
            </div>
          )}
        </div>
      </header>
 
      {showSettings && (
        <div className="bg-white p-8 rounded-[3rem] shadow-xl border-2 border-rose-100 animate-m3-sheet space-y-6">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
              <Settings size={20} />
            </div>
            <h3 className="font-black text-xs uppercase tracking-widest text-slate-800">Configuración de Alertas</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Días de inactividad para alerta</label>
              <input 
                type="number" 
                value={config.days} 
                onChange={e => setConfig({...config, days: parseInt(e.target.value) || 0})}
                className="w-full px-6 py-4 bg-slate-50 rounded-2xl font-black text-lg outline-none focus:ring-2 ring-rose-500/20"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Aviso en Panel Principal</label>
              <button 
                onClick={() => setConfig({...config, dashboardAlert: !config.dashboardAlert})}
                className={`w-full flex items-center justify-between px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all ${config.dashboardAlert ? 'bg-emerald-50 text-emerald-700 border-2 border-emerald-100' : 'bg-slate-50 text-slate-400 border-2 border-transparent'}`}
              >
                <div className="flex items-center gap-3">
                  {config.dashboardAlert ? <Bell size={18} /> : <BellOff size={18} />}
                  {config.dashboardAlert ? 'Habilitado' : 'Deshabilitado'}
                </div>
                <div className={`w-10 h-5 rounded-full relative transition-colors ${config.dashboardAlert ? 'bg-emerald-500' : 'bg-slate-300'}`}>
                  <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${config.dashboardAlert ? 'right-1' : 'left-1'}`} />
                </div>
              </button>
            </div>
          </div>
          <div className="flex justify-end">
            <button 
              onClick={handleSaveConfig}
              disabled={isSaving}
              className="px-10 py-4 bg-slate-900 text-emerald-400 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl flex items-center gap-3 active:scale-95 transition-all"
            >
              {isSaving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
              Guardar Preferencias
            </button>
          </div>
        </div>
      )}
 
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
                     <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Fecha</p>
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