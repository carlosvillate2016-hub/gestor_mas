import React from 'react';
import { Home, Users, CreditCard, Package } from 'lucide-react';
import { ViewState } from '../types';

interface BottomNavProps {
  currentView: ViewState;
  onChangeView: (view: ViewState) => void;
}

const BottomNav: React.FC<BottomNavProps> = ({ currentView, onChangeView }) => {
  const tabs = [
    { view: ViewState.PANEL, icon: Home, label: 'Inicio' },
    { view: ViewState.ARTICULOS, icon: Package, label: 'Stock' },
    { view: ViewState.VENTAS, icon: CreditCard, label: 'Ventas' },
    { view: ViewState.CLIENTES_MANTENIMIENTO, icon: Users, label: 'Clientes' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-xl border-t border-slate-100 pb-safe z-50 lg:hidden shadow-[0_-10px_40px_rgba(0,0,0,0.05)]">
      <div className="flex justify-around items-center h-20 max-w-lg mx-auto px-4">
        {tabs.map((tab) => {
          const isActive = currentView === tab.view;
          
          return (
            <button
              key={tab.label}
              onClick={() => onChangeView(tab.view as ViewState)}
              className="flex flex-col items-center justify-center flex-1 h-full gap-1 transition-all active:scale-90"
            >
              <div className={`w-16 h-8 flex items-center justify-center rounded-full transition-all duration-300 ${isActive ? 'bg-emerald-100 text-emerald-900' : 'text-slate-400'}`}>
                <tab.icon size={22} strokeWidth={isActive ? 3 : 2} />
              </div>
              <span className={`text-[9px] font-black uppercase tracking-widest transition-all duration-300 ${isActive ? 'text-emerald-900 opacity-100' : 'text-slate-400 opacity-60'}`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;