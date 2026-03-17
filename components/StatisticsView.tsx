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

// Helper para obtener fecha actual en Argentina (Evita el salto de día a la noche)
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
      <h3 className="text-xl sm:text-2xl font-black text-white tracking-tighter truncate drop-shadow-md">
        {value}
      </h3>
      {subValue && (
        <p className="text-[9px] font-bold text-white/60 uppercase mt-1 tracking-tighter">
          {subValue}
        </p>
      )}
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
      <h3 className="font-black text-slate-800 text-sm sm:text-base uppercase tracking-[0.2em]">{title}</h3>
      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Análisis de rendimiento institucional</p>
    </div>
  </div>
);

const CustomDailyTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const item = payload[0];
    const dataKey = item.dataKey;
    
    if (!dataKey || !dataKey.startsWith('d')) return null;

    const dayNum = dataKey.replace('d', '').padStart(2, '0');
    const value = Number(item.value);
    const color = item.color || item.fill;

    return (
      <div className="bg-slate-950/95 backdrop-blur-xl p-6 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-white/10 flex flex-col items-center gap-4 animate-m3-fade-in min-w-[220px]">
        <div className="flex flex-col items-center gap-2">
            <div 
              className="w-16 h-16 rounded-[1.5rem] flex items-center justify-center shadow-2xl border-2 border-white/20 mb-2"
              style={{ backgroundColor: color }}
            >
              <span className="text-2xl font-black text-white drop-shadow-md">{dayNum}</span>
            </div>
            <div className="text-center">
              <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-emerald-500/80 mb-1">{label}</h4>
              <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Rentabilidad del día</p>
            </div>
        </div>

        <div className="w-full h-px bg-white/5 my-1" />

        <div className="text-center flex flex-col items-center">
           <span className={`text-3xl font-black tracking-tighter ${value >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {value >= 0 ? '+' : ''} ${value.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
           </span>
           <div className="mt-2 px-4 py-1.5 bg-white/5 rounded-full border border-white/5 flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${value >= 0 ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'}`} />
              <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Balance Final</span>
           </div>
        </div>
      </div>
    );
  }
  return null;
};

