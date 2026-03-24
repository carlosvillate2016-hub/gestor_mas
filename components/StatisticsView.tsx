import React, { useMemo, memo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend, LabelList
} from 'recharts';
import { 
  Users, Truck, TrendingUp, ShoppingBag, 
  Target, Package, AlertTriangle, ChevronRight, DollarSign,
  BarChart3, Calendar, PieChart as PieChartIcon, TrendingDown, Info,
  ArrowUpRight, ArrowDownRight, UserPlus, Box, Clock, BarChart2
} from 'lucide-react';

const DAY_PALETTE = [
  '#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', 
  '#f97316', '#6366f1', '#14b8a6', '#f43f5e', '#84cc16', '#a855f7', '#0ea5e9', 
  '#d946ef', '#facc15', '#2dd4bf', '#fb923c', '#818cf8', '#4ade80', '#fb7185',
  '#22c55e', '#eab308', '#64748b', '#475569', '#1e293b', '#dc2626', '#2563eb',
  '#059669', '#d97706', '#7c3aed'
];

const PROVIDER_COLORS = [
  '#6366f1', '#ec4899', '#f59e0b', '#10b981', '#ef4444', '#06b6d4', '#8b5cf6', 
  '#f97316', '#14b8a6', '#f43f5e', '#84cc16', '#a855f7', '#0ea5e9'
];

const fN = (val: number) => val.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const getArgentinaDateStr = () => {
  return new Intl.DateTimeFormat('sv-SE', { 
    timeZone: 'America/Argentina/Buenos_Aires' 
  }).format(new Date());
};

const StatWidget = memo(({ title, value, subValue, icon: Icon, gradient, borderShadow }: any) => (
  <div className={`p-6 rounded-[2.5rem] flex flex-col justify-between min-h-[160px] relative overflow-hidden transition-all hover:scale-[1.02] border-b-4 ${gradient} ${borderShadow} shadow-xl group`}>
    <div className="absolute inset-0 bg-gradient-to-tr from-white/10 to-transparent pointer-events-none" />
    <div className="flex justify-between items-start z-10">
      <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center shadow-lg border border-white/30 group-hover:rotate-12 transition-transform duration-300">
        <Icon size={24} className="text-white" />
      </div>
    </div>
    <div className="z-10 mt-4">
      <p className="text-[10px] font-black text-white/70 uppercase tracking-widest mb-1">{title}</p>
      <h3 className="text-xl sm:text-2xl font-black text-white tracking-tighter truncate drop-shadow-md">{value}</h3>
      {subValue && <p className="text-[9px] font-bold text-white/60 uppercase mt-1 tracking-tighter">{subValue}</p>}
    </div>
    <Icon size={80} className="absolute -right-4 -bottom-4 opacity-5 text-white transform rotate-12" />
  </div>
));

const SectionHeader = ({ title, icon: Icon, color = "emerald" }: any) => (
  <div className="flex items-center gap-4 mb-8">
    <div className={`p-3 bg-${color}-50 rounded-2xl text-${color}-600 border border-${color}-100 shadow-sm`}>
      <Icon size={24} />
    </div>
    <div>
      <h3 className="font-black text-slate-800 text-xs sm:text-sm uppercase tracking-[0.2em]">{title}</h3>
      <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Análisis de rendimiento</p>
    </div>
  </div>
);

const CustomDailyTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const item = payload[0];
    const dataKey = item.dataKey;
    if (!dataKey || !dataKey.startsWith('d')) return null;
    const dayNum = dataKey.replace('d', '');
    return (
      <div className="bg-white p-4 rounded-2xl shadow-2xl border border-black/5 flex flex-col items-center gap-2 animate-m3-sheet">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-black text-sm shadow-lg" style={{ backgroundColor: item.color || item.fill }}>{dayNum}</div>
        <div className="text-center"><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{label}</p><p className="text-sm font-black text-slate-800">$ {fN(Math.abs(Number(item.value)))}</p></div>
      </div>
    );
  }
  return null;
};

