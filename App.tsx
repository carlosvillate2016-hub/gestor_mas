import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Sidebar from './components/Sidebar';
import BottomNav from './components/BottomNav';
import Dashboard from './components/Dashboard';
import StatisticsView from './components/StatisticsView';
import ClientForm from './components/ClientForm';
import ArticleForm from './components/ArticleForm';
import InvoiceFormSimple from './components/InvoiceFormSimple';
import SupplierOrderForm from './components/SupplierOrderForm';
import LoginForm from './components/LoginForm';
import ConfirmDialog from './components/ConfirmDialog';
import AgentForm from './components/AgentForm';
import TransporterForm from './components/TransporterForm';
import ProviderForm from './components/ProviderForm';
import UserForm from './components/UserForm';
import SettlementView from './components/SettlementView';
import SqlView from './components/SqlView';
import GenericTable from './components/GenericTable';
import AiAssistant from './components/AiAssistant';
import CompanyForm from './components/CompanyForm';
import CajaView from './components/CajaView';
import ClientFollowUpView from './components/ClientFollowUpView';
import { ViewState } from './types';
import { Menu, RefreshCw, Loader2, LogOut, Printer, User, X, Search } from 'lucide-react';
import { generateOrderPDF } from './lib/pdfGenerator';
import { generateSalesPDF } from './lib/salesPdfGenerator';

const API_URL = './api.php';

const getArgentinaDate = () => {
  return new Intl.DateTimeFormat('sv-SE', { 
    timeZone: 'America/Argentina/Buenos_Aires' 
  }).format(new Date());
};

