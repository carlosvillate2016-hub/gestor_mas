import React, { useState } from 'react';
import { Package, X } from 'lucide-react';

interface DetallePedidoCellProps {
  items: any;
}

const DetallePedidoCell: React.FC<DetallePedidoCellProps> = ({ items }) => {
  const [show, setShow] = useState(false);
  
  let listaItems = [];
  try {
    listaItems = typeof items === 'string' ? JSON.parse(items) : (Array.isArray(items) ? items : []);
  } catch (e) {
    listaItems = [];
  }

  if (listaItems.length === 0) return <span className="text-[10px] font-bold text-slate-300 uppercase">Sin ítems</span>;

  return (
    <div className="relative">
      <button 
        onClick={(e) => {
            e.stopPropagation();
            setShow(!show);
        }}
        className="px-3 py-1.5 bg-emerald-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-md active:scale-95 transition-all flex items-center gap-2"
      >
        <Package size={12} />
        {show ? 'Cerrar' : `${listaItems.length} Productos`}
      </button>

      {show && (
        <div className="absolute right-0 lg:left-0 z-[100] bg-white border border-black/5 shadow-2xl p-5 mt-2 min-w-[320px] rounded-[2rem] animate-m3-sheet">
          <div className="flex justify-between items-center mb-3 pb-2 border-b border-slate-50">
             <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Detalle del Pedido</h4>
             <button onClick={() => setShow(false)} className="text-slate-300 hover:text-rose-500"><X size={14}/></button>
          </div>
          <div className="max-h-[250px] overflow-y-auto scrollbar-hide">
              <table className="w-full text-[10px] border-collapse">
                <thead>
                  <tr>
                    <th className="text-left py-2 font-black text-slate-400 uppercase">Cant</th>
                    <th className="text-left py-2 font-black text-slate-400 uppercase">Descripción</th>
                    <th className="text-right py-2 font-black text-slate-400 uppercase">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {listaItems.map((item: any, idx: number) => (
                    <tr key={idx}>
                      <td className="py-2 font-bold text-slate-600">{item.cantidad}</td>
                      <td className="py-2 font-bold text-slate-800 uppercase truncate max-w-[140px]">{item.descripcion}</td>
                      <td className="py-2 text-right font-black text-emerald-600">${Number(item.total_costo || item.totalLinea || 0).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default DetallePedidoCell;