const StatisticsView: React.FC<any> = ({ clients = [], articles = [], budgets = [], orders = [], providers = [] }) => {
  const monthNames = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
  const argToday = getArgentinaDateStr();
  const currentMonthStr = argToday.slice(0, 7);

  const { profitChartData, registeredDays, totalVentasMes, totalComprasMes, totalProfitMes } = useMemo(() => {
    const months = Array(12).fill(0).map((_, i) => ({ 
      name: monthNames[i], 
      total: 0, 
      ...Object.fromEntries(Array.from({length: 31}, (_, d) => [`d${d+1}`, 0])) 
    }));
    const activeDaysSet = new Set<number>();
    let vAcc = 0, cAcc = 0, pAcc = 0;

    // 1. VENTAS (SOLO INVENTARIO)
    budgets.forEach(b => {
      if (b.estado === 'Anulado' || !b.fecha) return;
      const parts = b.fecha.split('-');
      const mIdx = parseInt(parts[1]) - 1, dNum = parseInt(parts[2]);
      
      if (mIdx >= 0 && mIdx < 12) {
        const items = Array.isArray(b.items) ? b.items : (typeof b.items === 'string' ? JSON.parse(b.items) : []);
        const factor = 1 - (Number(b.descuento_global || 0) / 100);
        
        let invTotalVentaDoc = 0;
        let invTotalCostoDoc = 0;

        items.forEach((it: any) => {
          const isInventory = it.articleId && it.articleId !== 'null' && !it.isManual;
          if (!isInventory) return;
          
          const art = articles.find((a: any) => String(a.id) === String(it.articleId));
          const vNeto = (Number(it.totalLinea) || 0) * factor;
          const cNeto = (Number(it.cantidad) || 0) * (Number(art?.costo) || 0);
          
          invTotalVentaDoc += vNeto;
          invTotalCostoDoc += cNeto;
        });

        // Gráfica: Mostramos el volumen de Ventas (Hacia arriba)
        months[mIdx][`d${dNum}`] += invTotalVentaDoc;
        if (invTotalVentaDoc !== 0) activeDaysSet.add(dNum);
        
        // Acumuladores del mes actual
        if (b.fecha.startsWith(currentMonthStr)) {
          vAcc += invTotalVentaDoc;
          pAcc += (invTotalVentaDoc - invTotalCostoDoc);
        }
      }
    });

    // 2. COMPRAS (SOLO INVENTARIO)
    orders.forEach(o => {
      if (o.estado === 'Anulado' || !o.fecha) return;
      const parts = o.fecha.split('-');
      const mIdx = parseInt(parts[1]) - 1, dNum = parseInt(parts[2]);
      if (mIdx >= 0 && mIdx < 12) {
        const items = Array.isArray(o.items) ? o.items : (typeof o.items === 'string' ? JSON.parse(o.items) : []);
        
        const inventoryNetTotal = items.reduce((acc: number, it: any) => {
          const isInventory = it.articleId && it.articleId !== 'null' && !it.isManual;
          return isInventory ? acc + (Number(it.total_costo) || Number(it.totalLinea) || 0) : acc;
        }, 0);

        // Para el balance solicitado (Compras - Ventas), pero manteniendo la gráfica visualmente positiva, 
        // solo acumulamos para el total del mes, no restamos de la barra visual de ventas.
        if (inventoryNetTotal !== 0) activeDaysSet.add(dNum);
        if (o.fecha.startsWith(currentMonthStr)) cAcc += inventoryNetTotal;
      }
    });

    return { 
      profitChartData: months, 
      registeredDays: Array.from(activeDaysSet).sort((a,b) => a-b), 
      totalVentasMes: vAcc, 
      totalComprasMes: cAcc,
      totalProfitMes: pAcc
    };
  }, [budgets, orders, articles, currentMonthStr]);

  const articleStats = useMemo(() => {
    const pMap = new Map(), vMap = new Map();
    budgets.filter(b => b.estado !== 'Anulado').forEach(b => {
      const items = Array.isArray(b.items) ? b.items : (typeof b.items === 'string' ? JSON.parse(b.items) : []);
      const factor = 1 - (Number(b.descuento_global || 0) / 100);
      items.forEach((it: any) => {
        const isInventory = it.articleId && it.articleId !== 'null' && !it.isManual;
        if (!isInventory) return;
        const art = articles.find((a: any) => String(a.id) === String(it.articleId));
        const gain = (Number(it.cantidad) * Number(it.precioUnitario) * (1 - (Number(it.descuento)/100)) * factor) - (Number(it.cantidad) * Number(art?.costo || 0));
        pMap.set(it.descripcion, (pMap.get(it.descripcion) || 0) + gain);
        vMap.set(it.descripcion, (vMap.get(it.descripcion) || 0) + Number(it.cantidad));
      });
    });
    return { 
      profitData: Array.from(pMap.entries()).map(([name, value]) => ({ name, value: Math.max(0, value) })).sort((a,b) => b.value - a.value).slice(0, 8),
      volumeData: Array.from(vMap.entries()).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value).slice(0, 8)
    };
  }, [budgets, articles]);

  const providerStats = useMemo(() => {
    const map = new Map();
    orders.filter(o => o.estado !== 'Anulado' && o.fecha && o.fecha.startsWith(currentMonthStr)).forEach(o => {
      const prov = o.proveedor || 'S/D';
      const items = Array.isArray(o.items) ? o.items : (typeof o.items === 'string' ? JSON.parse(o.items) : []);
      const invTotal = items.reduce((acc: number, it: any) => {
        const isInventory = it.articleId && it.articleId !== 'null' && !it.isManual;
        return isInventory ? acc + (Number(it.total_costo) || Number(it.totalLinea) || 0) : acc;
      }, 0);
      if (invTotal !== 0) map.set(prov, (map.get(prov) || 0) + invTotal);
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 8);
  }, [orders, currentMonthStr]);

  return (
    <div className="space-y-8 animate-m3-sheet max-w-7xl mx-auto px-1 sm:px-4 pb-32">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatWidget title="Ventas Mes" value={`$${fN(totalVentasMes)}`} subValue="Solo artículos de inventario" icon={TrendingUp} gradient="bg-gradient-to-br from-emerald-500 to-teal-700" borderShadow="border-teal-900 shadow-emerald-500/20" />
        <StatWidget title="Compras Mes" value={`$${fN(totalComprasMes)}`} subValue="Neto inventario" icon={ShoppingBag} gradient="bg-gradient-to-br from-blue-500 to-indigo-700" borderShadow="border-indigo-950 shadow-blue-500/20" />
        <StatWidget title="Clientes" value={clients.length.toLocaleString()} subValue="Cartera total" icon={Users} gradient="bg-gradient-to-br from-purple-500 to-indigo-800" borderShadow="border-indigo-950 shadow-purple-500/20" />
        <StatWidget title="Rentabilidad Mes" value={`$${fN(totalProfitMes)}`} subValue="Ganancia Estimada" icon={DollarSign} gradient="bg-gradient-to-br from-amber-500 to-orange-700" borderShadow="border-orange-900 shadow-amber-500/20" />
      </div>

      <div className="premium-card p-6 lg:p-10 bg-white shadow-2xl border border-black/5">
        <div className="flex items-center gap-4 mb-8"><div className="p-3 bg-emerald-50 rounded-2xl text-emerald-600 shadow-sm"><Calendar size={24} /></div><div><h3 className="font-black text-slate-800 uppercase tracking-[0.2em]">Actividad Mensual</h3><p className="text-[8px] font-black text-emerald-600 uppercase tracking-widest">Visualización de Ventas (Solo Inventario)</p></div></div>
        <div className="h-[450px] lg:h-[600px] w-full overflow-x-auto scrollbar-hide">
          <div style={{ minWidth: '900px', height: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={profitChartData} margin={{ top: 20, right: 10, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{fontSize: 10, fontWeight: 900, fill: '#94a3b8'}} />
                <YAxis hide={true} />
                <Tooltip shared={false} content={<CustomDailyTooltip />} cursor={{ fill: 'rgba(0,0,0,0.02)', radius: 24 }} />
                {registeredDays.map((d) => (
                  <Bar key={`d${d}`} dataKey={`d${d}`} stackId="a" fill={DAY_PALETTE[d % DAY_PALETTE.length]} barSize={45} radius={[6, 6, 0, 0]}>
                    <LabelList dataKey={`d${d}`} content={({x, y, width, height, value}: any) => (value !== 0 && height > 16 ? (<text x={x + width/2} y={y + height/2} fill="#fff" textAnchor="middle" dominantBaseline="middle" style={{fontSize: 9, fontWeight: 900}}>{String(d).padStart(2,'0')}</text>) : null)} />
                  </Bar>
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        <div className="premium-card p-6 lg:p-10 bg-white shadow-xl border border-black/5">
          <SectionHeader title="Rentabilidad Producto" icon={Target} color="orange" />
          <div className="h-[380px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={articleStats.profitData} cx="50%" cy="50%" innerRadius="30%" outerRadius="65%" dataKey="value" stroke="none" label={({name, percent}) => `${name.split(' ')[0]} (${(percent * 100).toFixed(0)}%)`}>
                  {articleStats.profitData.map((_, i) => <Cell key={`c-${i}`} fill={DAY_PALETTE[i % DAY_PALETTE.length]} />)}
                </Pie>
                <Tooltip formatter={(val: any) => `$ ${fN(val)}`} />
                <Legend verticalAlign="bottom" wrapperStyle={{fontSize: 8, fontWeight: 900}} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="premium-card p-6 lg:p-10 bg-white shadow-xl border border-black/5">
          <SectionHeader title="Volumen de Ventas" icon={Package} color="indigo" />
          <div className="h-[380px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={articleStats.volumeData} cx="50%" cy="50%" outerRadius="70%" dataKey="value" stroke="none" label={({name, value}) => `${name.split(' ')[0]}: ${value}`}>
                  {articleStats.volumeData.map((_, i) => <Cell key={`v-${i}`} fill={PROVIDER_COLORS[i % PROVIDER_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(val: any) => `${Number(val).toLocaleString()} Unid.`} />
                <Legend verticalAlign="bottom" wrapperStyle={{fontSize: 8, fontWeight: 900}} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="premium-card p-6 lg:p-10 bg-white shadow-xl border border-black/5">
          <SectionHeader title="Compras Proveedor" icon={Truck} color="blue" />
          <div className="h-[380px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={providerStats} cx="50%" cy="50%" innerRadius="40%" outerRadius="70%" dataKey="value" stroke="none" label={({name, percent}) => `${name.split(' ')[0]} (${(percent * 100).toFixed(0)}%)`}>
                  {providerStats.map((_, i) => <Cell key={`p-${i}`} fill={PROVIDER_COLORS[i % PROVIDER_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(val: any) => `$ ${fN(val)}`} />
                <Legend verticalAlign="bottom" wrapperStyle={{fontSize: 8, fontWeight: 900}} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default memo(StatisticsView);