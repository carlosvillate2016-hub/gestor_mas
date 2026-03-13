import React, { useState, memo } from 'react';
import { 
  LayoutDashboard, Settings, Users, Truck, Package, ShoppingCart, 
  ChevronDown, ChevronRight, X, Briefcase, CreditCard, 
  Calculator, UserCog, Database, FileText, Sparkles, Building, Wallet,
  BarChart3, List, UserPlus, SearchCheck
} from 'lucide-react';
import { ViewState } from '../types';

interface SidebarProps {
  currentView: ViewState;
  onChangeView: (view: ViewState) => void;
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  onLogout: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, onChangeView, isOpen, setIsOpen, onLogout }) => {
  const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>({
    'ADMINISTRACION': false,
    'FACTURACION': true,
    'CONFIGURACION': false,
    'CLIENTES': false
  });

  const toggleMenu = (menu: string) => {
    setExpandedMenus(p => ({
      ...p,
      [menu]: !p[menu]
    }));
  };

  const closeAllMenus = () => {
    setExpandedMenus({
      'ADMINISTRACION': false,
      'FACTURACION': false,
      'CONFIGURACION': false,
      'CLIENTES': false
    });
  };

  const MenuItem = ({ icon: Icon, label, view, hasSub, menuKey }: any) => {
    const isActive = view === currentView || (menuKey && expandedMenus[menuKey]);
    const isExpanded = menuKey ? expandedMenus[menuKey] : false;

    return (
      <div className="mb-1 px-2">
        <button
          onClick={() => {
            if (hasSub && menuKey) {
              toggleMenu(menuKey);
            } else if (view) {
              onChangeView(view);
              closeAllMenus();
              if (window.innerWidth < 1024) setIsOpen(false);
            }
          }}
          className={`w-full flex items-center justify-between px-4 py-3.5 text-sm font-medium transition-all rounded-[1.5rem] active:scale-95
            ${isActive && !hasSub ? 'bg-white text-emerald-700 shadow-xl' : 'text-emerald-100 hover:bg-emerald-700/50 hover:text-white'}`}
        >
          <div className="flex items-center gap-3">
            <Icon size={22} strokeWidth={isActive ? 3 : 2} />
            <span className="font-black tracking-tight">{label}</span>
          </div>
          {hasSub && (isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />)}
        </button>
      </div>
    );
  };

  const SubMenuItem = ({ label, view, icon: Icon, pl = "pl-14" }: any) => (
    <button
      onClick={() => {
        onChangeView(view);
        if (window.innerWidth < 1024) setIsOpen(false);
      }}
      className={`w-full text-left ${pl} pr-4 py-2.5 text-[10px] font-black uppercase tracking-widest transition-all rounded-xl flex items-center gap-2 active:scale-95
        ${currentView === view ? 'text-white bg-emerald-700/50 shadow-inner' : 'text-emerald-200 hover:text-white hover:bg-emerald-800/30'}`}
    >
      {Icon && <Icon size={14} />}
      {label}
    </button>
  );

  return (
    <>
      {isOpen && <div className="fixed inset-0 bg-black/60 z-20 lg:hidden backdrop-blur-md" onClick={() => setIsOpen(false)} />}
      <div className={`fixed inset-y-0 left-0 w-80 bg-emerald-600 z-30 transition-transform duration-500 ease-in-out shadow-2xl flex flex-col lg:static lg:translate-x-0 lg:shadow-none ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="h-20 flex items-center justify-between px-8 bg-emerald-700/50 shrink-0">
          <div className="flex items-center gap-4 text-white">
            <div className="w-10 h-10 bg-white rounded-[1rem] flex items-center justify-center text-emerald-700 font-black shadow-lg">GM</div>
            <div className="flex flex-col">
              <span className="font-black tracking-tighter text-2xl leading-none">GESTOR</span>
              <span className="text-[10px] font-black tracking-[0.3em] text-emerald-300">SYSTEM PLUS</span>
            </div>
          </div>
          <button className="text-white hover:bg-emerald-800 p-2 rounded-xl lg:hidden" onClick={() => setIsOpen(false)}><X size={28} /></button>
        </div>

        <div className="flex-1 overflow-y-auto py-6 space-y-2 scrollbar-hide pb-20">
          <MenuItem icon={LayoutDashboard} label="PANEL CONTROL" view={ViewState.PANEL} />
          
          <MenuItem icon={Briefcase} label="ADMINISTRACIÓN" hasSub menuKey="ADMINISTRACION" />
          {expandedMenus['ADMINISTRACION'] && (
            <div className="space-y-1 animate-m3-sheet">
              <SubMenuItem label="ESTADISTICAS" view={ViewState.ESTADISTICAS} icon={BarChart3} />
              <SubMenuItem label="CAJA DIARIA" view={ViewState.CAJA} icon={Wallet} />
              <SubMenuItem label="AGENTES" view={ViewState.AGENTE_MANTENIMIENTO} icon={UserCog} />
              <SubMenuItem label="LIQUIDACIÓN" view={ViewState.LIQUIDACION} icon={Calculator} />
              <SubMenuItem label="LOGÍSTICA" view={ViewState.TRANSPORTISTA} icon={Truck} />
            </div>
          )}
          
          <MenuItem icon={Users} label="CLIENTES" hasSub menuKey="CLIENTES" />
          {expandedMenus['CLIENTES'] && (
            <div className="space-y-1 animate-m3-sheet">
              <SubMenuItem label="MANTENIMIENTO" view={ViewState.CLIENTES_MANTENIMIENTO} icon={UserPlus} />
              <SubMenuItem label="SEGUIMIENTO" view={ViewState.CLIENTES_SEGUIMIENTO} icon={SearchCheck} />
            </div>
          )}

          <MenuItem icon={Truck} label="PROVEEDORES" view={ViewState.PROVEEDORES} />
          <MenuItem icon={Package} label="INVENTARIO" view={ViewState.ARTICULOS} />
          <MenuItem icon={ShoppingCart} label="PEDIDOS COMPRA" view={ViewState.PEDIDOS} />
          
          <MenuItem icon={CreditCard} label="VENTAS" hasSub menuKey="FACTURACION" />
          {expandedMenus['FACTURACION'] && (
            <div className="space-y-1 animate-m3-sheet">
              <SubMenuItem label="PRESUPUESTOS" view={ViewState.VENTAS} icon={FileText} />
            </div>
          )}
          
          <MenuItem icon={Settings} label="CONFIGURACIÓN" hasSub menuKey="CONFIGURACION" />
          {expandedMenus['CONFIGURACION'] && (
            <div className="space-y-1 animate-m3-sheet">
              <SubMenuItem label="DATOS EMPRESA" view={ViewState.EMPRESA} icon={Building} />
              <SubMenuItem label="USUARIOS" view={ViewState.USUARIOS} icon={Users} />
              <SubMenuItem label="SISTEMA SQL" view={ViewState.SQL} icon={Database} />
            </div>
          )}

          <div className="pt-4 mt-4 border-t border-emerald-500/30">
            <MenuItem icon={Sparkles} label="ASISTENTE IA" view={ViewState.AGENTE} />
          </div>
        </div>
      </div>
    </>
  );
};

export default memo(Sidebar);