import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Sidebar from './components/Sidebar';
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
import GenericTable from './components/GenericTable';
import AiAssistant from './components/AiAssistant';
import CompanyForm from './components/CompanyForm';
import CajaView from './components/CajaView';
import ClientFollowUpView from './components/ClientFollowUpView';
import PriceUpdatePanel from './components/PriceUpdatePanel';
import BottomNav from './components/BottomNav';
import { ViewState } from './types';
import { Menu, RefreshCw, Loader2, LogOut, Printer, TrendingUp } from 'lucide-react';
import { generateSalesPDF } from './lib/salesPdfGenerator';

const API_URL = './api.php';
const INACTIVITY_LIMIT = 5 * 60 * 1000;

const getArgentinaDate = () => {
  return new Intl.DateTimeFormat('sv-SE', { 
    timeZone: 'America/Argentina/Buenos_Aires' 
  }).format(new Date());
};

const App: React.FC = () => {
  const [session, setSession] = useState<any>(null);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [currentView, setCurrentView] = useState<ViewState>(ViewState.PANEL);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isUpdatingPrices, setIsUpdatingPrices] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [toasts, setToasts] = useState<any[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  
  const inactivityTimer = useRef<any>(null);

  const handleLogout = useCallback(() => {
    sessionStorage.removeItem('gestor_mas_session');
    setSession(null);
    if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
  }, []);

  const resetInactivityTimer = useCallback(() => {
    if (!session) return;
    if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
    inactivityTimer.current = setTimeout(handleLogout, INACTIVITY_LIMIT);
  }, [session, handleLogout]);

  useEffect(() => {
    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    const handleVisibilityChange = () => { if (document.visibilityState === 'hidden') handleLogout(); };
    const handleBeforeUnload = () => handleLogout();

    if (session) {
      resetInactivityTimer();
      events.forEach(e => window.addEventListener(e, resetInactivityTimer));
      document.addEventListener('visibilitychange', handleVisibilityChange);
      window.addEventListener('beforeunload', handleBeforeUnload);
    }
    return () => {
      events.forEach(e => window.removeEventListener(e, resetInactivityTimer));
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
    };
  }, [session, resetInactivityTimer, handleLogout]);

  const [deleteConfirm, setDeleteConfirm] = useState<{
    isOpen: boolean; table: string; id: any; title: string; message: string;
  }>({ isOpen: false, table: '', id: null, title: '', message: '' });
  
  const [selectedOrderDate, setSelectedOrderDate] = useState(getArgentinaDate());
  const [selectedVentaDate, setSelectedVentaDate] = useState(getArgentinaDate());
  const [ventaSearchTerm, setVentaSearchTerm] = useState("");
  const [selectedOrderIds, setSelectedOrderIds] = useState<any[]>([]);
  const [selectedBudgetIds, setSelectedBudgetIds] = useState<any[]>([]);

  const [data, setData] = useState<any>({ 
    agents: [], transporters: [], clients: [], providers: [], 
    articles: [], budgets: [], orders: [], users: [], empresa: []
  });

  const addToast = (message: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
  };

  const syncData = useCallback(async () => {
    if (!session || !session.admin_id) return;
    setIsSyncing(true);
    try {
      const res = await fetch(`${API_URL}?action=sync_all&admin_id=${session.admin_id}`);
      const result = await res.json();
      setData(result);
    } catch (e: any) { console.error("Sync error:", e); } finally { setIsSyncing(false); }
  }, [session]);

  useEffect(() => {
    sessionStorage.removeItem('gestor_mas_session');
    setIsAuthChecking(false);
  }, []);

  useEffect(() => { if (session?.admin_id) syncData(); }, [session, syncData]);

  const handleSave = async (table: string, payload: any) => {
    if (!session?.admin_id) return;
    setIsSyncing(true);
    try {
      const preparedPayload = { ...payload, admin_id: session.admin_id };
      const rawItems = preparedPayload.items;
      if (preparedPayload.items && Array.isArray(preparedPayload.items)) {
        preparedPayload.items = JSON.stringify(preparedPayload.items);
      }

      const mainSaveUrl = `${API_URL}?action=save&table=${table}&admin_id=${session.admin_id}`;
      const res = await fetch(mainSaveUrl, { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify(preparedPayload) 
      });
      const result = await res.json();
      if (result.error) throw new Error(`Error: ${result.error}`);
      
      if (table === 'presupuestos') {
        const saleId = Number(payload.presupuesto_id || result.last_id);
        
        // 1. LIMPIEZA: Quitar artículos de esta venta de CUALQUIER pedido previo
        for (const order of data.orders) {
          let orderItems = [];
          try { orderItems = typeof order.items === 'string' ? JSON.parse(order.items) : (order.items || []); } catch(e) { orderItems = []; }
          
          const filteredItems = orderItems.filter((it: any) => Number(it.origin_sale_id) !== saleId);
          
          if (filteredItems.length !== orderItems.length) {
            if (filteredItems.length === 0) {
              await fetch(`${API_URL}?action=delete&table=pedidos&id=${order.id}&admin_id=${session.admin_id}`);
            } else {
              const newTotal = filteredItems.reduce((acc: number, it: any) => acc + (Number(it.total_costo) || 0), 0);
              await fetch(`${API_URL}?action=save&table=pedidos&admin_id=${session.admin_id}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...order, items: JSON.stringify(filteredItems), total: Math.round(newTotal * 100) / 100 })
              });
            }
          }
        }

        // 2. CONSOLIDACIÓN: Agrupar nuevos artículos por proveedor
        const budgetItems = Array.isArray(rawItems) ? rawItems : [];
        const byProvider: Record<number, any[]> = {};
        
        budgetItems.forEach((it: any) => {
          const artInfo = data.articles.find((a: any) => String(a.id) === String(it.articleId));
          const provName = artInfo?.proveedor || it.proveedor;
          const provObj = data.providers.find((p: any) => p.razon_social === provName);
          
          if (provObj?.id) {
            const pid = Number(provObj.id);
            if (!byProvider[pid]) byProvider[pid] = [];
            const costoReal = artInfo ? Number(artInfo.costo) : Number(it.precioUnitario);
            byProvider[pid].push({
              articleId: it.articleId,
              descripcion: it.descripcion,
              cantidad: Number(it.cantidad),
              bultos: it.bultos,
              costo_unitario: costoReal,
              total_costo: Math.round(Number(it.cantidad) * costoReal * 100) / 100,
              categoria: it.categoria || artInfo?.categoria || 'S/C',
              origin_sale_id: saleId // Marca de origen para futuras ediciones
            });
          }
        });

        // 3. ACTUALIZAR O CREAR PEDIDOS
        for (const [provId, newProvItems] of Object.entries(byProvider)) {
          const pid = Number(provId);
          const targetDate = payload.fecha || getArgentinaDate();
          
          // Buscar si ya existe un pedido para este proveedor en esta fecha (estado A Pagar)
          // Refrescamos localmente los pedidos para considerar cambios previos en el bucle
          const existingOrder = data.orders.find((o: any) => 
            Number(o.proveedor_id) === pid && o.fecha === targetDate && o.estado === 'A Pagar'
          );

          let finalItems = [];
          let orderToSave: any;

          if (existingOrder) {
            try { finalItems = typeof existingOrder.items === 'string' ? JSON.parse(existingOrder.items) : (existingOrder.items || []); } catch(e) { finalItems = []; }
            
            // Fusión: sumar si es el mismo artículo
            newProvItems.forEach(newItem => {
              const idx = finalItems.findIndex((it: any) => String(it.articleId) === String(newItem.articleId) && Number(it.origin_sale_id) === saleId);
              if (idx > -1) {
                finalItems[idx].cantidad += newItem.cantidad;
                finalItems[idx].total_costo = Math.round(finalItems[idx].cantidad * finalItems[idx].costo_unitario * 100) / 100;
              } else {
                finalItems.push(newItem);
              }
            });
            orderToSave = { ...existingOrder, items: JSON.stringify(finalItems) };
          } else {
            const provObj = data.providers.find((p: any) => Number(p.id) === pid);
            orderToSave = {
              id: null,
              proveedor: provObj?.razon_social,
              proveedor_id: pid,
              proveedor_telefono: provObj?.telefono || '',
              proveedor_direccion: provObj?.direccion || '',
              proveedor_localidad: provObj?.localidad || '',
              fecha: targetDate,
              estado: 'A Pagar',
              items: JSON.stringify(newProvItems),
              admin_id: session.admin_id
            };
            finalItems = newProvItems;
          }

          orderToSave.total = Math.round(finalItems.reduce((acc: number, it: any) => acc + (Number(it.total_costo) || 0), 0) * 100) / 100;
          await fetch(`${API_URL}?action=save&table=pedidos&admin_id=${session.admin_id}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(orderToSave)
          });
        }
      }

      setIsCreating(false); 
      setEditingItem(null); 
      addToast("Operación realizada con éxito");
      await syncData();
    } catch (e: any) { addToast(e.message, "error"); } finally { setIsSyncing(false); }
  };

  const handleApplyPriceUpdate = async (params: any) => {
    if (!session?.admin_id) return;
    setIsSyncing(true);
    try {
      const res = await fetch(`${API_URL}?action=update_prices&admin_id=${session.admin_id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params)
      });
      const result = await res.json();
      if (result.error) throw new Error(result.error);
      addToast("Actualización completada");
      await syncData();
    } catch (e: any) { addToast(e.message, "error"); } finally { setIsSyncing(false); }
  };

  const processDelete = async () => {
    const { table, id } = deleteConfirm;
    if (!session || !id) return;
    setIsSyncing(true); setDeleteConfirm(prev => ({ ...prev, isOpen: false }));
    try {
      await fetch(`${API_URL}?action=delete&table=${table}&id=${id}&admin_id=${session.admin_id}`);
      if (table === 'presupuestos') {
        for (const order of data.orders) {
          let orderItems = [];
          try { orderItems = typeof order.items === 'string' ? JSON.parse(order.items) : (order.items || []); } catch(e) {}
          const filtered = orderItems.filter((it: any) => Number(it.origin_sale_id) !== Number(id));
          if (filtered.length !== orderItems.length) {
            if (filtered.length === 0) await fetch(`${API_URL}?action=delete&table=pedidos&id=${order.id}&admin_id=${session.admin_id}`);
            else {
              const newT = filtered.reduce((a: number, i: any) => a + (Number(i.total_costo) || 0), 0);
              await fetch(`${API_URL}?action=save&table=pedidos&admin_id=${session.admin_id}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...order, items: JSON.stringify(filtered), total: Math.round(newT * 100) / 100 })
              });
            }
          }
        }
      }
      addToast("Eliminado correctamente");
      await syncData();
    } catch (e: any) { addToast(e.message, "error"); } finally { setIsSyncing(false); }
  };

  const openDeleteConfirm = (table: string, id: any, name?: string) => {
    setDeleteConfirm({ isOpen: true, table, id, title: 'Confirmar Eliminación', message: `¿Eliminar "${name || 'registro'}"?` });
  };

  if (isAuthChecking) return <div className="h-screen w-full flex items-center justify-center bg-[#F3CF7A]"><Loader2 className="animate-spin text-emerald-700" size={64} /></div>;
  if (!session) return <LoginForm onLoginSuccess={(u) => { sessionStorage.setItem('gestor_mas_session', JSON.stringify(u)); setSession(u); }} />;

  return (
    <div className="h-screen w-full flex bg-[#F3CF7A] overflow-hidden">
      <Sidebar currentView={currentView} onChangeView={(v) => { setCurrentView(v); setCurrentPage(1); }} isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} onLogout={handleLogout} />
      <main className="flex-1 flex flex-col min-w-0 h-full relative">
        <header className="h-14 lg:h-16 glass px-4 flex items-center justify-between z-40 border-b border-black/5 shrink-0 pt-safe">
          <div className="flex items-center gap-3">
            <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 text-emerald-700 hover:bg-emerald-600/20 rounded-xl transition-all active:scale-95"><Menu size={20} /></button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-emerald-600 rounded-xl flex items-center justify-center shadow-lg"><span className="text-white font-black text-sm">GM</span></div>
              <div className="flex flex-col"><h1 className="text-xs lg:text-sm font-black text-slate-900 truncate max-w-[150px] uppercase leading-none">{session.nombre}</h1><span className="text-[8px] font-black text-emerald-700 uppercase">{session.rol}</span></div>
            </div>
          </div>
          <div className="flex items-center gap-2"><button onClick={() => syncData()} className={`p-2 bg-white rounded-xl shadow-sm ${isSyncing ? 'animate-spin' : ''}`}><RefreshCw size={16} /></button><button onClick={handleLogout} className="p-2 bg-white rounded-xl shadow-sm text-rose-600"><LogOut size={16} /></button></div>
        </header>

        <div className="flex-1 overflow-y-auto p-2 lg:p-6 pb-24 lg:pb-6 scrollbar-hide">
          <div className="max-w-7xl mx-auto">
            {isCreating || editingItem !== null ? (
              <>
                 {currentView === ViewState.ARTICULOS && <ArticleForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('articulos', p)} providers={data.providers} articles={data.articles} />}
                 {(currentView === ViewState.CLIENTES || currentView === ViewState.CLIENTES_MANTENIMIENTO) && <ClientForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('clientes', p)} agents={data.agents} transporters={data.transporters} />}
                 {currentView === ViewState.VENTAS && <InvoiceFormSimple onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('presupuestos', p)} nextId={data.budgets.length + 1} clients={data.clients} articles={data.articles} agents={data.agents} />}
                 {currentView === ViewState.PEDIDOS && <SupplierOrderForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('pedidos', p)} articles={data.articles} providers={data.providers} />}
                 {currentView === ViewState.PROVEEDORES && <ProviderForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('proveedores', p)} />}
                 {currentView === ViewState.AGENTE_MANTENIMIENTO && <AgentForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('agentes', p)} />}
                 {currentView === ViewState.TRANSPORTISTA && <TransporterForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('transportistas', p)} />}
                 {currentView === ViewState.USUARIOS && <UserForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('usuarios', p)} />}
              </>
            ) : (
              <>
                {currentView === ViewState.PANEL && <Dashboard budgets={data.budgets} orders={data.orders} clients={data.clients} userName={session.nombre} userRole={session.rol} onNavigateToFollowUp={() => setCurrentView(ViewState.CLIENTES_SEGUIMIENTO)} />}
                {currentView === ViewState.ARTICULOS && <GenericTable title="Inventario" columns={['Detalle', 'Categoría', 'Costo', 'Venta', 'Porcentaje', 'Fecha']} data={data.articles} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => openDeleteConfirm('articulos', it.id, it.descripcion)} enableDateFilter={false} showSearch={true} currentPage={currentPage} onPageChange={setCurrentPage} beforeAddContent={<button onClick={() => setIsUpdatingPrices(true)} className="h-11 px-4 bg-slate-900 text-emerald-400 rounded-xl flex items-center justify-center gap-2 shadow-xl font-black text-[10px] uppercase border border-emerald-500/30"><TrendingUp size={18} /><span className="hidden sm:inline">Precios</span></button>} />}
                {currentView === ViewState.VENTAS && <GenericTable title="Ventas y Presupuestos" columns={['Nombre Comercial', 'Direccion', 'Telefono', 'Localidad', 'Importe Total', 'Fecha', 'Estado']} data={data.budgets.filter((b: any) => String(b.fecha || '').split(' ')[0] === selectedVentaDate)} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => openDeleteConfirm('presupuestos', it.presupuesto_id, it.nombre_comercial || it.cliente)} enableDateFilter={true} selectedDate={selectedVentaDate} onDateChange={setSelectedVentaDate} enableSelection={true} selectedIds={selectedBudgetIds} onSelectionChange={setSelectedBudgetIds} showSearch={true} searchTerm={ventaSearchTerm} onSearchChange={setVentaSearchTerm} currentPage={currentPage} onPageChange={setCurrentPage} afterAddContent={selectedBudgetIds.length > 0 && (<button onClick={() => { const selectedSales = data.budgets.filter((b: any) => selectedBudgetIds.includes(b.presupuesto_id || b.id)); generateSalesPDF(selectedSales, { companyData: data.empresa?.[0], printOnly: true }); }} className="h-11 px-4 bg-blue-600 text-white rounded-xl flex items-center justify-center gap-2 shadow-xl font-black text-[10px] uppercase"><Printer size={18} /><span>Imprimir ({selectedBudgetIds.length})</span></button>)} />}
                {currentView === ViewState.PEDIDOS && <GenericTable title="Pedidos Compra" columns={['Nombre', 'Direccion', 'Total', 'Fecha', 'Estado']} data={data.orders.filter((o: any) => String(o.fecha || '').split(' ')[0] === selectedOrderDate)} onEdit={setEditingItem} onDelete={(it) => openDeleteConfirm('pedidos', it.id, it.proveedor)} enableDateFilter={true} selectedDate={selectedOrderDate} onDateChange={setSelectedOrderDate} showSearch={true} enableSelection={true} selectedIds={selectedOrderIds} onSelectionChange={setSelectedOrderIds} currentPage={currentPage} onPageChange={setCurrentPage} />}
                {currentView === ViewState.CLIENTES_MANTENIMIENTO && <GenericTable title="Cartera de Clientes" columns={['Nombre Comercial', 'Dirección', 'Teléfono', 'Localidad', 'Fecha']} data={data.clients} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => openDeleteConfirm('clientes', it.id, it.razon_social)} enableDateFilter={false} showSearch={true} currentPage={currentPage} onPageChange={setCurrentPage} />}
                {currentView === ViewState.CLIENTES_SEGUIMIENTO && <ClientFollowUpView clients={data.clients} budgets={data.budgets} />}
                {currentView === ViewState.PROVEEDORES && <GenericTable title="Proveedores" columns={['Nombre', 'Dirección', 'Teléfono', 'Localidad', 'Forma de Pago']} data={data.providers} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => openDeleteConfirm('proveedores', it.id, it.razon_social)} enableDateFilter={false} showSearch={true} currentPage={currentPage} onPageChange={setCurrentPage} />}
                {currentView === ViewState.AGENTE_MANTENIMIENTO && <GenericTable title="Agentes" columns={['Nombre', 'Zona', 'Comision']} data={data.agents} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => openDeleteConfirm('agentes', it.id, it.nombre)} enableDateFilter={false} showSearch={true} currentPage={currentPage} onPageChange={setCurrentPage} />}
                {currentView === ViewState.TRANSPORTISTA && <GenericTable title="Transportistas" columns={['Empresa', 'Telefono', 'Patente']} data={data.transporters} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => openDeleteConfirm('transportistas', it.id, it.empresa)} enableDateFilter={false} showSearch={true} currentPage={currentPage} onPageChange={setCurrentPage} />}
                {currentView === ViewState.USUARIOS && <UserForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('usuarios', p)} />}
                {currentView === ViewState.CAJA && <CajaView budgets={data.budgets} />}
                {currentView === ViewState.ESTADISTICAS && <StatisticsView budgets={data.budgets} articles={data.articles} orders={data.orders} clients={data.clients} providers={data.providers} />}
                {currentView === ViewState.AGENTE && <AiAssistant businessData={data} />}
                {currentView === ViewState.EMPRESA && <CompanyForm session={session} />}
                {currentView === ViewState.LIQUIDACION && <SettlementView agents={data.agents} clients={data.clients} sales={data.budgets} />}
              </>
            )}
          </div>
        </div>
      </main>

      {isUpdatingPrices && <PriceUpdatePanel onCancel={() => setIsUpdatingPrices(false)} onApply={handleApplyPriceUpdate} articles={data.articles} providers={data.providers} />}
      <ConfirmDialog isOpen={deleteConfirm.isOpen} title={deleteConfirm.title} message={deleteConfirm.message} onConfirm={processDelete} onCancel={() => setDeleteConfirm(prev => ({ ...prev, isOpen: false }))} />
      <div className="fixed bottom-24 lg:bottom-8 right-4 lg:right-8 z-[1000] flex flex-col gap-2">
        {toasts.map(t => (
          <div key={t.id} className={`px-6 py-3 rounded-2xl shadow-2xl text-white font-black text-xs uppercase tracking-widest animate-m3-sheet ${t.type === 'error' ? 'bg-rose-600' : 'bg-emerald-600'}`}>
            {t.message}
          </div>
        ))}
      </div>
      <BottomNav currentView={currentView} onChangeView={setCurrentView} />
    </div>
  );
};

export default App;