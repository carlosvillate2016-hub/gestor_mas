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

/**
 * FILTRO DE INVENTARIO ESTRICTO
 * 1. Debe tener un ID numérico de catálogo (> 0)
 * 2. NO debe ser manual (ID null o string vacío)
 * 3. AHORA PERMITE NEGATIVOS (Devoluciones) para el cálculo de balance
 */
const isRealInventoryItem = (it: any) => {
  const id = it.articleId || it.id;
  return id && id !== 'null' && id !== '' && !isNaN(Number(id)) && Number(id) > 0;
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

const CustomDailyTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const item = payload[0];
    const dayNum = item.dataKey.replace('d', '');
    return (
      <div className="bg-white p-4 rounded-2xl shadow-2xl border border-black/5 flex flex-col items-center gap-2 animate-m3-sheet">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-black text-sm shadow-lg" style={{ backgroundColor: item.color || item.fill }}>{dayNum}</div>
        <div className="text-center">
            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Rentabilidad Neta (Inv)</p>
            <p className="text-sm font-black text-slate-800">$ {fN(Number(item.value))}</p>
        </div>
      </div>
    );
  }
  return null;
};

const StatisticsView: React.FC<any> = ({ clients = [], articles = [], budgets = [], orders = [], providers = [] }) => {
  const monthNames = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
  const argToday = getArgentinaDateStr();
  const currentMonthStr = argToday.slice(0, 7);

  const { profitChartData, registeredDays, totalVentasMes, totalComprasMes, totalProfitMes, lastActiveDay } = useMemo(() => {
    const months = Array(12).fill(0).map((_, i) => ({ 
      name: monthNames[i], 
      total: 0, 
      ...Object.fromEntries(Array.from({length: 31}, (_, d) => [`d${d+1}`, 0])) 
    }));
    
    const activeDaysSet = new Set<number>();
    let vAcc = 0; 
    let cAcc = 0;
    let maxDay = 0;

    // 1. CÁLCULO DE VENTAS (Incluyendo devoluciones negativas)
    budgets.forEach(b => {
      if (b.estado === 'Anulado' || !b.fecha) return;
      const parts = b.fecha.split('-');
      const mIdx = parseInt(parts[1]) - 1;
      const dNum = parseInt(parts[2]);
      
      if (mIdx >= 0 && mIdx < 12) {
        const items = Array.isArray(b.items) ? b.items : (typeof b.items === 'string' ? JSON.parse(b.items) : []);
        const discountFactor = 1 - (Number(b.descuento_global || 0) / 100);
        
        const ventaNetaInv = items.reduce((acc: number, it: any) => {
          if (!isRealInventoryItem(it)) return acc;
          return acc + (Number(it.totalLinea) || 0);
        }, 0) * discountFactor;

        months[mIdx][`d${dNum}`] += ventaNetaInv;
        if (Math.abs(ventaNetaInv) > 0) activeDaysSet.add(dNum);
        if (b.fecha.startsWith(currentMonthStr)) {
          vAcc += ventaNetaInv;
          if (dNum > maxDay) maxDay = dNum;
        }
      }
    });

    // 2. CÁLCULO DE COMPRAS (Incluyendo devoluciones negativas)
    orders.forEach(o => {
      if (o.estado === 'Anulado' || !o.fecha) return;
      const parts = o.fecha.split('-');
      const mIdx = parseInt(parts[1]) - 1;
      const dNum = parseInt(parts[2]);

      if (mIdx >= 0 && mIdx < 12) {
        const items = Array.isArray(o.items) ? o.items : (typeof o.items === 'string' ? JSON.parse(o.items) : []);
        
        const compraNetaInv = items.reduce((acc: number, it: any) => {
          if (!isRealInventoryItem(it)) return acc;
          return acc + (Number(it.total_costo) || Number(it.totalLinea) || 0);
        }, 0);

        months[mIdx][`d${dNum}`] -= compraNetaInv;
        if (Math.abs(compraNetaInv) > 0) activeDaysSet.add(dNum);
        if (o.fecha.startsWith(currentMonthStr)) {
          cAcc += compraNetaInv;
          if (dNum > maxDay) maxDay = dNum;
        }
      }
    });

    return { 
      profitChartData: months, 
      registeredDays: Array.from(activeDaysSet).sort((a,b) => a-b), 
      totalVentasMes: vAcc, 
      totalComprasMes: cAcc,
      totalProfitMes: vAcc - cAcc,
      lastActiveDay: maxDay
    };
  }, [budgets, orders, currentMonthStr]);

  const articleStats = useMemo(() => {
    const pMap = new Map(), vMap = new Map();
    budgets.filter(b => b.estado !== 'Anulado').forEach(b => {
      const items = Array.isArray(b.items) ? b.items : (typeof b.items === 'string' ? JSON.parse(b.items) : []);
      const discountFactor = 1 - (Number(b.descuento_global || 0) / 100);
      items.forEach((it: any) => {
        if (!isRealInventoryItem(it)) return;
        const art = articles.find((a: any) => String(a.id) === String(it.articleId));
        const unitSalePrice = Number(it.precioUnitario) * (1 - (Number(it.descuento || 0) / 100)) * discountFactor;
        const gain = (unitSalePrice - Number(art?.costo || 0)) * Number(it.cantidad);
        
        pMap.set(it.descripcion, (pMap.get(it.descripcion) || 0) + gain);
        vMap.set(it.descripcion, (vMap.get(it.descripcion) || 0) + Number(it.cantidad));
      });
    });
    return { 
      profitData: Array.from(pMap.entries()).map(([name, value]) => ({ name, value: Math.max(0, value) })).sort((a,b) => b.value - a.value).slice(0, 8),
      volumeData: Array.from(vMap.entries()).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value).slice(0, 8)
    };
  }, [budgets, articles]);

  return (
    <div className="space-y-8 animate-m3-sheet max-w-7xl mx-auto px-1 sm:px-4 pb-32">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatWidget title="Ventas Mes" value={`$${fN(totalVentasMes)}`} subValue="Incluye Devoluciones" icon={TrendingUp} gradient="bg-gradient-to-br from-emerald-500 to-teal-700" borderShadow="border-teal-900 shadow-emerald-500/20" />
        <StatWidget title="Compras Mes" value={`$${fN(totalComprasMes)}`} subValue="Incluye Devoluciones" icon={ShoppingBag} gradient="bg-gradient-to-br from-blue-500 to-indigo-700" borderShadow="border-indigo-950 shadow-blue-500/20" />
        <StatWidget title="Clientes" value={clients.length.toLocaleString()} subValue="Cartera total" icon={Users} gradient="bg-gradient-to-br from-purple-500 to-indigo-800" borderShadow="border-indigo-950 shadow-purple-500/20" />
        <StatWidget title="Rentabilidad Real" value={`$${fN(totalProfitMes)}`} subValue="Balance Neto (V-C)" icon={DollarSign} gradient="bg-gradient-to-br from-amber-500 to-orange-700" borderShadow="border-orange-900 shadow-amber-500/20" />
      </div>

      <div className="premium-card p-6 lg:p-10 bg-white shadow-2xl border border-black/5">
        <div className="flex items-center gap-4 mb-8">
            <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-600 shadow-sm"><Calendar size={24} /></div>
            <div>
                <h3 className="font-black text-slate-800 uppercase tracking-[0.2em]">Balance de Rentabilidad Diaria</h3>
                <p className="text-[8px] font-black text-emerald-600 uppercase tracking-widest">Fórmula: (Ventas Inv. Positivo - Desc.) - (Compras Inv. Positivo)</p>
            </div>
        </div>
        <div className="h-[450px] lg:h-[600px] w-full overflow-x-auto scrollbar-hide">
          <div style={{ minWidth: '900px', height: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={profitChartData} margin={{ top: 40, right: 10, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{fontSize: 10, fontWeight: 900, fill: '#94a3b8'}} />
                <YAxis hide={true} />
                <Tooltip shared={false} content={<CustomDailyTooltip />} cursor={{ fill: 'rgba(0,0,0,0.02)', radius: 24 }} />
                {registeredDays.map((d) => (
                  <Bar key={`d${d}`} dataKey={`d${d}`} stackId="a" fill={DAY_PALETTE[d % DAY_PALETTE.length]} barSize={45} radius={[6, 6, 0, 0]}>
                    <LabelList 
                      dataKey={`d${d}`} 
                      content={({x, y, width, height, value}: any) => {
                        const isLastDay = d === lastActiveDay;
                        const isCurrentMonth = String(currentMonthStr).includes(monthNames.indexOf(labelNames?.[0]) || ''); // Simplificado
                        
                        return (
                          <g>
                            {/* Número del día dentro de la barra */}
                            {value !== 0 && height > 16 && (
                              <text x={x + width/2} y={y + height/2} fill="#fff" textAnchor="middle" dominantBaseline="middle" style={{fontSize: 9, fontWeight: 900}}>{String(d).padStart(2,'0')}</text>
                            )}
                            
                            {/* TOTAL RENTABLE DEL MES (Solo sobre el último día) */}
                            {isLastDay && (
                              <g>
                                <rect x={x + width/2 - 60} y={y - 30} width={120} height={22} rx={11} fill="#1e293b" />
                                <text x={x + width/2} y={y - 15} fill="#fbbf24" textAnchor="middle" dominantBaseline="middle" style={{fontSize: 10, fontWeight: 900}}>
                                  $ {fN(totalProfitMes)}
                                </text>
                                <path d={`M ${x + width/2} ${y - 8} L ${x + width/2 - 4} ${y - 2} L ${x + width/2 + 4} ${y - 2} Z`} fill="#1e293b" />
                              </g>
                            )}
                          </g>
                        );
                      }} 
                    />
                  </Bar>
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        <div className="premium-card p-6 lg:p-10 bg-white shadow-xl border border-black/5">
          <div className="flex items-center gap-3 mb-6"><Target className="text-orange-500" size={20} /><h4 className="font-black text-xs uppercase tracking-widest">Rentabilidad / Producto</h4></div>
          <div className="h-[380px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={articleStats.profitData} cx="50%" cy="50%" innerRadius="30%" outerRadius="65%" dataKey="value" stroke="none" label={({name, percent}) => `${name.split(' ')[0]} (${(percent * 100).toFixed(0)}%)`}>
                  {articleStats.profitData.map((_, i) => <Cell key={`c-${i}`} fill={DAY_PALETTE[i % DAY_PALETTE.length]} />)}
                </Pie>
                <Tooltip formatter={(val: any) => `$ ${fN(val)}`} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="premium-card p-6 lg:p-10 bg-white shadow-xl border border-black/5">
          <div className="flex items-center gap-3 mb-6"><Package className="text-indigo-500" size={20} /><h4 className="font-black text-xs uppercase tracking-widest">Volumen Vendido</h4></div>
          <div className="h-[380px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={articleStats.volumeData} cx="50%" cy="50%" outerRadius="70%" dataKey="value" stroke="none" label={({name, value}) => `${name.split(' ')[0]}: ${value}`}>
                  {articleStats.volumeData.map((_, i) => <Cell key={`v-${i}`} fill={PROVIDER_COLORS[i % PROVIDER_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(val: any) => `${Number(val).toLocaleString()} Unid.`} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="premium-card p-6 lg:p-10 bg-white shadow-xl border border-black/5">
          <div className="flex items-center gap-3 mb-6"><Truck className="text-blue-500" size={20} /><h4 className="font-black text-xs uppercase tracking-widest">Compras a Proveedor</h4></div>
          <div className="h-[380px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={articleStats.volumeData} cx="50%" cy="50%" innerRadius="40%" outerRadius="70%" dataKey="value" stroke="none" label={({name, percent}) => `${name.split(' ')[0]} (${(percent * 100).toFixed(0)}%)`}>
                  {articleStats.volumeData.map((_, i) => <Cell key={`p-${i}`} fill={PROVIDER_COLORS[i % PROVIDER_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(val: any) => `$ ${fN(val)}`} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default memo(StatisticsView);