const StatisticsView: React.FC<any> = ({ clients = [], articles = [], budgets = [], orders = [], providers = [] }) => {
  const monthNames = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
  
  // Usar fecha de Argentina para determinar el mes actual
  const argToday = getArgentinaDateStr();
  const currentMonthStr = argToday.slice(0, 7);

  const { profitChartData, registeredDays, totalVentasMes, totalVentasCostoMes, totalComprasMes } = useMemo(() => {
    const months = Array(12).fill(0).map((_, i) => ({ 
      name: monthNames[i], 
      total: 0, 
      ...Object.fromEntries(Array.from({length: 31}, (_, d) => [`d${d+1}`, 0])) 
    }));
    const activeDaysSet = new Set<number>();
    let vAcc = 0;
    let vCostAcc = 0;
    let cAcc = 0;

    const safeBudgets = Array.isArray(budgets) ? budgets : [];
    const safeArticles = Array.isArray(articles) ? articles : [];
    const safeOrders = Array.isArray(orders) ? orders : [];

    // 1. Cálculo de Rentabilidad y Ventas (Mes Actual) - EXCLUYENDO MANUALES
    safeBudgets.forEach(b => {
      if (b.estado === 'Anulado' || !b.fecha) return;
      const parts = b.fecha.split('-');
      const mIdx = parseInt(parts[1]) - 1;
      const dNum = parseInt(parts[2]);
      
      if (mIdx >= 0 && mIdx < 12) {
        let budgetProductRevenue = 0;
        let budgetProductCost = 0;
        const items = Array.isArray(b.items) ? b.items : (typeof b.items === 'string' ? JSON.parse(b.items) : []);
        
        items.forEach((it: any) => {
          // SOLO SUMAR SI TIENE articleId (PRODUCTO REAL)
          if (it.articleId) {
            const art = safeArticles.find((a: any) => String(a.id) === String(it.articleId));
            const itemRevenue = Number(it.totalLinea || 0);
            const itemCost = (Number(it.cantidad || 0) * Number(art?.costo || 0));
            
            budgetProductRevenue += itemRevenue;
            budgetProductCost += itemCost;
          }
        });

        // Aplicar descuento global del presupuesto proporcionalmente a los productos
        const globalDiscFactor = 1 - (Number(b.descuento_global || 0) / 100);
        const finalRevenue = budgetProductRevenue * globalDiscFactor;
        const finalCost = budgetProductCost;

        const profit = Math.round(finalRevenue - finalCost);
        months[mIdx][`d${dNum}`] += profit;
        months[mIdx].total += profit;
        if (profit !== 0) activeDaysSet.add(dNum);
        
        if (b.fecha.startsWith(currentMonthStr)) {
          vAcc += finalRevenue;
          vCostAcc += finalCost;
        }
      }
    });

    // 2. Cálculo de Compras (Mes Actual) - EXCLUYENDO MANUALES
    safeOrders.forEach(o => {
      if (o.estado === 'Anulado' || !o.fecha || !o.fecha.startsWith(currentMonthStr)) return;
      
      let orderProductTotal = 0;
      const items = Array.isArray(o.items) ? o.items : (typeof o.items === 'string' ? JSON.parse(o.items) : []);
      
      items.forEach((it: any) => {
        // SOLO SUMAR SI TIENE articleId (PRODUCTO REAL)
        if (it.articleId) {
          orderProductTotal += Number(it.total_costo || it.totalLinea || 0);
        }
      });

      cAcc += orderProductTotal;
    });

    return { 
      profitChartData: months, 
      registeredDays: Array.from(activeDaysSet).sort((a,b) => a-b), 
      totalVentasMes: vAcc,
      totalVentasCostoMes: vCostAcc,
      totalComprasMes: cAcc
    };
  }, [budgets, articles, orders, currentMonthStr]);

  const articleStats = useMemo(() => {
    const profitMap = new Map();
    const volumeMap = new Map();
    const safeBudgets = Array.isArray(budgets) ? budgets : [];
    const safeArticles = Array.isArray(articles) ? articles : [];

    safeBudgets.filter(b => b.estado !== 'Anulado').forEach(b => {
      const items = Array.isArray(b.items) ? b.items : (typeof b.items === 'string' ? JSON.parse(b.items) : []);
      const globalDiscFactor = 1 - (Number(b.descuento_global || 0) / 100);

      items.forEach((it: any) => {
        if (!it.articleId) return;

        const art = safeArticles.find((a: any) => String(a.id) === String(it.articleId));
        const desc = it.descripcion?.toUpperCase() || 'SIN NOMBRE';
        const qty = Number(it.cantidad || 0);
        
        // Aplicamos el descuento global a la rentabilidad por producto
        const itemRevenueNet = Number(it.precioUnitario || 0) * globalDiscFactor;
        const gain = (itemRevenueNet - Number(art?.costo || 0)) * qty;
        
        profitMap.set(desc, (profitMap.get(desc) || 0) + gain);
        volumeMap.set(desc, (volumeMap.get(desc) || 0) + qty);
      });
    });
    const profitData = Array.from(profitMap.entries()).map(([name, value]) => ({ name, value: Math.max(0, value) })).sort((a,b) => b.value - a.value).slice(0, 8);
    const volumeData = Array.from(volumeMap.entries()).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value).slice(0, 8);
    return { profitData, volumeData };
  }, [budgets, articles]);

  const providerStats = useMemo(() => {
    const map = new Map();
    const safeOrders = Array.isArray(orders) ? orders : [];
    
    safeOrders.filter(o => o.estado !== 'Anulado' && o.fecha && o.fecha.startsWith(currentMonthStr)).forEach(o => {
      const prov = o.proveedor || 'S/D';
      const items = Array.isArray(o.items) ? o.items : (typeof o.items === 'string' ? JSON.parse(o.items) : []);
      
      let effectiveTotal = 0;
      items.forEach((it: any) => {
        if (it.articleId) {
          effectiveTotal += Number(it.total_costo || it.totalLinea || 0);
        }
      });

      if (effectiveTotal > 0) {
        map.set(prov, (map.get(prov) || 0) + effectiveTotal);
      }
    });

    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
  }, [orders, currentMonthStr]);

  return (
    <div className="space-y-8 animate-m3-sheet max-w-7xl mx-auto px-1 sm:px-4 pb-32">
      
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatWidget 
          title="Ventas Mes (Ingresos)" 
          value={`$${totalVentasMes.toLocaleString('es-AR', { minimumFractionDigits: 2 })}`} 
          subValue={`Costo Mercadería: $${totalVentasCostoMes.toLocaleString('es-AR', { minimumFractionDigits: 2 })}`}
          icon={TrendingUp} 
          gradient="bg-gradient-to-br from-emerald-500 to-teal-700" 
          borderShadow="border-teal-900 shadow-emerald-500/20"
        />
        <StatWidget 
          title="Compras Mes (Inversión)" 
          value={`$${totalComprasMes.toLocaleString('es-AR', { minimumFractionDigits: 2 })}`} 
          subValue="Total Pedidos Proveedor"
          icon={ShoppingBag} 
          gradient="bg-gradient-to-br from-blue-500 to-indigo-700" 
          borderShadow="border-indigo-900 shadow-blue-500/20"
        />
        <StatWidget 
          title="Rentabilidad Bruta" 
          value={`$${(totalVentasMes - totalVentasCostoMes).toLocaleString('es-AR', { minimumFractionDigits: 2 })}`} 
          subValue={`Margen: ${totalVentasMes > 0 ? ((totalVentasMes - totalVentasCostoMes) / totalVentasMes * 100).toFixed(1) : 0}%`}
          icon={BarChart2} 
          gradient="bg-gradient-to-br from-purple-500 to-indigo-800" 
          borderShadow="border-indigo-950 shadow-purple-500/20"
        />
        <StatWidget 
          title="Stock Valorizado" 
          value={`$${articles.reduce((acc: number, a: any) => acc + (Number(a.unidades || 0) * Number(a.costo || 0)), 0).toLocaleString('es-AR', { minimumFractionDigits: 2 })}`} 
          subValue={`${articles.length} Artículos Activos`}
          icon={Box} 
          gradient="bg-gradient-to-br from-slate-600 to-slate-800" 
          borderShadow="border-slate-950 shadow-slate-500/20"
        />
      </div>

      <div className="premium-card p-6 lg:p-10 bg-white shadow-2xl border border-black/5">
        <SectionHeader title="Balance Anual de Rentabilidad (Sin Manuales)" icon={Calendar} />
        <div className="h-[450px] lg:h-[600px] w-full overflow-x-auto scrollbar-hide">
          <div style={{ minWidth: '900px', height: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart 
                data={profitChartData} 
                margin={{ top: 60, right: 10, left: 0, bottom: 20 }} 
                barGap="-100%"
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{fontSize: 10, fontWeight: 900, fill: '#94a3b8'}} 
                />
                <YAxis hide={true} />
                <Tooltip 
                  shared={false}
                  content={<CustomDailyTooltip />} 
                  cursor={{ fill: 'rgba(0,0,0,0.02)', radius: 24 }}
                  wrapperStyle={{ pointerEvents: 'none', zIndex: 1000 }}
                />
                {registeredDays.map((d) => (
                  <Bar 
                    key={`d${d}`} 
                    dataKey={`d${d}`} 
                    stackId="a" 
                    fill={DAY_PALETTE[d % DAY_PALETTE.length]} 
                    barSize={45} 
                    isAnimationActive={true}
                  >
                    <LabelList 
                      dataKey={`d${d}`} 
                      content={({x, y, width, height, value}: any) => (
                        value > 0 && height > 16 ? (
                          <text x={x + width/2} y={y + height/2} fill="#fff" textAnchor="middle" dominantBaseline="middle" style={{fontSize: 9, fontWeight: 900}}>{String(d).padStart(2,'0')}</text>
                        ) : null
                      )} 
                    />
                  </Bar>
                ))}
                <Bar 
                  dataKey="total" 
                  fill="transparent" 
                  barSize={45} 
                  isAnimationActive={true}
                >
                   <LabelList 
                    dataKey="total" 
                    position="top" 
                    content={({x, y, width, value}: any) => (
                      value > 0 ? (
                        <text x={x + width/2} y={y - 15} fill="#064e3b" textAnchor="middle" style={{fontSize: 11, fontWeight: 950}}>${value.toLocaleString()}</text>
                      ) : null
                    )} 
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        <div className="premium-card p-6 lg:p-10 bg-white shadow-xl border border-black/5">
          <SectionHeader title="Rentabilidad por Producto" icon={Target} color="orange" />
          <div className="h-[380px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={articleStats.profitData} cx="50%" cy="50%" innerRadius="30%" outerRadius="65%" dataKey="value" stroke="none" isAnimationActive={true} label={({name, percent}) => `${name.split(' ')[0]} (${(percent * 100).toFixed(0)}%)`}>
                  {articleStats.profitData.map((_, i) => <Cell key={`c-${i}`} fill={DAY_PALETTE[i % DAY_PALETTE.length]} />)}
                </Pie>
                <Tooltip formatter={(val: any) => `$${val.toLocaleString()}`} isAnimationActive={true} />
                <Legend verticalAlign="bottom" wrapperStyle={{fontSize: 8, fontWeight: 900, textTransform: 'uppercase', paddingTop: 20}} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="premium-card p-6 lg:p-10 bg-white shadow-xl border border-black/5">
          <SectionHeader title="Top Ventas por Volumen" icon={Package} color="indigo" />
          <div className="h-[380px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={articleStats.volumeData} cx="50%" cy="50%" outerRadius="70%" dataKey="value" stroke="none" isAnimationActive={true} label={({name, value}) => `${name.split(' ')[0]}: ${value}`}>
                  {articleStats.volumeData.map((_, i) => <Cell key={`v-${i}`} fill={PROVIDER_COLORS[i % PROVIDER_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(val: any) => `${val} Unid.`} isAnimationActive={true} />
                <Legend verticalAlign="bottom" wrapperStyle={{fontSize: 8, fontWeight: 900, textTransform: 'uppercase', paddingTop: 20}} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="premium-card p-6 lg:p-10 bg-white shadow-xl border border-black/5">
          <SectionHeader title={`Compras por Proveedor (${monthNames[new Date().getMonth()]})`} icon={Truck} color="blue" />
          <div className="h-[380px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={providerStats} cx="50%" cy="50%" innerRadius="40%" outerRadius="70%" dataKey="value" stroke="none" isAnimationActive={true} label={({name, percent}) => `${name.split(' ')[0]} (${(percent * 100).toFixed(0)}%)`}>
                  {providerStats.map((_, i) => <Cell key={`p-${i}`} fill={PROVIDER_COLORS[i % PROVIDER_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(val: any) => `$${val.toLocaleString()}`} isAnimationActive={true} />
                <Legend verticalAlign="bottom" wrapperStyle={{fontSize: 8, fontWeight: 900, textTransform: 'uppercase', paddingTop: 20}} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default memo(StatisticsView);