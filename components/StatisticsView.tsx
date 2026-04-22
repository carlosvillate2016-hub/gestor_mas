import React, { useMemo, memo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, LabelList
} from 'recharts';
import { 
  Users, Truck, TrendingUp, ShoppingBag, 
  Target, Package, DollarSign, Calendar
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

const isRealInventoryItem = (it: any) => {
  const desc = String(it.descripcion || '').toUpperCase();
  if (desc.includes('SALDO') || desc.includes('ANTERIOR') || desc.includes('S.A.') || desc.includes('S/A')) return false;
  const id = it.articleId || it.id;
  return id && id !== 'null' && id !== '' && !isNaN(Number(id)) && Number(id) > 0;
};

const StatWidget = memo(({ title, value, subValue, subLabel, icon: Icon, gradient, borderShadow }: any) => (
  <div className={`p-6 rounded-[2.5rem] flex flex-col items-center justify-center text-center min-h-[180px] relative overflow-hidden transition-all hover:scale-[1.02] border-b-4 ${gradient} ${borderShadow} shadow-xl group`}>
    <div className="absolute inset-0 bg-gradient-to-tr from-white/10 to-transparent pointer-events-none" />
    <div className="z-10 mb-4">
      <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center shadow-lg border border-white/30 group-hover:rotate-12 transition-transform duration-300 mx-auto">
        <Icon size={24} className="text-white" />
      </div>
    </div>
    <div className="z-10 w-full">
      <p className="text-[10px] font-black text-white/70 uppercase tracking-widest mb-1">{title}</p>
      <h3 className="text-xl sm:text-2xl font-black text-white tracking-tighter truncate drop-shadow-md">{value}</h3>
      {subValue !== undefined && (
        <div className="mt-2 pt-2 border-t border-white/10 w-full">
          <p className="text-[8px] font-black text-white/50 uppercase tracking-widest">{subLabel}</p>
          <p className="text-xs font-bold text-white/80 tracking-tight">{subValue}</p>
        </div>
      )}
    </div>
    <Icon size={80} className="absolute -right-4 -bottom-4 opacity-5 text-white transform rotate-12" />
  </div>
));

const CustomDailyTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const realData = payload.find((p: any) => p.payload[`${p.dataKey}_real`] !== undefined);
    if (!realData) return null;
    const dayNum = realData.dataKey.replace('d', '');
    const realValue = realData.payload[`${realData.dataKey}_real`];
    return (
      <div className="bg-white p-4 rounded-2xl shadow-2xl border border-black/5 flex flex-col items-center gap-2 animate-m3-sheet">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-black text-sm shadow-lg" style={{ backgroundColor: realData.color || realData.fill }}>{dayNum}</div>
        <div className="text-center">
            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ganancia Real</p>
            <p className="text-sm font-black text-slate-800">$ {fN(Number(realValue))}</p>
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
  
  const todayDate = new Date(argToday + 'T12:00:00');
  const prevMonthDate = new Date(todayDate.getFullYear(), todayDate.getMonth() - 1, 1);
  const prevMonthStr = prevMonthDate.toISOString().slice(0, 7);
  const currentMonthName = monthNames[todayDate.getMonth()];
  const prevMonthName = monthNames[prevMonthDate.getMonth()];

  const { 
    profitChartData, 
    totalVentasMes, totalVentasMesAnterior, 
    totalComprasMes, totalComprasMesAnterior, 
    totalDevolucionesMes, totalDevolucionesMesAnterior,
    totalDeudaAnteriorMes, totalDeudaAnteriorMesAnterior,
    totalProfitMes, totalProfitMesAnterior 
  } = useMemo(() => {
    const months = Array(12).fill(0).map((_, i) => ({ 
      name: monthNames[i], 
      monthProfit: 0, 
      ...Object.fromEntries(Array.from({length: 31}, (_, d) => [`d${d+1}`, 0])),
      ...Object.fromEntries(Array.from({length: 31}, (_, d) => [`d${d+1}_real`, 0]))
    }));
    
    let vAcc = 0, vPrevAcc = 0, cAcc = 0, cPrevAcc = 0;
    let devAcc = 0, devPrevAcc = 0, deudaAcc = 0, deudaPrevAcc = 0;

    // VENTAS: Calcular total de ventas (excluyendo SALDO/ANTERIOR y DEVOLUCIONES)
    // Además se acumulan por separado DEVOLUCIONES y DEUDA ANTERIOR para el cálculo de rentabilidad.
    budgets.forEach(b => {
      if (b.estado === 'Anulado' || b.estado === 'Saldo Pasado' || !b.fecha) return;
      
      const parts = b.fecha.split('-');
      const mIdx = parseInt(parts[1]) - 1;
      const dNum = parseInt(parts[2]);
      
      if (mIdx >= 0 && mIdx < 12) {
        const items = Array.isArray(b.items) ? b.items : (typeof b.items === 'string' ? JSON.parse(b.items) : []);
        const discountFactor = 1 - (Number(b.descuento_global || 0) / 100);
        
        let dailyVentas = 0;
        let dailyDevoluciones = 0;
        let dailyDeudaAnterior = 0;
        items.forEach((it: any) => {
          const desc = String(it.descripcion || '').toUpperCase();
          const itemTotal = (Number(it.totalLinea) || (Number(it.cantidad || 0) * Number(it.precioUnitario || 0)));
          const subtotalItem = itemTotal * discountFactor;
          const isSaldoAnterior = desc.includes('SALDO') || desc.includes('ANTERIOR') || desc.includes('S.A.') || desc.includes('S/A');
          const isDevolucion = desc.includes('DEVOLUCION') || Number(it.cantidad || 0) < 0;

          if (isSaldoAnterior) {
            dailyDeudaAnterior += Math.abs(subtotalItem);
            return;
          }
          if (isDevolucion) {
            dailyDevoluciones += Math.abs(subtotalItem);
            return;
          }
          dailyVentas += subtotalItem;
        });

        const dailyProfit = dailyVentas - dailyDevoluciones - dailyDeudaAnterior;
        months[mIdx][`d${dNum}_real`] += dailyProfit;
        months[mIdx].monthProfit += dailyProfit;
        
        if (b.fecha.startsWith(currentMonthStr)) {
          vAcc += dailyVentas;
          devAcc += dailyDevoluciones;
          deudaAcc += dailyDeudaAnterior;
        } else if (b.fecha.startsWith(prevMonthStr)) {
          vPrevAcc += dailyVentas;
          devPrevAcc += dailyDevoluciones;
          deudaPrevAcc += dailyDeudaAnterior;
        }
      }
    });

    // COMPRAS: Restar total de compras (excluyendo SALDO/ANTERIOR)
    orders.forEach(o => {
      if (o.estado === 'Anulado' || o.estado === 'Saldo Pasado' || !o.fecha) return;
      
      const parts = o.fecha.split('-');
      const mIdx = parseInt(parts[1]) - 1;
      const dNum = parseInt(parts[2]);
      
      let orderTotal = 0;
      const items = Array.isArray(o.items) ? o.items : (typeof o.items === 'string' ? JSON.parse(o.items) : []);
      items.forEach((it: any) => {
        const desc = String(it.descripcion || '').toUpperCase();
        if (desc.includes('SALDO') || desc.includes('ANTERIOR') || desc.includes('S.A.') || desc.includes('S/A')) return;
        orderTotal += Number(it.total_costo || it.totalLinea || 0);
      });
      
      // Restar compras del gráfico de rentabilidad diaria
      if (mIdx >= 0 && mIdx < 12) {
        months[mIdx][`d${dNum}_real`] -= orderTotal;
        months[mIdx].monthProfit -= orderTotal;
      }
      
      if (o.fecha.startsWith(currentMonthStr)) {
        cAcc += orderTotal;
      } else if (o.fecha.startsWith(prevMonthStr)) {
        cPrevAcc += orderTotal;
      }
    });

    // RENTABILIDAD = VENTAS - COMPRAS - DEVOLUCIONES - DEUDA ANTERIOR
    const pAcc = vAcc - cAcc - devAcc - deudaAcc;
    const pPrevAcc = vPrevAcc - cPrevAcc - devPrevAcc - deudaPrevAcc;

    months.forEach(m => {
      for (let d = 1; d <= 31; d++) {
        const real = m[`d${d}_real`];
        m[`d${d}`] = real !== 0 ? 10 + Math.log10(Math.abs(real) + 1) : 0;
      }
    });

    return { 
      profitChartData: months, 
      totalVentasMes: vAcc, totalVentasMesAnterior: vPrevAcc,
      totalComprasMes: cAcc, totalComprasMesAnterior: cPrevAcc,
      totalDevolucionesMes: devAcc, totalDevolucionesMesAnterior: devPrevAcc,
      totalDeudaAnteriorMes: deudaAcc, totalDeudaAnteriorMesAnterior: deudaPrevAcc,
      totalProfitMes: pAcc, totalProfitMesAnterior: pPrevAcc
    };
  }, [budgets, articles, orders, currentMonthStr, prevMonthStr]);

  const articleStats = useMemo(() => {
    const pMap = new Map(), vMap = new Map(), cMap = new Map();
    budgets.filter(b => b.estado !== 'Anulado' && b.estado !== 'Saldo Pasado').forEach(b => {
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
    orders.filter(o => o.estado !== 'Anulado' && o.estado !== 'Saldo Pasado').forEach(o => {
      const prov = (o.proveedor || 'S/D').toUpperCase();
      const items = Array.isArray(o.items) ? o.items : (typeof o.items === 'string' ? JSON.parse(o.items) : []);
      let provTotal = 0;
      items.forEach((it: any) => {
        if (String(it.descripcion || '').toUpperCase().includes('SALDO')) return;
        provTotal += Number(it.total_costo || it.totalLinea || 0);
      });
      cMap.set(prov, (cMap.get(prov) || 0) + provTotal);
    });
    return { 
      profitData: Array.from(pMap.entries()).map(([name, value]) => ({ name, value: Math.max(0, value) })).sort((a,b) => b.value - a.value).slice(0, 8),
      volumeData: Array.from(vMap.entries()).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value).slice(0, 8),
      providerPurchaseData: Array.from(cMap.entries()).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value).slice(0, 8)
    };
  }, [budgets, articles, orders]);

  return (
    <div className="space-y-8 animate-m3-sheet max-w-7xl mx-auto px-1 sm:px-4 pb-32">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatWidget title={`Ventas ${currentMonthName}`} value={`$${fN(totalVentasMes)}`} subLabel={`Anterior (${prevMonthName})`} subValue={`$${fN(totalVentasMesAnterior)}`} icon={TrendingUp} gradient="bg-gradient-to-br from-emerald-500 to-teal-700" borderShadow="border-teal-900 shadow-emerald-500/20" />
        <StatWidget title={`Compras ${currentMonthName}`} value={`$${fN(totalComprasMes)}`} subLabel={`Anterior (${prevMonthName})`} subValue={`$${fN(totalComprasMesAnterior)}`} icon={ShoppingBag} gradient="bg-gradient-to-br from-blue-500 to-indigo-700" borderShadow="border-indigo-950 shadow-blue-500/20" />
        <StatWidget title="Clientes" value={clients.length.toLocaleString()} icon={Users} gradient="bg-gradient-to-br from-purple-500 to-indigo-800" borderShadow="border-indigo-950 shadow-purple-500/20" />
        <StatWidget title={`Rentabilidad ${currentMonthName}`} value={`$${fN(totalProfitMes)}`} subLabel={`Anterior (${prevMonthName})`} subValue={`$${fN(totalProfitMesAnterior)}`} icon={DollarSign} gradient="bg-gradient-to-br from-amber-500 to-orange-700" borderShadow="border-orange-900 shadow-amber-500/20" />
      </div>

      <div className="premium-card p-6 lg:p-10 bg-white shadow-2xl border border-black/5">
        <div className="flex items-center gap-4 mb-8">
            <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-600 shadow-sm"><Calendar size={24} /></div>
            <div>
                <h3 className="font-black text-slate-800 uppercase tracking-[0.2em]">Balance de Rentabilidad Diaria</h3>
                <p className="text-[8px] font-black text-emerald-600 uppercase tracking-widest">Visualización Proporcional por Día (Día 1 en la base)</p>
            </div>
        </div>
        <div className="h-[450px] lg:h-[600px] w-full overflow-x-auto scrollbar-hide">
          <div style={{ minWidth: '900px', height: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={profitChartData} margin={{ top: 20, right: 10, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{fontSize: 10, fontWeight: 900, fill: '#94a3b8'}} axisLine={false} tickLine={false} dy={10} />
                <YAxis hide={true} domain={[0, 'auto']} />
                <Tooltip shared={false} content={<CustomDailyTooltip />} cursor={{ fill: 'rgba(0,0,0,0.02)' }} />
                {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                  <Bar key={`d${d}`} dataKey={`d${d}`} stackId="a" fill={DAY_PALETTE[(d - 1) % DAY_PALETTE.length]} barSize={65}>
                    <LabelList dataKey={`d${d}`} content={(props: any) => {
                        const { x, y, width, height, value } = props;
                        if (!value || value < 1) return null; 
                        return (<text x={x + width/2} y={y + height/2} fill="white" textAnchor="middle" dominantBaseline="middle" style={{fontSize: 10, fontWeight: 900}}>{d}</text>);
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
                  {articleStats.profitData.map((_, i) => <Cell key={`p-${i}`} fill={DAY_PALETTE[i % DAY_PALETTE.length]} />)}
                </Pie>
                <Tooltip formatter={(v:any) => `$ ${fN(v)}`} />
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
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="premium-card p-6 lg:p-10 bg-white shadow-xl border border-black/5">
          <div className="flex items-center gap-3 mb-6"><Truck className="text-blue-500" size={20} /><h4 className="font-black text-xs uppercase tracking-widest">Top Compras ($)</h4></div>
          <div className="h-[380px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={articleStats.providerPurchaseData} cx="50%" cy="50%" innerRadius="40%" outerRadius="70%" dataKey="value" stroke="none" label={({name, percent}) => `${name}: ${(percent * 100).toFixed(0)}%`}>
                  {articleStats.providerPurchaseData.map((_, i) => <Cell key={`c-${i}`} fill={PROVIDER_COLORS[i % PROVIDER_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v:any) => `$ ${fN(v)}`} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default memo(StatisticsView);
