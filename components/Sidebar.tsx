import React, { useState, memo } from 'react';
import { 
  LayoutDashboard, Settings, Users, Truck, Package, ShoppingCart, 
  ChevronDown, ChevronRight, X, Briefcase, CreditCard, 
  Calculator, UserCog, Database, FileText, Sparkles, Building, Wallet,
  BarChart3, UserPlus, SearchCheck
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
  // Todos los menús inician contraídos
  const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>({
    'ADMINISTRACION': false,
    'FACTURACION': false,
    'CONFIGURACION': false,
    'CLIENTES': false
  });

  const collapseAll = () => {
    setExpandedMenus({
      'ADMINISTRACION': false,
      'FACTURACION': false,
      'CONFIGURACION': false,
      'CLIENTES': false
    });
  };

  const toggleMenu = (menu: string) => {
    setExpandedMenus(p => ({ 
      'ADMINISTRACION': false,
      'FACTURACION': false,
      'CONFIGURACION': false,
      'CLIENTES': false,
      [menu]: !p[menu] 
    }));
  };

  const handleNavigation = (view: ViewState) => {
    onChangeView(view);
    collapseAll(); // Contraer menús al navegar
    if (window.innerWidth < 1024) setIsOpen(false);
  };

  const MenuItem = ({ icon: Icon, label, view, hasSub, menuKey }: any) => {
    const isActive = view === currentView;
    const isExpanded = menuKey ? expandedMenus[menuKey] : false;

    return (
      <div className="mb-1 px-3">
        <button
          onClick={() => {
            if (hasSub && menuKey) toggleMenu(menuKey);
            else if (view) handleNavigation(view);
          }}
          className={`w-full flex items-center justify-between px-5 py-4 text-sm transition-all rounded-[1.8rem] active:scale-95
            ${isActive ? 'bg-emerald-600 text-white font-black shadow-lg' : 'text-emerald-900 hover:bg-emerald-200/50 font-bold'}`}
        >
          <div className="flex items-center gap-4">
            <Icon size={22} strokeWidth={isActive ? 3 : 2} className={isActive ? 'text-white' : 'text-emerald-700/70'} />
            <span className="tracking-tight uppercase text-[11px]">{label}</span>
          </div>
          {hasSub && (isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />)}
        </button>
      </div>
    );
  };

  const SubMenuItem = ({ label, view, icon: Icon }: any) => (
    <button
      onClick={() => handleNavigation(view)}
      className={`w-full text-left pl-14 pr-4 py-3 text-[10px] font-black uppercase tracking-widest transition-all rounded-2xl flex items-center gap-3 active:scale-95
        ${currentView === view ? 'text-emerald-900 bg-emerald-300/40' : 'text-emerald-800/70 hover:text-emerald-900 hover:bg-emerald-200/50'}`}
    >
      {Icon && <Icon size={14} />}
      {label}
    </button>
  );

  return (
    <>
      {isOpen && <div className="fixed inset-0 bg-black/40 z-[60] lg:hidden backdrop-blur-sm" onClick={() => setIsOpen(false)} />}
      <div className={`fixed inset-y-0 left-0 w-72 bg-[#D1FAE5] z-[70] transition-transform duration-500 ease-in-out shadow-2xl flex flex-col lg:static lg:translate-x-0 lg:shadow-none border-r border-emerald-200/30 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="h-24 flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-700 rounded-2xl flex items-center justify-center text-white font-black shadow-lg">GM</div>
            <div className="flex flex-col">
              <span className="font-black tracking-tighter text-xl text-emerald-900 leading-none">GESTOR-MAS</span>
              <span className="text-[8px] font-black tracking-[0.3em] text-emerald-700 uppercase">System Plus v.1.0.21</span>
            </div>
          </div>
          <button className="text-emerald-800 hover:bg-emerald-200 p-2 rounded-xl lg:hidden" onClick={() => setIsOpen(false)}><X size={24} /></button>
        </div>

        <div className="flex-1 overflow-y-auto py-4 space-y-1 scrollbar-hide pb-20">
          <MenuItem icon={LayoutDashboard} label="Inicio" view={ViewState.PANEL} />
          
          <MenuItem icon={Briefcase} label="Administración" hasSub menuKey="ADMINISTRACION" />
          {expandedMenus['ADMINISTRACION'] && (
            <div className="space-y-1 px-3">
              <SubMenuItem label="Estadísticas" view={ViewState.ESTADISTICAS} icon={BarChart3} />
              <SubMenuItem label="Caja Diaria" view={ViewState.CAJA} icon={Wallet} />
              <SubMenuItem label="Agentes" view={ViewState.AGENTE_MANTENIMIENTO} icon={UserCog} />
              <SubMenuItem label="Liquidación" view={ViewState.LIQUIDACION} icon={Calculator} />
              <SubMenuItem label="Logística" view={ViewState.TRANSPORTISTA} icon={Truck} />
            </div>
          )}
          
          <MenuItem icon={Users} label="Clientes" hasSub menuKey="CLIENTES" />
          {expandedMenus['CLIENTES'] && (
            <div className="space-y-1 px-3">
              <SubMenuItem label="Mantenimiento" view={ViewState.CLIENTES_MANTENIMIENTO} icon={UserPlus} />
              <SubMenuItem label="Seguimiento" view={ViewState.CLIENTES_SEGUIMIENTO} icon={SearchCheck} />
            </div>
          )}

          <MenuItem icon={Truck} label="Proveedores" view={ViewState.PROVEEDORES} />
          <MenuItem icon={Package} label="Inventario" view={ViewState.ARTICULOS} />
          <MenuItem icon={ShoppingCart} label="Pedidos Compra" view={ViewState.PEDIDOS} />
          
          <MenuItem icon={CreditCard} label="Ventas" hasSub menuKey="FACTURACION" />
          {expandedMenus['FACTURACION'] && (
            <div className="space-y-1 px-3">
              <SubMenuItem label="Presupuestos" view={ViewState.VENTAS} icon={FileText} />
            </div>
          )}
          
          <MenuItem icon={Settings} label="Configuración" hasSub menuKey="CONFIGURACION" />
          {expandedMenus['CONFIGURACION'] && (
            <div className="space-y-1 px-3">
              <SubMenuItem label="Datos Empresa" view={ViewState.EMPRESA} icon={Building} />
              <SubMenuItem label="Usuarios" view={ViewState.USUARIOS} icon={Users} />
              <SubMenuItem label="Sistema SQL" view={ViewState.SQL} icon={Database} />
            </div>
          )}

          <div className="pt-6 mt-6 border-t border-emerald-200/50">
            <MenuItem icon={Sparkles} label="Asistente IA" view={ViewState.AGENTE} />
          </div>
        </div>
      </div>
    </>
  );
};

export default memo(Sidebar);