const App: React.FC = () => {
  useEffect(() => {
    if (window.location.protocol === 'http:' && !window.location.hostname.includes('localhost')) {
      window.location.href = window.location.href.replace('http:', 'https:');
    }
  }, []);

  const [session, setSession] = useState<any>(null);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [currentView, setCurrentView] = useState<ViewState>(ViewState.PANEL);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [toasts, setToasts] = useState<any[]>([]);
  
  const [deleteConfirm, setDeleteConfirm] = useState<{
    isOpen: boolean;
    table: string;
    id: any;
    title: string;
    message: string;
  }>({
    isOpen: false, table: '', id: null, title: '', message: ''
  });
  
  const [selectedOrderDate, setSelectedOrderDate] = useState(getArgentinaDate());
  const [selectedVentaDate, setSelectedVentaDate] = useState(getArgentinaDate());
  const [ventaSearchTerm, setVentaSearchTerm] = useState("");
  
  const [selectedOrderIds, setSelectedOrderIds] = useState<any[]>([]);
  const [selectedBudgetIds, setSelectedBudgetIds] = useState<any[]>([]);

  const [data, setData] = useState<any>({ 
    agents: [], transporters: [], clients: [], providers: [], 
    articles: [], budgets: [], orders: [], users: [] 
  });

  const addToast = (message: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
  };

  const handleLogout = () => {
    localStorage.removeItem('gestor_mas_session');
    setSession(null);
  };

  const syncData = useCallback(async (targetTable?: string) => {
    if (!session || !session.admin_id) return;
    setIsSyncing(true);
    const tables = targetTable ? [targetTable] : ['agentes', 'transportistas', 'clientes', 'proveedores', 'articulos', 'presupuestos', 'pedidos', 'usuarios'];
    const map: any = { agentes: 'agents', transportistas: 'transporters', clientes: 'clients', proveedores: 'providers', articulos: 'articles', presupuestos: 'budgets', pedidos: 'orders', usuarios: 'users' };

    try {
      const results = await Promise.all(tables.map(async (t) => {
        const res = await fetch(`${API_URL}?action=fetch&table=${t}&admin_id=${session.admin_id}`);
        return await res.json();
      }));

      setData((prev: any) => {
        const next = { ...prev };
        tables.forEach((t, i) => { 
          if (map[t] && !results[i].error) {
            next[map[t]] = results[i]; 
          }
        });
        return next;
      });
    } catch (e: any) { 
      addToast("Error de conexión", "error");
    } finally { 
      setIsSyncing(false); 
    }
  }, [session]);

  useEffect(() => {
    const saved = localStorage.getItem('gestor_mas_session');
    if (saved) { try { const u = JSON.parse(saved); if (u?.admin_id) setSession(u); } catch (e) { localStorage.removeItem('gestor_mas_session'); } }
    setIsAuthChecking(false);
  }, []);

  useEffect(() => { if (session?.admin_id) syncData(); }, [session, syncData]);

  const syncOrdersWithBudget = async (budgetDate: string) => {
    if (!budgetDate || !session?.admin_id) return;
    try {
      const resBudgets = await fetch(`${API_URL}?action=fetch&table=presupuestos&admin_id=${session.admin_id}`);
      const allBudgets = await resBudgets.json();
      const resOrders = await fetch(`${API_URL}?action=fetch&table=pedidos&admin_id=${session.admin_id}`);
      const allOrders = await resOrders.json();
      
      if (!Array.isArray(allBudgets) || !Array.isArray(allOrders)) return;
      
      const dateBudgets = allBudgets.filter(b => b.fecha === budgetDate && b.estado !== 'Anulado');
      const providerItemsMap = new Map<string, any[]>();
      
      dateBudgets.forEach(b => {
        const items = Array.isArray(b.items) ? b.items : (typeof b.items === 'string' ? JSON.parse(b.items) : []);
        items.forEach((it: any) => {
          if (!it.articleId || Number(it.cantidad) < 0) return;
          const pName = (it.proveedor || 'S/D').trim().toUpperCase();
          if (['S/D', 'VARIOS', 'MANUAL', ''].includes(pName)) return;
          if (!providerItemsMap.has(pName)) providerItemsMap.set(pName, []);
          providerItemsMap.get(pName)?.push(it);
        });
      });

      const processedOrderIds = new Set<number>();
      const PRIORITY = ['CAMISETAS','CAMISETAS CIUDAD','BOSAS DE TELA','BOLSAS DE TELA','BANDAS ELASTICAS','ARRANQUES CHICOS','ARRANQUES GRUESOS','ARRANQUES FINOS','PAPELES','LAMINAS','FILM','ETIQUETA BALANZA','TICKET','RESIDUOS','CONSORCIO','FREEZER Y HOENO','FREEZER Y HORNO','ROLLOS OGAREÑOS','ROLLOS HOGAREÑOS','EXPANDIDO','ETIQUETA DE MOTEX','CINTAS','DESCARTABLE','GUANTES','POLIPROPILENO','RESMAS'];
      const normalize = (s: string) => String(s || '').toUpperCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

      for (const [pName, pItems] of Array.from(providerItemsMap.entries())) {
        const provider = data.providers.find((p: any) => (p.razon_social || "").trim().toUpperCase() === pName);
        if (!provider) continue;

        const consolidatedItems: any[] = [];
        pItems.forEach(it => {
          const existing = consolidatedItems.find(i => String(i.articleId) === String(it.articleId));
          if (existing) { 
            existing.cantidad += Number(it.cantidad || 0); 
            existing.bultos += Number(it.bultos || 0); 
          } else { 
            consolidatedItems.push({ ...it, cantidad: Number(it.cantidad || 0), bultos: Number(it.bultos || 0) }); 
          }
        });

        consolidatedItems.forEach(it => {
          const art = data.articles.find((a: any) => String(a.id) === String(it.articleId));
          it.precioUnitario = art ? Number(art.costo) : Number(it.precioUnitario || 0);
          it.totalLinea = Math.round(it.cantidad * it.precioUnitario * 100) / 100;
          it.isManual = false; // Estos vienen de la venta, no son manuales
        });

        const existingOrder = allOrders.find(o => o.fecha === budgetDate && (o.proveedor || "").trim().toUpperCase() === pName && o.estado !== 'Pagado');
        
        let manualItems: any[] = [];
        if (existingOrder) {
          const oldItems = Array.isArray(existingOrder.items) ? existingOrder.items : (typeof existingOrder.items === 'string' ? JSON.parse(existingOrder.items) : []);
          // PROTECCIÓN: Mantener ítems que son manuales o no tienen articleId
          manualItems = oldItems.filter((it: any) => !it.articleId || it.isManual);
        }
        
        // FILTRAR: Si un producto ya está en manualItems, NO usar la versión consolidada de la venta
        const autoItems = consolidatedItems.filter(cIt => !manualItems.some(mIt => String(mIt.articleId) === String(cIt.articleId)));
        
        let finalItems = [...manualItems, ...autoItems];
        
        finalItems.sort((a, b) => {
          const nA = normalize(a.descripcion); const nB = normalize(b.descripcion);
          const cA = normalize(a.categoria); const cB = normalize(b.categoria);
          if (nA.includes("SALDO ANTERIOR") && !nB.includes("SALDO ANTERIOR")) return -1;
          if (!nA.includes("SALDO ANTERIOR") && nB.includes("SALDO ANTERIOR")) return 1;
          const isEndA = nA.includes("DEVOLUCION") || nA.includes("ENTREGA");
          const isEndB = nB.includes("DEVOLUCION") || nB.includes("ENTREGA");
          if (isEndA && !isEndB) return 1;
          if (!isEndA && isEndB) return -1;
          const iA = PRIORITY.findIndex(p => normalize(p) === cA);
          const iB = PRIORITY.findIndex(p => normalize(p) === cB);
          if (iA !== -1 && iB !== -1) { if (iA !== iB) return iA - iB; return nA.localeCompare(nB, 'es', { numeric: true }); }
          if (iA !== -1) return -1; if (iB !== -1) return 1;
          return cA.localeCompare(cB) || nA.localeCompare(nB);
        });

        const orderTotal = finalItems.reduce((acc, i) => acc + (Number(i.totalLinea) || Number(i.total_costo) || 0), 0);
        const payload = { 
          id: existingOrder ? existingOrder.id : null, 
          proveedor: provider.razon_social, 
          proveedor_id: provider.id, 
          proveedor_telefono: provider.telefono || '', 
          proveedor_localidad: provider.localidad || '', 
          proveedor_direccion: provider.direccion || '', 
          fecha: budgetDate, 
          total: Math.round(orderTotal * 100) / 100, 
          estado: existingOrder ? existingOrder.estado : 'A Pagar', 
          items: finalItems 
        };

        const res = await fetch(`${API_URL}?action=save&table=pedidos&admin_id=${session.admin_id}`, { 
          method: 'POST', 
          headers: { 'Content-Type': 'application/json' }, 
          body: JSON.stringify(payload) 
        });
        const saved = await res.json();
        if (saved.last_id) processedOrderIds.add(Number(saved.last_id));
        else if (existingOrder) processedOrderIds.add(Number(existingOrder.id));
      }

      const ordersToDelete = allOrders.filter(o => o.fecha === budgetDate && o.estado !== 'Pagado' && !processedOrderIds.has(Number(o.id)));
      for (const o of ordersToDelete) { 
        await fetch(`${API_URL}?action=delete&table=pedidos&id=${o.id}&admin_id=${session.admin_id}`); 
      }
    } catch (e) { 
      console.error("Error consolidando pedidos:", e); 
    }
  };

  const handleSave = async (table: string, payload: any) => {
    if (!session?.admin_id) return;
    setIsSyncing(true);
    try {
      const finalPayload = { ...payload };
      if (table === 'presupuestos' && payload.presupuesto_id) finalPayload.id = payload.presupuesto_id;
      const oldDate = (table === 'presupuestos' && editingItem) ? editingItem.fecha : null;
      const newDate = (table === 'presupuestos') ? payload.fecha : null;
      const res = await fetch(`${API_URL}?action=save&table=${table}&admin_id=${session.admin_id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(finalPayload) });
      const result = await res.json();
      if (result.error) throw new Error(result.error);
      setIsCreating(false); setEditingItem(null); addToast("Operación exitosa");
      if (table === 'presupuestos') {
        if (oldDate && newDate && oldDate !== newDate) { await syncOrdersWithBudget(oldDate); await syncOrdersWithBudget(newDate); } 
        else { await syncOrdersWithBudget(newDate || payload.fecha); }
        syncData();
      } else { syncData(); }
      return result;
    } catch (e: any) { addToast(e.message, "error"); return { error: e.message }; } finally { setIsSyncing(false); }
  };

  const processDelete = async () => {
    const { table, id } = deleteConfirm;
    if (!session || !id) return;
    setIsSyncing(true); setDeleteConfirm(prev => ({ ...prev, isOpen: false }));
    try {
      let targetDate = null;
      if (table === 'presupuestos') { const budget = data.budgets.find((b: any) => String(b.presupuesto_id) === String(id)); if (budget) targetDate = budget.fecha; }
      await fetch(`${API_URL}?action=delete&table=${table}&id=${id}&admin_id=${session.admin_id}`);
      addToast("Registro eliminado");
      if (targetDate) await syncOrdersWithBudget(targetDate);
      await syncData();
    } catch (e: any) { addToast(e.message, "error"); } finally { setIsSyncing(false); }
  };

  const openDeleteConfirm = (table: string, id: any, name?: string) => { setDeleteConfirm({ isOpen: true, table, id, title: 'Eliminar Registro', message: `¿Confirma la eliminación de "${name || 'este registro'}"?` }); };

  const handlePrintSelectedSales = async () => {
    if (selectedBudgetIds.length === 0) return;
    const selectedSales = data.budgets.filter((b: any) => selectedBudgetIds.includes(b.presupuesto_id));
    const resEmp = await fetch(`${API_URL}?action=fetch&table=empresa&admin_id=${session.admin_id}`);
    const empData = await resEmp.json();
    const company = Array.isArray(empData) ? empData[0] : null;
    generateSalesPDF(selectedSales, { printOnly: true, companyData: company });
    setSelectedBudgetIds([]); addToast("Enviando a impresora...");
  };

  const handlePrintSelectedOrders = async () => {
    if (selectedOrderIds.length === 0) return;
    const selectedOrders = data.orders.filter((o: any) => selectedOrderIds.includes(o.id));
    const resEmp = await fetch(`${API_URL}?action=fetch&table=empresa&admin_id=${session.admin_id}`);
    const empData = await resEmp.json();
    const company = Array.isArray(empData) ? empData[0] : null;
    generateOrderPDF(selectedOrders, { printOnly: true, companyData: company });
    setSelectedOrderIds([]); addToast("Enviando a impresora...");
  };

  const filteredBudgets = useMemo(() => !selectedVentaDate ? data.budgets : data.budgets.filter((b: any) => b.fecha === selectedVentaDate), [data.budgets, selectedVentaDate]);
  const filteredOrders = useMemo(() => !selectedOrderDate ? data.orders : data.orders.filter((o: any) => o.fecha === selectedOrderDate), [data.orders, selectedOrderDate]);
  const totalVentasDia = useMemo(() => filteredBudgets.reduce((acc: number, b: any) => acc + (Number(b.total) || 0), 0), [filteredBudgets]);
  const totalPedidosDia = useMemo(() => filteredOrders.reduce((acc: number, o: any) => acc + (Number(o.total) || 0), 0), [filteredOrders]);

  if (isAuthChecking) return (<div className="h-screen w-full flex flex-col items-center justify-center bg-[#F3CF7A]"><Loader2 className="animate-spin text-emerald-700 mb-4" size={60} /><p className="text-[10px] font-black uppercase tracking-widest text-emerald-800">Cargando...</p></div>);
  if (!session) return <LoginForm onLoginSuccess={(u) => { localStorage.setItem('gestor_mas_session', JSON.stringify(u)); setSession(u); }} />;

  const TotalBadge = ({ amount }: { amount: number }) => (
    <div className="bg-white/10 px-4 py-2 rounded-xl border border-white/20 text-right min-w-[120px]">
      <p className="text-[7px] font-black uppercase text-emerald-100 tracking-widest">TOTAL DÍA</p>
      <p className="text-sm font-black text-white tracking-tighter">$ {amount.toLocaleString('es-AR', { minimumFractionDigits: 2 })}</p>
    </div>
  );

  return (
    <div className="h-screen w-full flex bg-[#F3CF7A] overflow-hidden">
      <Sidebar currentView={currentView} onChangeView={setCurrentView} isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} onLogout={handleLogout} />
      <main className="flex-1 flex flex-col min-w-0 h-full relative">
        <header className="h-14 lg:h-16 glass px-4 flex items-center justify-between z-40 border-b border-black/5 shrink-0 pt-safe">
          <div className="flex items-center gap-3">
            <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 text-emerald-700 hover:bg-emerald-600/20 rounded-xl transition-all active:scale-95"><Menu size={20} /></button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-emerald-600 rounded-xl flex items-center justify-center shadow-lg"><span className="text-white font-black text-sm">GM</span></div>
              <div className="flex flex-col"><h1 className="text-xs lg:text-sm font-black text-slate-900 tracking-tighter uppercase leading-none truncate max-w-[150px] lg:max-w-none">{session.nombre}</h1><span className="text-[8px] font-black text-emerald-700 uppercase tracking-widest mt-0.5">{session.rol}</span></div>
            </div>
          </div>
          <div className="flex items-center gap-2"><button onClick={() => syncData()} className={`p-2 bg-white rounded-xl shadow-sm hover:shadow-md transition-all active:scale-95 ${isSyncing ? 'animate-spin' : ''}`}><RefreshCw size={16} /></button><button onClick={handleLogout} className="p-2 bg-white rounded-xl shadow-sm hover:shadow-md text-rose-600 transition-all active:scale-95"><LogOut size={16} /></button></div>
        </header>
        <div className="flex-1 overflow-y-auto p-2 lg:p-6 pb-24 lg:pb-6 scrollbar-hide">
          <div className="max-w-7xl mx-auto">
            {isCreating || editingItem !== null ? (
              <>
                 {currentView === ViewState.ARTICULOS && <ArticleForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('articulos', p)} providers={data.providers || []} articles={data.articles || []} />}
                 {(currentView === ViewState.CLIENTES || currentView === ViewState.CLIENTES_MANTENIMIENTO) && <ClientForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('clientes', p)} agents={data.agents || []} transporters={data.transporters || []} />}
                 {currentView === ViewState.VENTAS && <InvoiceFormSimple onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('presupuestos', p)} nextId={data.budgets.length+1} clients={data.clients || []} articles={data.articles || []} agents={data.agents || []} />}
                 {currentView === ViewState.PEDIDOS && <SupplierOrderForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('pedidos', p)} articles={data.articles || []} providers={data.providers || []} budgets={data.budgets || []} />}
                 {currentView === ViewState.PROVEEDORES && <ProviderForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('proveedores', p)} />}
                 {currentView === ViewState.AGENTE_MANTENIMIENTO && <AgentForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('agentes', p)} />}
                 {currentView === ViewState.TRANSPORTISTA && <TransporterForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('transportistas', p)} />}
                 {currentView === ViewState.USUARIOS && <UserForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('usuarios', p)} />}
              </>
            ) : (
              <>
                {currentView === ViewState.PANEL && <Dashboard budgets={data.budgets} orders={data.orders} clients={data.clients} userName={session.nombre} userRole={session.rol} onNavigateToFollowUp={() => setCurrentView(ViewState.CLIENTES_SEGUIMIENTO)} />}
                {currentView === ViewState.ARTICULOS && <GenericTable title="Inventario" columns={['Detalle', 'Categoría', 'Costo', 'Venta', 'Porcentaje', 'Fecha']} data={data.articles} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => openDeleteConfirm('articulos', it.id, it.descripcion)} enableDateFilter={false} showSearch={true} />}
                {currentView === ViewState.VENTAS && (
                  <GenericTable 
                    title="Ventas y Presupuestos" 
                    columns={['Nombre Comercial', 'Direccion', 'Telefono', 'Localidad', 'Importe Total', 'Fecha', 'Estado']} 
                    data={filteredBudgets} 
                    onAdd={() => setIsCreating(true)} 
                    addButtonLabel=""
                    onEdit={setEditingItem} 
                    onDelete={(it) => openDeleteConfirm('presupuestos', it.presupuesto_id, it.cliente)} 
                    enableDateFilter={true} 
                    selectedDate={selectedVentaDate} 
                    onDateChange={setSelectedVentaDate} 
                    enableSelection={true} 
                    selectedIds={selectedBudgetIds} 
                    onSelectionChange={setSelectedBudgetIds} 
                    showSearch={false}
                    searchTerm={ventaSearchTerm}
                    onSearchChange={setVentaSearchTerm}
                    beforeDateContent={
                      <div className="flex items-center gap-4 mr-4">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-300" size={14} />
                          <input 
                            type="text" 
                            value={ventaSearchTerm}
                            onChange={(e) => setVentaSearchTerm(e.target.value)}
                            placeholder="INICIO DE PALABRA..."
                            className="pl-9 pr-4 py-2.5 bg-black/20 border border-white/10 rounded-xl font-black text-[10px] outline-none text-white placeholder:text-emerald-300/40 uppercase w-48 lg:w-64"
                          />
                        </div>
                        <TotalBadge amount={totalVentasDia} />
                      </div>
                    }
                    afterAddContent={selectedBudgetIds.length > 0 && <button onClick={handlePrintSelectedSales} className="p-3 bg-slate-900 text-emerald-400 rounded-xl shadow-xl active:scale-90 transition-all border border-emerald-500/30"><Printer size={20} /></button>}
                  />
                )}
                {currentView === ViewState.PEDIDOS && (
                  <GenericTable 
                    title="Pedidos Compra" 
                    columns={['Nombre', 'Direccion', 'Total', 'Fecha', 'Estado']} 
                    data={filteredOrders} 
                    onEdit={setEditingItem} 
                    onDelete={(it) => openDeleteConfirm('pedidos', it.id, it.proveedor)} 
                    enableDateFilter={true} 
                    selectedDate={selectedOrderDate} 
                    onDateChange={setSelectedOrderDate} 
                    showSearch={false} 
                    enableSelection={true} 
                    selectedIds={selectedOrderIds} 
                    onSelectionChange={setSelectedOrderIds} 
                    afterAddContent={
                      <div className="flex items-center gap-2">
                        <TotalBadge amount={totalPedidosDia} />
                        {selectedOrderIds.length > 0 && <button onClick={handlePrintSelectedOrders} className="p-3 bg-slate-900 text-emerald-400 rounded-xl shadow-xl active:scale-90 transition-all border border-emerald-500/30"><Printer size={20} /></button>}
                      </div>
                    }
                  />
                )}
                {currentView === ViewState.CLIENTES_MANTENIMIENTO && <GenericTable title="Mantenimiento de Clientes" columns={['Nombre Comercial', 'Dirección', 'Teléfono', 'Localidad', 'Fecha']} data={data.clients} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => openDeleteConfirm('clientes', it.id, it.razon_social)} enableDateFilter={false} showSearch={true} />}
                {currentView === ViewState.CLIENTES_SEGUIMIENTO && <ClientFollowUpView clients={data.clients} budgets={data.budgets} />}
                {currentView === ViewState.PROVEEDORES && <GenericTable title="Proveedores" columns={['Nombre', 'Dirección', 'Teléfono', 'Localidad', 'Forma de Pago']} data={data.providers} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => openDeleteConfirm('proveedores', it.id, it.razon_social)} enableDateFilter={false} showSearch={true} />}
                {currentView === ViewState.AGENTE_MANTENIMIENTO && <GenericTable title="Agentes" columns={['Nombre', 'Zona', 'Comision']} data={data.agents} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => openDeleteConfirm('agentes', it.id, it.nombre)} enableDateFilter={false} showSearch={true} />}
                {currentView === ViewState.TRANSPORTISTA && <GenericTable title="Transportistas" columns={['Empresa', 'Telefono', 'Patente']} data={data.transporters} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => openDeleteConfirm('transportistas', it.id, it.empresa)} enableDateFilter={false} showSearch={true} />}
                {currentView === ViewState.USUARIOS && <GenericTable title="Usuarios" columns={['Nombre', 'Email', 'Rol']} data={data.users} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => openDeleteConfirm('usuarios', it.id, it.username)} enableDateFilter={false} showSearch={true} />}
                {currentView === ViewState.CAJA && <CajaView budgets={data.budgets} />}
                {currentView === ViewState.ESTADISTICAS && <StatisticsView budgets={data.budgets} articles={data.articles} orders={data.orders} clients={data.clients} providers={data.providers} />}
                {currentView === ViewState.AGENTE && <AiAssistant businessData={data} />}
                {currentView === ViewState.EMPRESA && <CompanyForm session={session} />}
                {currentView === ViewState.SQL && <SqlView />}
                {currentView === ViewState.LIQUIDACION && <SettlementView agents={data.agents} clients={data.clients} sales={data.budgets} />}
              </>
            )}
          </div>
        </div>
      </main>
      <ConfirmDialog isOpen={deleteConfirm.isOpen} title={deleteConfirm.title} message={deleteConfirm.message} onConfirm={processDelete} onCancel={() => setDeleteConfirm(prev => ({ ...prev, isOpen: false }))} />
      <div className="fixed bottom-24 lg:bottom-8 right-4 lg:right-8 z-[1000] flex flex-col gap-2">
        {toasts.map(t => (
          <div key={t.id} className={`px-6 py-3 rounded-2xl shadow-2xl text-white font-black text-xs uppercase tracking-widest animate-m3-sheet ${t.type === 'error' ? 'bg-rose-600' : 'bg-emerald-600'}`}>{t.message}</div>
        ))}
      </div>
    </div>
  );
};

export default App;