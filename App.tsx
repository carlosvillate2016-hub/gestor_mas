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
import BarcodeScanner from './components/BarcodeScanner';
import { Menu, RefreshCw, Loader2, LogOut, Printer, TrendingUp, DollarSign, Camera } from 'lucide-react';
import { generateSalesPDF } from './lib/salesPdfGenerator';
import { generateOrderPDF } from './lib/pdfGenerator';

const API_URL = './api.php';

const getArgentinaDate = () => {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date());
};

const formatCurrency = (val: number) => {
  return val.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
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
  
  const [confirmModal, setConfirmModal] = useState<{isOpen: boolean, title: string, message: string, onConfirm: () => void} | null>(null);
  
  const [data, setData] = useState<any>({ 
    agents: [], transporters: [], clients: [], providers: [], 
    articles: [], budgets: [], orders: [], users: [], empresa: []
  });

  const [selectedOrderDate, setSelectedOrderDate] = useState(getArgentinaDate());
  const [selectedVentaDate, setSelectedVentaDate] = useState(getArgentinaDate());
  const [selectedBudgetIds, setSelectedBudgetIds] = useState<any[]>([]);
  const [selectedOrderIds, setSelectedOrderIds] = useState<any[]>([]);
  const [isScanningSearch, setIsScanningSearch] = useState(false);
  const [inventorySearchTerm, setInventorySearchTerm] = useState('');

  const addToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
  }, []);

  const totalVentasDia = useMemo(() => {
    return (data.budgets || [])
      .filter((b: any) => String(b.fecha || '').split(' ')[0] === selectedVentaDate && b.estado !== 'Anulado')
      .reduce((acc: number, curr: any) => acc + (Number(curr.total) || 0), 0);
  }, [data.budgets, selectedVentaDate]);

  const totalPedidosDia = useMemo(() => {
    return (data.orders || [])
      .filter((o: any) => String(o.fecha || '').split(' ')[0] === selectedOrderDate && o.estado !== 'Anulado')
      .reduce((acc: number, curr: any) => acc + (Number(curr.total) || 0), 0);
  }, [data.orders, selectedOrderDate]);

  const safeFetch = async (url: string, options?: any) => {
    try {
      const res = await fetch(url, options);
      const text = await res.text();
      try {
        return JSON.parse(text);
      } catch (e) {
        console.error("Server returned non-JSON:", text);
        throw new Error("El servidor no respondió correctamente.");
      }
    } catch (e: any) {
      throw e;
    }
  };

  const syncData = useCallback(async () => {
    if (!session?.admin_id) return;
    setIsSyncing(true);
    try {
      const result = await safeFetch(`${API_URL}?action=sync_all&admin_id=${session.admin_id}`);
      const mapped: any = {};
      Object.keys(result).forEach(k => mapped[k] = result[k].data || []);
      setData(mapped);
    } catch (e: any) { 
      addToast(e.message, "error"); 
    } finally { 
      setIsSyncing(false); 
    }
  }, [session, addToast]);

  useEffect(() => {
    const saved = sessionStorage.getItem('gestor_mas_session');
    if (saved) setSession(JSON.parse(saved));
    setIsAuthChecking(false);
  }, []);

  useEffect(() => { if (session?.admin_id) syncData(); }, [session, syncData]);

  const cleanupOrdersFromBudget = async (
    budgetId: any,
    specificDate: string | null = null,
    ordersSnapshot: any[] | null = null
  ): Promise<any[]> => {
    const snapshot = ordersSnapshot ? [...ordersSnapshot] : [...(data.orders || [])];
    if (!session?.admin_id) return snapshot;

    const ordersToProcess = snapshot.filter((o: any) => {
      let items = [];
      try { items = typeof o.items === 'string' ? JSON.parse(o.items) : (Array.isArray(o.items) ? o.items : []); } catch(e) {}
      const hasItems = items.some((it: any) => Number(it.origin_presupuesto_id) === Number(budgetId));
      const oFechaOnly = String(o.fecha || '').split(' ')[0];
      const matchesDate = specificDate ? oFechaOnly === specificDate : true;
      return hasItems && matchesDate;
    });

    const result = [...snapshot];

    for (const order of ordersToProcess) {
      let items = [];
      try { items = typeof order.items === 'string' ? JSON.parse(order.items) : (Array.isArray(order.items) ? order.items : []); } catch(e) {}
      const remainingItems = items.filter((it: any) => Number(it.origin_presupuesto_id) !== Number(budgetId));
      const idx = result.findIndex((o: any) => String(o.id) === String(order.id));

      if (remainingItems.length === 0) {
        await safeFetch(`${API_URL}?action=delete&table=pedidos&id=${order.id}&admin_id=${session.admin_id}`);
        if (idx >= 0) result.splice(idx, 1);
      } else {
        const newTotal = remainingItems.reduce((sum: number, i: any) => sum + (Number(i.totalLinea || i.total_costo) || 0), 0);
        await safeFetch(`${API_URL}?action=save&table=pedidos&admin_id=${session.admin_id}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...order, items: remainingItems, total: newTotal })
        });
        if (idx >= 0) result[idx] = { ...order, items: remainingItems, total: newTotal };
      }
    }

    return result;
  };

  const handleSave = async (table: string, payload: any) => {
    if (!session?.admin_id) return;
    setIsSyncing(true);
    try {
      const isBudget = (table === 'presupuestos' || table === 'presupuesto');
      const budgetId = payload.presupuesto_id || payload.id;

      // Local mutable snapshot of orders so que la búsqueda de existingOrder
      // refleje el estado real después del cleanup (evita duplicados / pérdidas).
      let currentOrders: any[] = [...(data.orders || [])];

      if (isBudget && budgetId) {
        currentOrders = await cleanupOrdersFromBudget(budgetId, null, currentOrders);
      }

      const result = await safeFetch(`${API_URL}?action=save&table=${table}&admin_id=${session.admin_id}`, { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({ ...payload, admin_id: session.admin_id }) 
      });
      
      if (result.error) throw new Error(result.error);

      if (isBudget && payload.estado !== 'Anulado' && (payload.tipo === 'Venta' || payload.tipo === 'Presupuesto')) {
        const pId = result.last_id || budgetId;
        const targetDate = payload.fecha || getArgentinaDate();
        const targetDateOnly = String(targetDate).split(' ')[0];

        // Agrupar items por proveedor (clave normalizada en UPPER+trim para evitar duplicar
        // pedidos por diferencias de casing / espacios, conservando el nombre original).
        const itemsByProvider = (payload.items || []).reduce((acc: any, item: any) => {
          if (Number(item.cantidad) < 0) return acc;

          const nombreProv = (item.proveedor || "Sin Proveedor").trim();
          const key = nombreProv.toUpperCase();
          if (!acc[key]) acc[key] = { nombre: nombreProv, items: [] };

          const art = data.articles.find((a: any) => String(a.id) === String(item.articleId));
          const costoReal = Number(art?.costo || 0);

          acc[key].items.push({
            ...item,
            origin_presupuesto_id: pId,
            costo_unitario: costoReal,
            total_costo: Math.round(Number(item.cantidad) * costoReal * 100) / 100
          });
          return acc;
        }, {} as Record<string, { nombre: string, items: any[] }>);

        for (const key in itemsByProvider) {
          const { nombre: nombreProv, items: newItemsFromThisBudget } = itemsByProvider[key];

          // Búsqueda robusta del proveedor en maestro: razón social case-insensitive + trim.
          const provObj = data.providers.find((p: any) =>
            (p.razon_social || "").trim().toUpperCase() === nombreProv.trim().toUpperCase()
          );

          // existingOrder: buscar en el snapshot local (ya actualizado tras cleanup).
          // Matcheo robusto: misma fecha (YYYY-MM-DD) Y (mismo proveedor_id numérico
          // O mismo nombre case-insensitive). Esto evita crear pedidos duplicados
          // cuando el nombre viene con casing / espacios distintos.
          const existingOrder = currentOrders.find((o: any) => {
            const oFechaOnly = String(o.fecha || '').split(' ')[0];
            if (oFechaOnly !== targetDateOnly) return false;
            const oProvName = (o.proveedor || '').trim().toUpperCase();
            const sameName = oProvName && oProvName === nombreProv.trim().toUpperCase();
            const sameId = !!(provObj && o.proveedor_id !== '' && o.proveedor_id !== null
              && Number(o.proveedor_id) === Number(provObj.id));
            return sameName || sameId;
          });

          let finalItems: any[] = [];
          const orderId = existingOrder ? existingOrder.id : null;

          if (existingOrder) {
            let currentOrderItems: any[] = [];
            try {
              currentOrderItems = typeof existingOrder.items === 'string' 
                ? JSON.parse(existingOrder.items) 
                : (Array.isArray(existingOrder.items) ? existingOrder.items : []);
            } catch(e) { currentOrderItems = []; }
            const itemsFromOtherSources = currentOrderItems.filter((it: any) => 
              Number(it.origin_presupuesto_id) !== Number(pId)
            );
            finalItems = [...itemsFromOtherSources, ...newItemsFromThisBudget];
          } else {
            finalItems = newItemsFromThisBudget;
          }

          const mergedItemsMap = new Map();
          finalItems.forEach(it => {
            const k = it.articleId ? `id_${it.articleId}` : `desc_${String(it.descripcion || '').trim().toUpperCase()}`;
            if (mergedItemsMap.has(k)) {
              const existing = mergedItemsMap.get(k);
              existing.cantidad = Number(existing.cantidad) + Number(it.cantidad);
              const b1 = (it.bultos === '' || it.bultos === null || it.bultos === undefined) ? 0 : Number(it.bultos);
              const b2 = (existing.bultos === '' || existing.bultos === null || existing.bultos === undefined) ? 0 : Number(existing.bultos);
              const sumBultos = b1 + b2;
              existing.bultos = sumBultos > 0 ? sumBultos : '';
              existing.total_costo = Math.round(existing.cantidad * Number(existing.costo_unitario) * 100) / 100;
            } else {
              mergedItemsMap.set(k, { ...it });
            }
          });
          const consolidatedItems = Array.from(mergedItemsMap.values());
          const totalConsolidado = consolidatedItems.reduce((sum: number, i: any) => sum + (Number(i.total_costo) || 0), 0);

          // Determinar proveedor_id numérico: preferir maestro, si no usar el ya guardado.
          const resolvedProvId = provObj?.id
            ? Number(provObj.id)
            : (existingOrder?.proveedor_id && existingOrder.proveedor_id !== ''
                ? Number(existingOrder.proveedor_id)
                : null);

          const pedidoData: any = {
            id: orderId,
            admin_id: session.admin_id,
            proveedor: provObj ? provObj.razon_social : nombreProv,
            items: consolidatedItems,
            total: totalConsolidado,
            fecha: targetDateOnly,
            presupuesto_id: pId,
            estado: existingOrder ? existingOrder.estado : 'Pendiente',
            proveedor_direccion: provObj?.direccion || (existingOrder?.proveedor_direccion || ""),
            proveedor_telefono: provObj?.telefono || (existingOrder?.proveedor_telefono || ""),
            proveedor_localidad: provObj?.localidad || (existingOrder?.proveedor_localidad || ""),
            proveedor_id: resolvedProvId
          };

          const saveResp = await safeFetch(`${API_URL}?action=save&table=pedidos&admin_id=${session.admin_id}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }, 
            body: JSON.stringify(pedidoData)
          });

          // Mantener el snapshot local sincronizado para que iteraciones posteriores
          // (y re-guardados consecutivos) vean el estado actualizado.
          const savedId = orderId || saveResp?.last_id;
          if (savedId) {
            const idx = currentOrders.findIndex((o: any) => String(o.id) === String(savedId));
            const updatedOrder = { ...pedidoData, id: savedId, items: consolidatedItems };
            if (idx >= 0) currentOrders[idx] = updatedOrder;
            else currentOrders.push(updatedOrder);
          }
        }
      }

      setIsCreating(false); 
      setEditingItem(null);
      addToast("Operación finalizada");
      await syncData(); 
    } catch (e: any) { 
      addToast(e.message, "error"); 
    } finally { 
      setIsSyncing(false); 
    }
  };

  const handleMassivePriceUpdate = async (params: any) => {
    if (!session?.admin_id) return;
    setIsSyncing(true);
    try {
      for (const id of params.articleIds) {
        const art = data.articles.find((a: any) => String(a.id) === String(id));
        if (!art) continue;

        let newCosto = Number(art.costo);
        let newVenta = Number(art.precio_venta);
        const margin = Number(art.porcentaje) || 0;
        const val = params.value;

        if (params.method === 'porcentaje') {
          const factor = params.type === 'aumento' ? (1 + val / 100) : (1 - val / 100);
          if (params.target === 'costo') {
            newCosto = Number(art.costo) * factor;
            newVenta = newCosto * (1 + margin / 100);
          } else if (params.target === 'precio_venta') {
            newVenta = Number(art.precio_venta) * factor;
          } else {
            newCosto = Number(art.costo) * factor;
            newVenta = Number(art.precio_venta) * factor;
          }
        } else {
          newCosto = val;
          newVenta = Math.round(val * (1 + margin / 100));
        }

        await safeFetch(`${API_URL}?action=save&table=articulos&admin_id=${session.admin_id}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...art, costo: newCosto, precio_venta: newVenta })
        });
      }
      addToast("Precios actualizados masivamente");
      setIsUpdatingPrices(false);
      await syncData();
    } catch (e: any) {
      addToast(e.message, "error");
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDelete = async (table: string, id: any) => {
    if (!session?.admin_id || !id) return;
    
    setConfirmModal({
      isOpen: true,
      title: 'Confirmar Eliminación',
      message: '¿Está completamente seguro de eliminar este registro? Esta acción no se puede deshacer.',
      onConfirm: async () => {
        setIsSyncing(true);
        try {
          if (table === 'presupuestos' || table === 'presupuesto') {
            await cleanupOrdersFromBudget(id);
          }
          const result = await safeFetch(`${API_URL}?action=delete&table=${table}&id=${id}&admin_id=${session.admin_id}`);
          if (result.error) throw new Error(result.error);
          addToast("Eliminado correctamente");
          await syncData();
        } catch (e: any) {
          addToast(e.message, "error");
        } finally {
          setIsSyncing(false);
          setConfirmModal(null);
        }
      }
    });
  };

  const handleLogout = () => { sessionStorage.removeItem('gestor_mas_session'); setSession(null); };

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
                 {currentView === ViewState.ARTICULOS && <ArticleForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('articulos', p)} providers={data.providers} articles={data.articles} addToast={addToast} />}
                 {currentView === ViewState.CLIENTES_MANTENIMIENTO && <ClientForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('clientes', p)} agents={data.agents} transporters={data.transporters} addToast={addToast} />}
                 {currentView === ViewState.VENTAS && <InvoiceFormSimple onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('presupuestos', p)} nextId={data.budgets.length + 1} clients={data.clients} articles={data.articles} agents={data.agents} addToast={addToast} />}
                 {currentView === ViewState.PEDIDOS && <SupplierOrderForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('pedidos', p)} articles={data.articles} providers={data.providers} addToast={addToast} />}
                 {currentView === ViewState.PROVEEDORES && <ProviderForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('proveedores', p)} addToast={addToast} />}
                 {currentView === ViewState.AGENTE_MANTENIMIENTO && <AgentForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('agentes', p)} addToast={addToast} />}
                 {currentView === ViewState.TRANSPORTISTA && <TransporterForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('transportistas', p)} addToast={addToast} />}
                 {currentView === ViewState.USUARIOS && <UserForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('usuarios', p)} addToast={addToast} />}
              </>
            ) : (
              <>
                {currentView === ViewState.PANEL && <Dashboard budgets={data.budgets} orders={data.orders} clients={data.clients} userName={session.nombre} userRole={session.rol} onNavigateToFollowUp={() => setCurrentView(ViewState.CLIENTES_SEGUIMIENTO)} />}
                {currentView === ViewState.ARTICULOS && (
                  <>
                    <GenericTable 
                      title="Inventario" 
                      columns={['Detalle', 'Categoría', 'Costo', 'Venta', 'Porcentaje', 'Fecha Modificación']} 
                      data={data.articles} 
                      onAdd={() => setIsCreating(true)} 
                      onEdit={setEditingItem} 
                      onDelete={(it) => handleDelete('articulos', it.id)} 
                      enableDateFilter={false} 
                      showSearch={true} 
                      searchTerm={inventorySearchTerm}
                      onSearchChange={setInventorySearchTerm}
                      currentPage={currentPage} 
                      onPageChange={setCurrentPage}
                      afterAddContent={
                        <>
                          <button onClick={() => setIsScanningSearch(true)} className="h-11 px-4 bg-emerald-600 text-white rounded-xl flex items-center justify-center shadow-xl active:scale-90 transition-all shrink-0">
                            <Camera size={18} />
                          </button>
                          <button onClick={() => setIsUpdatingPrices(true)} className="h-11 px-4 bg-slate-900 text-emerald-400 rounded-xl flex items-center justify-center shadow-xl active:scale-90 transition-all shrink-0">
                            <TrendingUp size={18} />
                          </button>
                        </>
                      }
                    />
                    {isScanningSearch && (
                      <BarcodeScanner 
                        onScan={(code) => { setInventorySearchTerm(code); setIsScanningSearch(false); }} 
                        onClose={() => setIsScanningSearch(false)} 
                      />
                    )}
                    {isUpdatingPrices && (
                      <PriceUpdatePanel 
                        onCancel={() => setIsUpdatingPrices(false)} 
                        onApply={handleMassivePriceUpdate} 
                        articles={data.articles} 
                        providers={data.providers}
                        addToast={addToast}
                      />
                    )}
                  </>
                )}
                {currentView === ViewState.VENTAS && (
                  <GenericTable 
                    title="Ventas y Presupuestos" 
                    columns={['Nombre Comercial', 'Dirección', 'Teléfono', 'Localidad', 'Importe Total', 'Fecha de Modificación', 'Estado']} 
                    data={data.budgets.filter((b: any) => String(b.fecha || '').split(' ')[0] === selectedVentaDate)} 
                    onAdd={() => setIsCreating(true)} 
                    onEdit={setEditingItem} 
                    onDelete={(it) => handleDelete('presupuestos', it.presupuesto_id || it.id)}
                    enableDateFilter={true} 
                    selectedDate={selectedVentaDate} 
                    onDateChange={setSelectedVentaDate} 
                    enableSelection={true} 
                    selectedIds={selectedBudgetIds} 
                    onSelectionChange={setSelectedBudgetIds} 
                    showSearch={true} 
                    currentPage={currentPage} 
                    onPageChange={setCurrentPage} 
                    beforeDateContent={
                      <div className="bg-white/10 px-4 py-2 rounded-xl border border-white/10 backdrop-blur-md flex flex-col items-center justify-center min-w-[100px] mr-2">
                        <span className="text-[7px] font-black uppercase tracking-widest opacity-60">Total Día</span>
                        <span className="text-[10px] font-black">$ {formatCurrency(totalVentasDia)}</span>
                      </div>
                    }
                    afterAddContent={selectedBudgetIds.length > 0 && (<button onClick={() => { const selectedSales = data.budgets.filter((b: any) => selectedBudgetIds.includes(b.presupuesto_id || b.id)); generateSalesPDF(selectedSales, { companyData: data.empresa?.[0], printOnly: true }); }} className="h-11 px-4 bg-blue-600 text-white rounded-xl flex items-center justify-center gap-2 shadow-xl font-black text-[10px] uppercase active:scale-95 transition-all"><Printer size={18} /><span>Imprimir ({selectedBudgetIds.length})</span></button>)} 
                  />
                )}
                {currentView === ViewState.PEDIDOS && (
                  <GenericTable 
                    title="Pedidos Compra" 
                    columns={['Nombre', 'Dirección', 'Total', 'Fecha', 'Estado']} 
                    data={data.orders.filter((o: any) => String(o.fecha || '').split(' ')[0] === selectedOrderDate)} 
                    onEdit={setEditingItem} 
                    onDelete={(it) => handleDelete('pedidos', it.id)}
                    enableDateFilter={true} 
                    selectedDate={selectedOrderDate} 
                    onDateChange={setSelectedOrderDate} 
                    showSearch={true} 
                    enableSelection={true} 
                    selectedIds={selectedOrderIds} 
                    onSelectionChange={setSelectedOrderIds} 
                    currentPage={currentPage} 
                    onPageChange={setCurrentPage} 
                    beforeDateContent={
                      <div className="bg-white/10 px-4 py-2 rounded-xl border border-white/10 backdrop-blur-md flex flex-col items-center justify-center min-w-[100px] mr-2">
                        <span className="text-[7px] font-black uppercase tracking-widest opacity-60">Total Día</span>
                        <span className="text-[10px] font-black">$ {formatCurrency(totalPedidosDia)}</span>
                      </div>
                    }
                    afterAddContent={selectedOrderIds.length > 0 && (<button onClick={() => { const selectedOrders = data.orders.filter((o: any) => selectedOrderIds.includes(o.id)); generateOrderPDF(selectedOrders, { companyData: data.empresa?.[0], printOnly: true }); }} className="h-11 px-4 bg-blue-600 text-white rounded-xl flex items-center justify-center gap-2 shadow-xl font-black text-[10px] uppercase active:scale-95 transition-all"><Printer size={18} /><span>Imprimir ({selectedOrderIds.length})</span></button>)}
                  />
                )}
                {currentView === ViewState.CLIENTES_MANTENIMIENTO && <GenericTable title="Cartera de Clientes" columns={['Nombre Comercial', 'Dirección', 'Teléfono', 'Localidad', 'Fecha']} data={data.clients} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => handleDelete('clientes', it.id)} enableDateFilter={false} showSearch={true} currentPage={currentPage} onPageChange={setCurrentPage} />}
                {currentView === ViewState.CLIENTES_SEGUIMIENTO && <ClientFollowUpView clients={data.clients} budgets={data.budgets} session={session} addToast={addToast} />}
                {currentView === ViewState.PROVEEDORES && <GenericTable title="Proveedores" columns={['Nombre', 'Dirección', 'Teléfono', 'Localidad', 'Forma de Pago']} data={data.providers} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => handleDelete('proveedores', it.id)} enableDateFilter={false} showSearch={true} currentPage={currentPage} onPageChange={setCurrentPage} />}
                {currentView === ViewState.AGENTE_MANTENIMIENTO && <GenericTable title="Agentes" columns={['Nombre', 'Zona', 'Comision']} data={data.agents} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => handleDelete('agentes', it.id)} enableDateFilter={false} showSearch={true} currentPage={currentPage} onPageChange={setCurrentPage} />}
                {currentView === ViewState.TRANSPORTISTA && <GenericTable title="Transportistas" columns={['Empresa', 'Telefono', 'Patente']} data={data.transporters} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => handleDelete('transportistas', it.id)} enableDateFilter={false} showSearch={true} currentPage={currentPage} onPageChange={setCurrentPage} />}
                {currentView === ViewState.USUARIOS && <UserForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('usuarios', p)} addToast={addToast} />}
                {currentView === ViewState.CAJA && <CajaView budgets={data.budgets} addToast={addToast} />}
                {currentView === ViewState.ESTADISTICAS && <StatisticsView budgets={data.budgets} articles={data.articles} orders={data.orders} clients={data.clients} providers={data.providers} />}
                {currentView === ViewState.AGENTE && <AiAssistant businessData={data} />}
                {currentView === ViewState.EMPRESA && <CompanyForm session={session} addToast={addToast} />}
                {currentView === ViewState.LIQUIDACION && <SettlementView agents={data.agents} clients={data.clients} sales={data.budgets} />}
              </>
            )}
          </div>
        </div>
      </main>

      <ConfirmDialog 
        isOpen={!!confirmModal}
        title={confirmModal?.title || ''}
        message={confirmModal?.message || ''}
        onConfirm={confirmModal?.onConfirm || (() => {})}
        onCancel={() => setConfirmModal(null)}
      />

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