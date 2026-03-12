
import React, { useState, useMemo } from 'react';
import { Calculator, User, DollarSign, TrendingUp, Calendar, FileText, Search, FilterX, ChevronRight, CheckCircle2 } from 'lucide-react';

interface SettlementViewProps {
  agents: any[];
  clients: any[];
  sales: any[];
}

const SettlementView: React.FC<SettlementViewProps> = ({ agents = [], clients = [], sales = [] }) => {
  const [selectedAgentId, setSelectedAgentId] = useState<string>('');
  const [dateFilter, setDateFilter] = useState<string>('');

  const formatPrice = (val: number) => {
    return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(val);
  };

  const selectedAgent = useMemo(() => 
    agents.find(a => String(a.id) === selectedAgentId), 
    [agents, selectedAgentId]
  );

  const settlementData = useMemo(() => {
    if (!selectedAgent) return { salesList: [], totalSales: 0, totalCommission: 0 };

    const agentClients = clients
      .filter(c => c.agente === selectedAgent.nombre)
      .map(c => c.nombre_comercial || c.razon_social);

    const agentSales = sales.filter(s => {
      const matchClient = agentClients.includes(s.cliente);
      const matchDate = !dateFilter || (s.fecha && s.fecha.startsWith(dateFilter));
      // NOTA: Si el usuario desea excluir "Cobrados" de futuros cálculos, aquí se filtraría.
      // Por ahora los listamos para transparencia del agente.
      return matchClient && matchDate;
    });

    const totalSales = agentSales.reduce((acc, curr) => acc + (Number(curr.total) || 0), 0);
    const commPercent = Number(selectedAgent.comision) || 0;
    const totalCommission = (totalSales * commPercent) / 100;

    return {
      salesList: agentSales,
      totalSales,
      totalCommission
    };
  }, [selectedAgent, clients, sales, dateFilter]);

  return (
    <div className="space-y-6 animate-fade-in pb-24 lg:pb-0">
      <header className="bg-[#CCE5CF] p-6 rounded-[2rem] shadow-sm border border-black/5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-black text-gray-800 uppercase tracking-tighter flex items-center gap-3">
            <Calculator className="text-emerald-700" size={32} />
            Liquidación
          </h2>
          <p className="text-emerald-800 text-xs font-bold uppercase tracking-widest mt-1">Gestión de comisiones automáticas</p>
        </div>
        
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
          <div className="relative w-full sm:w-64">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-700" size={18} />
            <select 
              value={selectedAgentId} 
              onChange={e => setSelectedAgentId(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-[#FAF3E1] border-2 border-transparent focus:border-emerald-500 rounded-2xl text-sm font-black outline-none transition-all appearance-none"
            >
              <option value="">Seleccionar Agente...</option>
              {agents.map(a => <option key={a.id} value={a.id}>{a.nombre}</option>)}
            </select>
          </div>
          <div className="relative w-full sm:w-48">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-700" size={18} />
            <input 
              type="month" 
              value={dateFilter}
              onChange={e => setDateFilter(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-[#FAF3E1] border-2 border-transparent focus:border-emerald-500 rounded-2xl text-sm font-black outline-none transition-all"
            />
          </div>
        </div>
      </header>

      {selectedAgent ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="bg-[#CCE5CF] p-6 rounded-[2.5rem] shadow-lg border border-black/5 relative overflow-hidden group">
              <p className="text-[10px] font-black text-emerald-800 uppercase tracking-widest mb-1">Ventas Totales</p>
              <h3 className="text-3xl font-black text-slate-800 tracking-tighter">{formatPrice(settlementData.totalSales)}</h3>
              <p className="text-[10px] font-bold text-emerald-800 mt-2 flex items-center gap-1">
                <FileText size={12} /> {settlementData.salesList.length} Comprobantes
              </p>
            </div>

            <div className="bg-emerald-700 p-6 rounded-[2.5rem] shadow-xl text-white relative overflow-hidden">
              <p className="text-[10px] font-black text-emerald-200 uppercase tracking-widest mb-1">Comisión ({selectedAgent.comision}%)</p>
              <h3 className="text-3xl font-black tracking-tighter">{formatPrice(settlementData.totalCommission)}</h3>
              <p className="text-[10px] font-bold text-emerald-100 mt-2 flex items-center gap-1">
                <CheckCircle2 size={12} /> Cálculo en tiempo real
              </p>
            </div>

            <div className="bg-[#CCE5CF] p-6 rounded-[2.5rem] shadow-lg border border-black/5 flex flex-col justify-center">
              <div className="flex items-center gap-4">
                 <div className="w-12 h-12 bg-emerald-600 rounded-2xl flex items-center justify-center text-white shrink-0">
                    <User size={24} />
                 </div>
                 <div className="min-w-0">
                    <p className="text-[10px] font-black text-emerald-800 uppercase tracking-widest">Agente</p>
                    <h4 className="text-lg font-black text-slate-800 truncate uppercase tracking-tighter">{selectedAgent.nombre}</h4>
                 </div>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="bg-[#CCE5CF]/50 backdrop-blur-sm border-2 border-dashed border-emerald-800/20 rounded-[3rem] p-20 text-center">
           <Calculator size={64} className="mx-auto text-emerald-800/20 mb-4" />
           <h3 className="text-xl font-black text-emerald-800 uppercase tracking-tighter">Panel de Liquidación</h3>
           <p className="text-emerald-800/60 text-xs font-bold uppercase mt-2">Elija un agente para procesar haberes</p>
        </div>
      )}
    </div>
  );
};

export default SettlementView;
