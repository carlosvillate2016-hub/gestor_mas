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
import { Menu, RefreshCw, Loader2, LogOut, Printer } from 'lucide-react';
import { generateOrderPDF } from './lib/pdfGenerator';
import { generateSalesPDF } from './lib/salesPdfGenerator';

const API_URL = './api.php';

const App: React.FC = () => {
  const [session, setSession] = useState<any>(null);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [currentView, setCurrentView] = useState<ViewState>(ViewState.PANEL);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [toasts, setToasts] = useState<any[]>([]);
  const [selectedOrderDate, setSelectedOrderDate] = useState(new Date().toISOString().split('T')[0]);
  
  // Estados para selección múltiple
  const [selectedOrderIds, setSelectedOrderIds] = useState<any[]>([]);
  const [selectedBudgetIds, setSelectedBudgetIds] = useState<any[]>([]);

  const [data, setData] = useState<any>({ 
    agents: [], transporters: [], clients: [], providers: [], 
    articles: [], budgets: [], orders: [], users: [] 
  });

  const clearSession = () => {
    localStorage.removeItem('gestor_mas_session');
    setSession(null);
  };

  const checkSession = () => {
    try {
      const saved = localStorage.getItem('gestor_mas_session');
      if (saved) return JSON.parse(saved);
      return null;
    } catch (e) {
      clearSession();
      return null;
    }
  };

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
    
    const tables = targetTable ? [targetTable] : ['agentes', 'transportistas', 'clientes', 'proveedores', 'articulos', 'presupuestos', 'pedidos', 'usuarios', 'configuracion'];
    const map: any = { 
      agentes: 'agents', 
      transportistas: 'transporters', 
      clientes: 'clients', 
      proveedores: 'providers', 
      articulos: 'articles', 
      presupuestos: 'budgets', 
      pedidos: 'orders', 
      usuarios: 'users' 
    };

    try {
      const results = await Promise.all(tables.map(async (t) => {
        const url = `${API_URL}?action=fetch&table=${t}&admin_id=${session.admin_id}`;
        try {
          const response = await fetch(url);
          const result = await response.json();
          if (result.error) throw new Error(result.error);
          return result;
        } catch (error: any) {
          return { error: error.message, table: t };
        }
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
      addToast("Error al sincronizar datos", "error");
    } finally { 
      setIsSyncing(false); 
    }
  }, [session]);

  useEffect(() => {
    const existingSession = checkSession();
    if (existingSession && existingSession.admin_id) {
      setSession(existingSession);
    } else {
      clearSession();
    }
    setIsAuthChecking(false);
  }, []);

  useEffect(() => {
    if (session && session.admin_id) syncData();
  }, [session, syncData]);

  // Limpiar selecciones al cambiar de vista
  useEffect(() => {
    setSelectedOrderIds([]);
    setSelectedBudgetIds([]);
  }, [currentView]);

  const handleSave = async (table: string, payload: any) => {
    if (!session) return;
    setIsSyncing(true);
    try {
      const res = await fetch(`${API_URL}?action=save&table=${table}&admin_id=${session.admin_id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result = await res.json();
      if (result.error) throw new Error(result.error);
      addToast("Guardado con éxito");
      setIsCreating(false);
      setEditingItem(null);
      syncData();
    } catch (e: any) { addToast(e.message, "error"); }
    finally { setIsSyncing(false); }
  };

  const handleEditPresupuesto = async (item: any) => {
    if (!session) return;
    try {
      const response = await fetch(`${API_URL}?action=fetch&table=presupuestos&id=${item.presupuesto_id}&admin_id=${session.admin_id}`);
      const result = await response.json();
      if (result.error) {
        addToast("Error al cargar presupuesto", "error");
        return;
      }
      setEditingItem(result);
      setIsCreating(true);
    } catch (e: any) {
      addToast("Error al cargar presupuesto", "error");
    }
  };

  const handleDelete = async (table: string, id: any) => {
    if (!session) return;
    setIsSyncing(true);
    try {
      const res = await fetch(`${API_URL}?action=delete&table=${table}&id=${id}&admin_id=${session.admin_id}`);
      const result = await res.json();
      if (result.error) throw new Error(result.error);
      addToast("Eliminado");
      syncData();
    } catch (e: any) { addToast(e.message, "error"); }
    finally { setIsSyncing(false); }
  };

  const filteredOrders = useMemo(() => {
    return (data.orders || []).filter((o: any) => (o.fecha || '').split('T')[0] === selectedOrderDate);
  }, [data.orders, selectedOrderDate]);

  const handlePrintOrders = () => {
    const toPrint = filteredOrders.filter((o: any) => selectedOrderIds.includes(o.id));
    if (toPrint.length === 0) return;
    generateOrderPDF(toPrint, { printOnly: true });
  };

  const handlePrintSales = () => {
    const toPrint = (data.budgets || []).filter((b: any) => selectedBudgetIds.includes(b.presupuesto_id || b.id));
    if (toPrint.length === 0) return;
    generateSalesPDF(toPrint, { printOnly: true });
  };

  if (isAuthChecking) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-[#F3CF7A]">
        <Loader2 className="animate-spin text-emerald-700 mb-4" size={60} />
        <p className="text-[10px] font-black uppercase tracking-widest text-emerald-800">Cargando Sistema...</p>
      </div>
    );
  }

  if (!session) {
    return <LoginForm onLoginSuccess={(u) => { 
      localStorage.setItem('gestor_mas_session', JSON.stringify(u));
      setSession(u); 
    }} />;
  }

  return (
    <div className="h-screen w-full flex bg-[#F3CF7A] overflow-hidden">
      <Sidebar currentView={currentView} onChangeView={setCurrentView} isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} onLogout={handleLogout} />
      
      <main className="flex-1 flex flex-col min-w-0 h-full relative">
        <header className="h-14 lg:h-16 glass px-4 flex items-center justify-between z-40 border-b border-black/5 shrink-0 pt-safe">
          <div className="flex items-center gap-3">
            <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 text-emerald-700 hover:bg-emerald-600/20 rounded-xl transition-all active:scale-95">
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-emerald-600 rounded-xl flex items-center justify-center shadow-lg">
                <span className="text-white font-black text-sm">GM</span>
              </div>
              <h1 className="text-sm lg:text-base font-black text-slate-900 tracking-tighter uppercase italic">GESTOR_MAS</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => syncData()} className={`p-2 bg-white rounded-xl shadow-sm hover:shadow-md transition-all active:scale-95 ${isSyncing ? 'animate-spin' : ''}`}>
              <RefreshCw size={16} />
            </button>
            <button onClick={handleLogout} className="p-2 bg-white rounded-xl shadow-sm hover:shadow-md text-rose-600 transition-all active:scale-95">
              <LogOut size={16} />
            </button>
          </div>
        </header>
        
        <div className="flex-1 overflow-y-auto p-2 lg:p-6 pb-24 lg:pb-6 scrollbar-hide">
          <div className="max-w-7xl mx-auto">
            {isCreating || editingItem ? (
              <div className="animate-m3-sheet">
                 {currentView === ViewState.ARTICULOS && <ArticleForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('articulos', p)} providers={data.providers} articles={data.articles} />}
                 {(currentView === ViewState.CLIENTES || currentView === ViewState.CLIENTES_MANTENIMIENTO) && <ClientForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('clientes', p)} agents={data.agents} transporters={data.transporters} />}
                 {currentView === ViewState.VENTAS && <InvoiceFormSimple onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('presupuestos', p)} nextId={data.budgets.length+1} clients={data.clients} articles={data.articles} agents={data.agents} />}
                 {currentView === ViewState.PEDIDOS && <SupplierOrderForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('pedidos', p)} articles={data.articles} providers={data.providers} />}
                 {currentView === ViewState.PROVEEDORES && <ProviderForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('proveedores', p)} />}
                 {currentView === ViewState.AGENTE_MANTENIMIENTO && <AgentForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('agentes', p)} />}
                 {currentView === ViewState.TRANSPORTISTA && <TransporterForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('transportistas', p)} />}
                 {currentView === ViewState.USUARIOS && <UserForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('usuarios', p)} />}
              </div>
            ) : (
              <>
                {currentView === ViewState.PANEL && <Dashboard budgets={data.budgets} orders={data.orders} clients={data.clients} userName={session.nombre} userRole={session.rol} onNavigateToFollowUp={() => setCurrentView(ViewState.CLIENTES_SEGUIMIENTO)} />}
                {currentView === ViewState.ARTICULOS && <GenericTable title="Inventario" columns={['Detalle', 'Costo', 'Venta', 'Fecha de Modificación']} data={data.articles} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => handleDelete('articulos', it.id)} enableDateFilter={false} showSearch={true} />}
                
                {currentView === ViewState.VENTAS && (
                  <GenericTable 
                    title="Ventas y Facturación" 
                    columns={['Numero', 'Fecha', 'Cliente', 'Total', 'Estado']} 
                    data={data.budgets} 
                    onAdd={() => setIsCreating(true)} 
                    onEdit={handleEditPresupuesto} 
                    onDelete={(it) => handleDelete('presupuestos', it.presupuesto_id)}
                    showSearch={false}
                    enableSelection={true}
                    selectedIds={selectedBudgetIds}
                    onSelectionChange={setSelectedBudgetIds}
                    extraHeaderContent={
                      selectedBudgetIds.length > 0 && (
                        <button 
                          onClick={handlePrintSales}
                          className="p-3 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-all active:scale-90 border border-white/20 flex items-center gap-2"
                          title="Imprimir seleccionados"
                        >
                          <Printer size={20} />
                          <span className="text-[10px] font-black uppercase">Imprimir ({selectedBudgetIds.length})</span>
                        </button>
                      )
                    }
                  />
                )}
                
                {currentView === ViewState.CLIENTES_MANTENIMIENTO && <GenericTable title="Mantenimiento de Clientes" columns={['Nombre Comercial', 'Dirección', 'Teléfono', 'Localidad', 'Fecha de Creación']} data={data.clients} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => handleDelete('clientes', it.id)} enableDateFilter={false} showSearch={true} />}
                {currentView === ViewState.CLIENTES_SEGUIMIENTO && <ClientFollowUpView clients={data.clients} budgets={data.budgets} />}

                {currentView === ViewState.PROVEEDORES && <GenericTable title="Proveedores" columns={['Nombre', 'Dirección', 'Teléfono', 'Localidad', 'Forma de Pago']} data={data.providers} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => handleDelete('proveedores', it.id)} enableDateFilter={false} showSearch={true} />}
                
                {currentView === ViewState.PEDIDOS && (
                  <GenericTable 
                    title="Pedidos Compra" 
                    columns={['Proveedor', 'Total', 'Fecha', 'Estado']} 
                    data={filteredOrders} 
                    onEdit={setEditingItem} 
                    onDelete={(it) => handleDelete('pedidos', it.id)}
                    selectedDate={selectedOrderDate}
                    onDateChange={setSelectedOrderDate}
                    showSearch={false}
                    enableSelection={true}
                    selectedIds={selectedOrderIds}
                    onSelectionChange={setSelectedOrderIds}
                    extraHeaderContent={
                      filteredOrders.length > 0 && (
                        <div className="flex items-center gap-4">
                          {selectedOrderIds.length > 0 && (
                            <button 
                              onClick={handlePrintOrders}
                              className="p-3 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-all active:scale-90 border border-white/20 flex items-center gap-2"
                              title="Imprimir seleccionados"
                            >
                              <Printer size={20} />
                              <span className="text-[10px] font-black uppercase">Imprimir ({selectedOrderIds.length})</span>
                            </button>
                          )}
                          <div className="bg-black/20 px-5 py-3 rounded-2xl border border-white/5 flex flex-col items-end">
                            <span className="text-[7px] font-black text-emerald-300 uppercase tracking-widest">Total Pedidos</span>
                            <span className="text-xs font-black text-white">$ {(filteredOrders.reduce((acc: number, o: any) => acc + (Number(o.total) || 0), 0)).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
                          </div>
                        </div>
                      )
                    }
                  />
                )}

                {currentView === ViewState.AGENTE_MANTENIMIENTO && <GenericTable title="Agentes" columns={['Nombre', 'Zona', 'Comision']} data={data.agents} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => handleDelete('agentes', it.id)} enableDateFilter={false} showSearch={true} />}
                {currentView === ViewState.TRANSPORTISTA && <GenericTable title="Transportistas" columns={['Empresa', 'Telefono', 'Patente']} data={data.transporters} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => handleDelete('transportistas', it.id)} enableDateFilter={false} showSearch={true} />}
                {currentView === ViewState.USUARIOS && <GenericTable title="Usuarios de Sistema" columns={['Nombre', 'Email', 'Rol']} data={data.users} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => handleDelete('usuarios', it.id)} enableDateFilter={false} showSearch={true} />}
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
    </div>
  );
};

export default App;