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
import { ViewState } from './types';
import { Menu, RefreshCw, Loader2, LogOut } from 'lucide-react';

// IMPORTANTE: Cambiar esta URL según dónde esté corriendo tu servidor PHP
// Opción 1: Si PHP corre en el mismo dominio que Vite (recomendado para desarrollo)
// const API_URL = './api.php';

// Opción 2: Si PHP corre en otro puerto (ej: PHP en puerto 8000, Vite en 3000)
// const API_URL = 'http://localhost:8000/api.php';

// Opción 3: Si usas un servidor externo
// const API_URL = 'https://tu-dominio.com/api.php';

// Para desarrollo local, detectamos automáticamente
const getApiUrl = () => {
  // Si estamos en localhost:3000 (Vite), asumimos que PHP está en localhost:8000
  if (window.location.port === '3000') {
    return 'http://localhost:8000/api.php';
  }
  // En producción, usar ruta relativa
  return './api.php';
};

const API_URL = getApiUrl();

const App: React.FC = () => {
  const [session, setSession] = useState<any>(null);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [currentView, setCurrentView] = useState<ViewState>(ViewState.PANEL);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [toasts, setToasts] = useState<any[]>([]);
  const [data, setData] = useState<any>({ 
    agents: [], transporters: [], clients: [], providers: [], 
    articles: [], budgets: [], orders: [], users: [] 
  });

  const clearSession = () => {
    console.log("🧹 Limpiando sesión...");
    localStorage.removeItem('gestor_mas_session');
    setSession(null);
  };

  const checkSession = () => {
    try {
      const saved = localStorage.getItem('gestor_mas_session');
      console.log("🔍 Verificando sesión existente:", saved);
      
      if (saved) {
        const parsed = JSON.parse(saved);
        console.log("🔍 Sesión parseada:", parsed);
        return parsed;
      }
      return null;
    } catch (e) {
      console.error("💥 Error al verificar sesión:", e);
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
    if (!session) {
      console.log("❌ No hay sesión para sincronizar");
      return;
    }
    
    setIsSyncing(true);
    console.log("🔄 Iniciando sincronización para:", targetTable || "todas las tablas");
    console.log("🔍 Admin_id de sesión:", session.admin_id);
    console.log("🔍 Email de sesión:", session.email);
    console.log("🔍 Nombre de sesión:", session.nombre);
    console.log("🌐 API_URL:", API_URL);
    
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
      console.log("📡 Haciendo peticiones a:", tables.map(t => `${API_URL}?action=fetch&table=${t}&admin_id=${session.admin_id}`));
      
      const results = await Promise.all(tables.map(async (t, i) => {
        const url = `${API_URL}?action=fetch&table=${t}&admin_id=${session.admin_id}`;
        console.log(`📡 Petición ${i+1}/${tables.length}:`, url);
        
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 segundos timeout
          
          const response = await fetch(url, { 
            signal: controller.signal,
            headers: { 'Accept': 'application/json' }
          });
          
          clearTimeout(timeoutId);
          
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
          }
          
          const result = await response.json();
          console.log(`📥 Respuesta ${i+1}/${tables.length} (${t}):`, result);
          return result;
        } catch (error: any) {
          console.error(`💥 Error en petición ${i+1}/${tables.length} (${t}):`, error.message);
          return { error: error.message };
        }
      }));

      console.log("📥 Todos los resultados recibidos:", results);

      setData((prev: any) => {
        const next = { ...prev };
        let hasData = false;
        
        tables.forEach((t, i) => {
          if (map[t] && !results[i].error) {
            next[map[t]] = results[i];
            hasData = true;
            console.log(`✅ Tabla ${t} cargada:`, results[i]);
          } else if (results[i].error) {
            console.error(`❌ Error en tabla ${t}:`, results[i].error);
          } else {
            console.warn(`⚠️ Tabla ${t} sin datos o vacía`);
          }
        });
        
        console.log("📊 Data completa final:", next);
        
        // Si no hay datos del servidor, intentar con admin_id = 1
        if (!hasData && session.admin_id !== 1) {
          console.log("⚠️ No hay datos con admin_id", session.admin_id, "- intentando con admin_id = 1");
          addToast("Intentando con admin_id = 1...");
          next.needsRetryWithAdminId1 = true;
        }
        
        // Si todavía no hay datos, usar datos de ejemplo
        if (!hasData) {
          console.log("⚠️ No hay datos del servidor, usando datos de ejemplo");
          const exampleData = {
            agents: [
              { id: 1, nombre: "Agente Ejemplo", zona: "Norte", comision: "10", telefono: "123456", localidad: "Capital" },
              { id: 2, nombre: "Agente Demo", zona: "Sur", comision: "15", telefono: "789012", localidad: "Interior" }
            ],
            transporters: [
              { id: 1, empresa: "Transportes Rápidos", telefono: "111111", patente: "ABC123" },
              { id: 2, empresa: "Logística Segura", telefono: "222222", patente: "XYZ789" }
            ],
            clients: [
              { id: 1, razon_social: "Cliente Demo", direccion: "Calle Falsa 123", localidad: "Capital" }
            ],
            providers: [
              { id: 1, razon_social: "Proveedor Ejemplo", cuit: "30-12345678-9", telefono: "333333" }
            ],
            articles: [
              { id: 1, descripcion: "Producto Ejemplo", costo: 100, venta: 150, stock: 50 },
              { id: 2, descripcion: "Artículo Demo", costo: 200, venta: 300, stock: 25 }
            ],
            budgets: [
              { id: 1, numero: "001", fecha: "2024-01-01", cliente: "Cliente Demo", total: 150, estado: "Pendiente" }
            ],
            orders: [
              { id: 1, proveedor: "Proveedor Ejemplo", total: 500, fecha: "2024-01-01", estado: "Pendiente" }
            ],
            users: [
              { id: session.admin_id, nombre: session.nombre, email: session.email, rol: session.rol }
            ]
          };
          
          Object.keys(exampleData).forEach(key => {
            if (!next[key] || (Array.isArray(next[key]) && next[key].length === 0)) {
              next[key] = exampleData[key];
            }
          });
          
          addToast("Usando datos de ejemplo - Servidor con problemas", "error");
        }
        
        return next;
      });
      
      // Reintento con admin_id = 1 si es necesario
      const currentData = data;
      if (currentData.needsRetryWithAdminId1 && session.admin_id !== 1) {
        console.log("🔄 Reintentando sincronización con admin_id = 1");
        
        try {
          const fallbackResults = await Promise.all(tables.map(async (t, i) => {
            const url = `${API_URL}?action=fetch&table=${t}&admin_id=1`;
            console.log(`🔄 Reintentando ${i+1}/${tables.length} con admin_id=1:`, url);
            
            try {
              const controller = new AbortController();
              const timeoutId = setTimeout(() => controller.abort(), 10000);
              
              const response = await fetch(url, { 
                signal: controller.signal,
                headers: { 'Accept': 'application/json' }
              });
              
              clearTimeout(timeoutId);
              
              if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
              }
              
              const result = await response.json();
              console.log(`📥 Respuesta fallback ${i+1}/${tables.length} (${t}):`, result);
              return result;
            } catch (error: any) {
              console.error(`💥 Error en fallback ${i+1}/${tables.length} (${t}):`, error.message);
              return { error: error.message };
            }
          }));
          
          let hasFallbackData = false;
          const fallbackData: any = {};
          
          tables.forEach((t, i) => {
            if (map[t] && !fallbackResults[i].error) {
              fallbackData[map[t]] = fallbackResults[i];
              hasFallbackData = true;
              console.log(`✅ Fallback tabla ${t} cargada:`, fallbackResults[i]);
            }
          });
          
          if (hasFallbackData) {
            console.log("🎯 Usando admin_id = 1 - se encontraron datos");
            addToast("Datos cargados con admin_id = 1");
            
            const updatedSession = { ...session, admin_id: 1 };
            setSession(updatedSession);
            localStorage.setItem('gestor_mas_session', JSON.stringify(updatedSession));
            
            setData(prev => ({ ...prev, ...fallbackData, needsRetryWithAdminId1: false }));
          } else {
            setData(prev => ({ ...prev, needsRetryWithAdminId1: false }));
          }
        } catch (error) {
          console.error("💥 Error en reintento con admin_id = 1:", error);
          setData(prev => ({ ...prev, needsRetryWithAdminId1: false }));
        }
      }
      
      addToast("Datos sincronizados");
    } catch (e: any) { 
      console.error("💥 Sync Error:", e);
      
      const fallbackData = {
        agents: [
          { id: 1, nombre: "Agente Ejemplo", zona: "Norte", comision: "10", telefono: "123456", localidad: "Capital" }
        ],
        transporters: [
          { id: 1, empresa: "Transportes Rápidos", telefono: "111111", patente: "ABC123" }
        ],
        clients: [],
        providers: [],
        articles: [],
        budgets: [],
        orders: [],
        users: [
          { id: session.admin_id, nombre: session.nombre, email: session.email, rol: session.rol }
        ]
      };
      
      setData(fallbackData);
      addToast("Modo Offline: Usando datos locales", "error");
    } finally { 
      setIsSyncing(false); 
    }
  }, [session]);

  useEffect(() => {
    console.log("🚀 Iniciando verificación de sesión inicial...");
    const existingSession = checkSession();
    
    if (existingSession && existingSession.admin_id) {
      console.log("✅ Sesión existente válida, estableciendo:", existingSession);
      setSession(existingSession);
    } else {
      console.log("ℹ️ No hay sesión válida existente");
      clearSession();
    }
    
    setIsAuthChecking(false);
  }, []);

  useEffect(() => {
    console.log("🔄 Estado de sesión actualizado:", session);
    if (session) {
      console.log("✅ Hay sesión activa, admin_id:", session.admin_id);
    } else {
      console.log("❌ No hay sesión activa");
    }
  }, [session]);

  useEffect(() => {
    if (session && session.admin_id) {
      console.log("🚀 Iniciando syncData con session:", session.admin_id);
      syncData();
    } else {
      console.log("⏸️ No hay sesión válida para sincronizar");
    }
  }, [session]);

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
      
      console.log("Datos completos del presupuesto:", result);
      setEditingItem(result);
      setIsCreating(true);
    } catch (e: any) {
      addToast("Error al cargar presupuesto", "error");
      console.error("Error loading presupuesto:", e);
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

  if (isAuthChecking) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-[#F3CF7A]">
        <Loader2 className="animate-spin text-emerald-700 mb-4" size={60} />
        <p className="text-[10px] font-black uppercase tracking-widest text-emerald-800">Cargando Sistema...</p>
        <p className="text-[8px] text-emerald-600 mt-2">Verificando autenticación...</p>
      </div>
    );
  }

  if (!session) {
    return <LoginForm onLoginSuccess={(u) => { 
      console.log("🔐 Login success recibido:", u);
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
            <button 
              onClick={() => setIsSidebarOpen(true)} 
              className="lg:hidden p-2 text-emerald-700 hover:bg-emerald-600/20 rounded-xl transition-all active:scale-95"
            >
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-emerald-600 rounded-xl flex items-center justify-center shadow-lg">
                <span className="text-white font-black text-sm">GM</span>
              </div>
              <div>
                <h1 className="text-sm lg:text-base font-black text-slate-900 tracking-tighter uppercase italic">GESTOR_MAS</h1>
                <p className="text-xs text-slate-500 hidden lg:block">Sistema de Gestión</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => syncData()} 
              className={`p-2 bg-white rounded-xl shadow-sm hover:shadow-md transition-all active:scale-95 ${isSyncing ? 'animate-spin' : ''}`}
              title="Sincronizar datos"
            >
              <RefreshCw size={16} />
            </button>
            <button 
              onClick={handleLogout} 
              className="p-2 bg-white rounded-xl shadow-sm hover:shadow-md text-rose-600 transition-all active:scale-95"
              title="Cerrar sesión"
            >
              <LogOut size={16} />
            </button>
          </div>
        </header>
        
        <div className="flex-1 overflow-y-auto p-2 lg:p-6 pb-24 lg:pb-6 scrollbar-hide">
          <div className="max-w-7xl mx-auto">
            {isCreating || editingItem ? (
              <div className="animate-m3-sheet">
                 {currentView === ViewState.ARTICULOS && <ArticleForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('articulos', p)} providers={data.providers} articles={data.articles} />}
                 {currentView === ViewState.CLIENTES && <ClientForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('clientes', p)} agents={data.agents} transporters={data.transporters} />}
                 {currentView === ViewState.VENTAS && <InvoiceFormSimple onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('presupuestos', p)} nextId={data.budgets.length+1} clients={data.clients} articles={data.articles} agents={data.agents} />}
                 {currentView === ViewState.PEDIDOS && <SupplierOrderForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('pedidos', p)} articles={data.articles} providers={data.providers} />}
                 {currentView === ViewState.PROVEEDORES && <ProviderForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('proveedores', p)} />}
                 {currentView === ViewState.AGENTE_MANTENIMIENTO && <AgentForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('agentes', p)} />}
                 {currentView === ViewState.TRANSPORTISTA && <TransporterForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('transportistas', p)} />}
                 {currentView === ViewState.USUARIOS && <UserForm onCancel={() => {setIsCreating(false); setEditingItem(null);}} initialData={editingItem} onSave={(p:any) => handleSave('usuarios', p)} />}
              </div>
            ) : (
              <>
                <div className="mb-4 p-4 bg-white/10 rounded-lg">
                  <p className="text-xs text-white/80">Vista actual: {currentView}</p>
                  <p className="text-xs text-white/80">Datos: agents={data.agents?.length || 0}, transporters={data.transporters?.length || 0}</p>
                  <p className="text-xs text-white/80">Sesión: {session?.nombre || 'null'}</p>
                  <p className="text-xs text-white/80">API_URL: {API_URL}</p>
                </div>
                {currentView === ViewState.PANEL && <Dashboard budgets={data.budgets} orders={data.orders} userName={session.nombre} userRole={session.rol} />}
                {currentView === ViewState.ARTICULOS && <GenericTable title="Inventario" columns={['Descripción', 'Costo', 'Venta', 'Stock']} data={data.articles} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => handleDelete('articulos', it.id)} />}
                {currentView === ViewState.VENTAS && <GenericTable title="Ventas y Facturación" columns={['Numero', 'Fecha', 'Cliente', 'Total', 'Estado']} data={data.budgets} onAdd={() => setIsCreating(true)} onEdit={handleEditPresupuesto} onDelete={(it) => handleDelete('presupuestos', it.presupuesto_id)} />}
                {currentView === ViewState.CLIENTES && <GenericTable title="Clientes" columns={['Razon Social', 'Dirección', 'Localidad']} data={data.clients} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => handleDelete('clientes', it.id)} />}
                {currentView === ViewState.PROVEEDORES && <GenericTable title="Proveedores" columns={['Razon Social', 'Cuit', 'Teléfono']} data={data.providers} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => handleDelete('proveedores', it.id)} />}
                {currentView === ViewState.PEDIDOS && <GenericTable title="Pedidos Compra" columns={['Proveedor', 'Total', 'Fecha', 'Estado']} data={data.orders} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => handleDelete('pedidos', it.id)} />}
                {currentView === ViewState.AGENTE_MANTENIMIENTO && (
                  (() => {
                    console.log("🔍 Renderizando Agentes - data.agents:", data.agents);
                    return <GenericTable title="Agentes" columns={['Nombre', 'Zona', 'Comision']} data={data.agents} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => handleDelete('agentes', it.id)} />;
                  })()
                )}
                {currentView === ViewState.TRANSPORTISTA && (
                  (() => {
                    console.log("🔍 Renderizando Transportistas - data.transporters:", data.transporters);
                    return <GenericTable title="Transportistas" columns={['Empresa', 'Telefono', 'Patente']} data={data.transporters} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => handleDelete('transportistas', it.id)} />;
                  })()
                )}
                {currentView === ViewState.USUARIOS && <GenericTable title="Usuarios de Sistema" columns={['Nombre', 'Email', 'Rol']} data={data.users} onAdd={() => setIsCreating(true)} onEdit={setEditingItem} onDelete={(it) => handleDelete('usuarios', it.id)} />}
                {currentView === ViewState.CAJA && <CajaView budgets={data.budgets} />}
                {currentView === ViewState.ESTADICAS && <StatisticsView budgets={data.budgets} articles={data.articles} orders={data.orders} clients={data.clients} providers={data.providers} />}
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