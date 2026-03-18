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
import { Menu, RefreshCw, Loader2, LogOut, Printer, User, X } from 'lucide-react';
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
  const [letterFilter, setLetterFilter] = useState<string | null>(null);
  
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
          if (Number(it.cantidad) < 0 || Number(it.totalLinea) < 0) return;
          const pName = (it.proveedor || 'S/D').trim().toUpperCase();
          if (['S/D', 'VARIOS', 'MANUAL', ''].includes(pName)) return;
          if (!providerItemsMap.has(pName)) providerItemsMap.set(pName, []);
          providerItemsMap.get(pName)?.push(it);
        });
      });

      const processedOrderIds = new Set<number>();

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
        });

        const existingOrder = allOrders.find(o => o.fecha === budgetDate && (o.proveedor || "").trim().toUpperCase() === pName && o.estado !== 'Pagado');
        let manualItems: any[] = [];
        if (existingOrder) {
          const oldItems = Array.isArray(existingOrder.items) ? existingOrder.items : (typeof existingOrder.items === 'string' ? JSON.parse(existingOrder.items) : []);
          manualItems = oldItems.filter((it: any) => !it.articleId || it.isManual);
        }

        const finalItems = [...consolidatedItems, ...manualItems];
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
      if (table === 'presupuestos' && payload.presupuesto_id) {
        finalPayload.id = payload.presupuesto_id;
      }

      const oldDate = (table === 'presupuestos' && editingItem) ? editingItem.fecha : null;
      const newDate = (table === 'presupuestos') ? payload.fecha : null;

      const res = await fetch(`${API_URL}?action=save&table=${table}&admin_id=${session.admin_id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(finalPayload)
      });
      const result = await res.json();
      if (result.error) throw new Error(result.error);

      setIsCreating(false);
      setEditingItem(null);
      addToast("Operación exitosa");

      if (table === 'presupuestos') {
        if (oldDate && newDate && oldDate !== newDate) {
          await syncOrdersWithBudget(oldDate);
          await syncOrdersWithBudget(newDate);
        } else {
          await syncOrdersWithBudget(newDate || payload.fecha);
        }
        syncData();
      } else {
        syncData();
      }

      return result;
    } catch (e: any) { 
      addToast(e.message, "error"); 
      return { error: e.message };
    } finally { 
      setIsSyncing(false); 
    }
  };

  const processDelete = async () => {
    const { table, id } = deleteConfirm;
    if (!session || !id) return;
    setIsSyncing(true);
    setDeleteConfirm(prev => ({ ...prev, isOpen: false }));
    
    try {
      let targetDate = null;
      if (table === 'presupuestos') {
        const budget = data.budgets.find((b: any) => String(b.presupuesto_id) === String(id));
        if (budget) targetDate = budget.fecha;
      }

      await fetch(`${API_URL}?action=delete&table=${table}&id=${id}&admin_id=${session.admin_id}`);
      addToast("Registro eliminado");
      
      if (targetDate) {
        await syncOrdersWithBudget(targetDate);
      }
      
      await syncData();
    } catch (e: any) { 
      addToast(e.message, "error"); 
    } finally { 
      setIsSyncing(false); 
    }
  };

  const openDeleteConfirm = (table: string, id: any, name?: string) => {
    setDeleteConfirm({ 
      isOpen: true, table, id, title: 'Eliminar Registro', 
      message: `¿Confirma la eliminación de "${name || 'este registro'}"?` 
    });
  };

  const handlePrintSelectedSales = async () => {
    if (selectedBudgetIds.length === 0) return;
    const selectedSales = data.budgets.filter((b: any) => selectedBudgetIds.includes(b.presupuesto_id));
    const resEmp = await fetch(`${API_URL}?action=fetch&table=empresa&admin_id=${session.admin_id}`);
    const empData = await resEmp.json();
    const company = Array.isArray(empData) ? empData[0] : null;
    generateSalesPDF(selectedSales, { printOnly: true, companyData: company });
    setSelectedBudgetIds([]);
    addToast("Enviando a impresora...");
  };

  const handlePrintSelectedOrders = async () => {
    if (selectedOrderIds.length === 0) return;
    const selectedOrders = data.orders.filter((o: any) => selectedOrderIds.includes(o.id));
    const resEmp = await fetch(`${API_URL}?action=fetch&table=empresa&admin_id=${session.admin_id}`);
    const empData = await resEmp.json();
    const company = Array.isArray(empData) ? empData[0] : null;
    generateOrderPDF(selectedOrders, { printOnly: true, companyData: company });
    setSelectedOrderIds([]);
    addToast("Enviando a impresora...");
  };

  const filteredBudgets = useMemo(() => {
    let list = !selectedVentaDate ? data.budgets : data.budgets.filter((b: any) => b.fecha === selectedVentaDate);
    if (letterFilter) {
      list = list.filter((b: any) => {
        const name = (b.nombre_comercial || b.cliente || "").trim().toUpperCase();
        return name.startsWith(letterFilter);
      });
    }
    return list;
  }, [data.budgets, selectedVentaDate, letterFilter]);

  const filteredOrders = useMemo(() => !selectedOrderDate ? data.orders : data.orders.filter((o: any) => o.fecha === selectedOrderDate), [data.orders, selectedOrderDate]);
  const totalVentasDia = useMemo(() => filteredBudgets.reduce((acc: number, b: any) => acc + (Number(b.total) || 0), 0), [filteredBudgets]);
  const totalPedidosDia = useMemo(() => filteredOrders.reduce((acc: number, o: any) => acc + (Number(o.total) || 0), 0), [filteredOrders]);

  if (isAuthChecking) return (<div className="h-screen w-full flex flex-col items-center justify-center bg-[#F3CF7A]"><Loader2 className="animate-spin text-emerald-700 mb-4" size={60} /><p className="text-[10px] font-black uppercase tracking-widest text-emerald-800">Cargando...</p></div>);
  if (!session) return <LoginForm onLoginSuccess={(u) => { localStorage.setItem('gestor_mas_session', JSON.stringify(u)); setSession(u); }} />;

  const isFormOpen = isCreating || editingItem !== null;

  const TotalBadge = ({ amount }: { amount: number }) => (
    <div className="bg-white/10 px-4 py-2 rounded-xl border border-white/20 text-right min-w-[120px]">
      <p className="text-[7px] font-black uppercase text-emerald-100 tracking-widest">TOTAL DÍA</p>
      <p className="text-sm font-black text-white tracking-tighter">$ {amount.toLocaleString()}</p>
    </div>
  );

  const AlphabetFilter = () => (
    <div className="flex flex-wrap gap-1 items-center mr-4">
      {['A','B','C','D','E','F','G','H','I','J','K','L','M','N','O','P','Q','R','S','T','U','V','W','X','Y','Z'].map(l => (
        <button 
          key={l}
          onClick={() => setLetterFilter(l === letterFilter ? null : l)}
          className={`w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-black transition-all ${l === letterFilter ? 'bg-white text-emerald-700 shadow-lg scale-110' : 'bg-white/10 text-white hover:bg-white/20'}`}
        >
          {l}
        </button>
      ))}
      {letterFilter && (
        <button onClick={() => setLetterFilter(null)} className="p-1 text-white hover:text-rose-300 transition-colors">
          <X size={14} />
        </button>
      )}
    </div>
  );

  const PrintButton = ({ onClick, isVisible }: { onClick: () => void, isVisible: boolean }) => (
    isVisible ? (
      <button 
        onClick={onClick}
        className="p-3 bg-slate-900 text-emerald-400 rounded-xl shadow-xl active:scale-90 transition-all border border-emerald-500/30"
        title="Imprimir Selección"
      >
        <Printer size={20} />
      </button>
    ) : null
  );

  return (
    <div className="h-screen w-full flex bg-[#F3CF7A] overflow-hidden">
      <Sidebar currentView={currentView} onChangeView={setCurrentView} isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} onLogout={handleLogout} />
      <main className="flex-1 flex flex-col min-w-0 h-full relative">
        <header className="h-14 lg:h-16 glass px-4 flex items-center justify-between z-40 border-b border-black/5 shrink-0 pt-safe">
          <div className="flex items-center gap-3">
            <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 text-emerald-700 hover:bg-emerald-600/20 rounded-xl transition-all active:scale-95"><Menu size={20} /></button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-emerald-600 rounded-xl flex items-center justify-center shadow-lg">
                <span className="text-white font-black text-sm">GM</span>
              </div>
              <div className="flex flex-col">
                <h1 className="text-xs lg:text-sm font-black text-slate-900 tracking-tighter uppercase leading-none truncate max-w-[150px] lg:max-w-none">
                  {session.nombre}
                </h1>
                <span className="text-[8px] font-black text-emerald-700 uppercase tracking-widest mt-0.5">
                  {session.rol}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => syncData()} className={`p-2 bg-white rounded-xl shadow-sm hover:shadow-md transition-all active:scale-95 ${isSyncing ? 'animate-spin' : ''}`}><RefreshCw size={16} /></button>
            <button onClick={handleLogout} className="p-2 bg-white rounded-xl shadow-sm hover:shadow-md text-rose-600 transition-all active:scale-95"><LogOut size={16} /></button>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto p-2 lg:p-6 pb-24 lg:pb-6 scrollbar-hide">
          <div className="max-w-7xl mx-auto">
            {isFormOpen ? (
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
                {currentView === ViewState.ARTICULOS && <GenericTable title="Inventario" columns={['Detalle', 'Costo', 'Venta', 'Porcentaje', 'Fecha']} data={data.articles} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => openDeleteConfirm('articulos', it.id, it.descripcion)} enableDateFilter={false} showSearch={true} />}
                {currentView === ViewState.VENTAS && (
                  <GenericTable 
                    title="Ventas y Facturación" 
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
                    beforeDateContent={
                      <div className="flex flex-col lg:flex-row items-center gap-4">
                        <AlphabetFilter />
                        <TotalBadge amount={totalVentasDia} />
                      </div>
                    }
                    afterAddContent={<PrintButton onClick={handlePrintSelectedSales} isVisible={selectedBudgetIds.length > 0} />}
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
                        <PrintButton onClick={handlePrintSelectedOrders} isVisible={selectedOrderIds.length > 0} />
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