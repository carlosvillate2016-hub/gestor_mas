import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { 
  X, Trash2, ShoppingCart, Loader2, Camera, Search, MapPin, 
  Package, ChevronUp, ChevronDown, DollarSign, FileText, PlusCircle, GripVertical, AlertTriangle, CheckCircle2
} from 'lucide-react';

const getLocalDate = () => {
  return new Intl.DateTimeFormat('sv-SE', { 
    timeZone: 'America/Argentina/Buenos_Aires' 
  }).format(new Date());
};

const SupplierOrderForm = ({ onCancel, onSave, initialData, articles = [], providers = [] }: any) => {
  const [formData, setFormData] = useState({ 
    id: null as number | null, 
    proveedor: '', 
    proveedor_id: null as number | null,
    proveedor_telefono: '',
    proveedor_localidad: '',
    proveedor_direccion: '',
    fecha: getLocalDate(), 
    total: 0, 
    estado: 'A Pagar',
    presupuesto_id: null as number | null
  });
  
  const [items, setItems] = useState<any[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [showProductResults, setShowProductResults] = useState(false);
  const [providerSearch, setProviderSearch] = useState('');
  const [showProviderResults, setShowProviderResults] = useState(false);
  const [showPagadoModal, setShowPagadoModal] = useState(false);
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  
  const [selection, setSelection] = useState({ id: '', bultos: 1, qty: 1, price: 0 });

  const providerSearchRef = useRef<HTMLDivElement>(null);
  const productSearchRef = useRef<HTMLDivElement>(null);

  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const width = Math.min(window.innerWidth * 0.9, 1152);
    const height = Math.min(window.innerHeight * 0.9, 800);
    const centerX = (window.innerWidth - width) / 2;
    const centerY = (window.innerHeight - height) / 2;
    setPosition({ x: Math.max(0, centerX), y: Math.max(0, centerY) });
  }, []);

  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button') || (e.target as HTMLElement).closest('input') || (e.target as HTMLElement).closest('select')) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isDragging) setPosition({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  }, [isDragging, dragStart]);

  const handleMouseUp = useCallback(() => setIsDragging(false), []);

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    } else {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    }
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, handleMouseMove, handleMouseUp]);

  useEffect(() => {
    if (initialData) {
      setFormData({ 
        id: initialData.id ? Number(initialData.id) : null, 
        proveedor: initialData.proveedor || '', 
        proveedor_id: initialData.proveedor_id ? Number(initialData.proveedor_id) : null,
        proveedor_telefono: initialData.proveedor_telefono || '',
        proveedor_localidad: initialData.proveedor_localidad || '',
        proveedor_direccion: initialData.proveedor_direccion || '',
        fecha: initialData.fecha || getLocalDate(), 
        total: Number(initialData.total) || 0, 
        estado: initialData.estado || 'A Pagar',
        presupuesto_id: initialData.presupuesto_id ? Number(initialData.presupuesto_id) : null
      });
      setProviderSearch(initialData.proveedor || '');
      let loadedItems = [];
      try { loadedItems = typeof initialData.items === 'string' ? JSON.parse(initialData.items) : (Array.isArray(initialData.items) ? initialData.items : []); } catch(e) { loadedItems = []; }
      setItems(loadedItems);
    }
  }, [initialData]);

  useEffect(() => {
    const newTotal = items.reduce((acc, it) => acc + (Number(it.totalLinea) || 0), 0);
    setFormData(prev => ({ ...prev, total: Math.round(newTotal * 100) / 100 }));
  }, [items]);

  const selectProvider = (p: any) => {
    setFormData(prev => ({ ...prev, proveedor: p.razon_social, proveedor_id: p.id, proveedor_telefono: p.telefono || '', proveedor_direccion: p.direccion || '', proveedor_localidad: p.localidad || '' }));
    setProviderSearch(p.razon_social);
    setShowProviderResults(false);
  };

  const addItem = () => {
    if (!selection.id) return;
    const art = articles.find((a: any) => String(a.id) === String(selection.id));
    setItems([...items, { articleId: art?.id || null, descripcion: art?.descripcion || 'ÍTEM', bultos: Number(selection.bultos), cantidad: Number(selection.qty), precioUnitario: Number(selection.price), totalLinea: Math.round(Number(selection.qty) * Number(selection.price) * 100) / 100, proveedor: art?.proveedor || 'S/D' }]);
    setSelection({ id: '', bultos: 1, qty: 1, price: 0 });
    setProductSearch('');
  };

  return (
    <div className="fixed inset-0 z-[110] bg-black/40 backdrop-blur-sm flex items-center justify-center">
      <div 
        className="w-full max-w-6xl max-h-[95vh] bg-[#FAF3E1] rounded-[1.5rem] shadow-2xl overflow-hidden flex flex-col border border-white/20 animate-m3-sheet"
        style={{ position: 'absolute', left: `${position.x}px`, top: `${position.y}px` }}
      >
        <header className="px-6 py-4 flex justify-between items-center bg-[#2D3132] text-white shrink-0 cursor-move" onMouseDown={handleMouseDown}>
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-[#417646] rounded-md"><ShoppingCart size={16} /></div>
            <h2 className="text-[10px] font-black uppercase tracking-[0.2em]">Abastecimiento</h2>
          </div>
          <button onClick={onCancel} className="p-1 hover:bg-white/10 rounded-full"><X size={20}/></button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 lg:p-8 space-y-6 scrollbar-hide">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="space-y-1"><label className="text-[8px] font-black text-slate-400 uppercase">Tipo Doc.</label><div className="w-full px-3 py-2 bg-white rounded-lg font-black text-[10px] uppercase">Orden Compra</div></div>
            <div className="space-y-1"><label className="text-[8px] font-black text-slate-400 uppercase">N° Orden</label><div className="w-full px-3 py-2 bg-blue-50 text-blue-600 rounded-lg font-black text-[10px]">{formData.id || 'NUEVA'}</div></div>
            <div className="space-y-1"><label className="text-[8px] font-black text-slate-400 uppercase">Fecha</label><input type="date" value={formData.fecha} disabled className="w-full px-3 py-2 bg-white rounded-lg font-black text-[10px]" /></div>
            <div className="space-y-1"><label className="text-[8px] font-black text-slate-400 uppercase">Estado</label><div className="w-full px-3 py-2 bg-white rounded-lg font-black text-[10px]">{formData.estado}</div></div>
          </div>

          <div className="relative" ref={providerSearchRef}>
             <label className="text-[8px] font-black text-slate-400 uppercase mb-1 block">Proveedor</label>
             <input type="text" value={providerSearch} onChange={e => { setProviderSearch(e.target.value); setShowProviderResults(true); }} placeholder="Buscar proveedor..." className="w-full px-4 py-3 bg-white border-none rounded-xl font-black text-[10px] outline-none shadow-sm" />
             {showProviderResults && (
               <div className="absolute left-0 right-0 top-full mt-1 z-[150] bg-white rounded-xl shadow-2xl border border-black/5 max-h-[200px] overflow-y-auto">
                 {providers.filter((p: any) => p.razon_social?.toLowerCase().includes(providerSearch.toLowerCase())).map((p: any) => (
                   <button key={p.id} onClick={() => selectProvider(p)} className="w-full text-left p-3 hover:bg-emerald-50 border-b border-slate-50 text-[10px] font-black uppercase">{p.razon_social}</button>
                 ))}
               </div>
             )}
          </div>

          <div className="bg-[#417646] p-6 lg:p-8 rounded-[2rem] shadow-xl space-y-4">
             <div className="relative" ref={productSearchRef}>
               <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
               <input type="text" value={productSearch} onChange={e => { setProductSearch(e.target.value); setShowProductResults(true); }} placeholder="BUSCAR PRODUCTOS..." className="w-full pl-11 pr-4 py-4 bg-white border-none rounded-xl font-black text-[11px] outline-none" />
               {showProductResults && (
                 <div className="absolute left-0 right-0 top-full mt-2 z-[160] bg-white rounded-xl shadow-2xl border border-black/5 max-h-[300px] overflow-y-auto">
                   {articles.filter((a: any) => a.descripcion?.toLowerCase().includes(productSearch.toLowerCase())).map((a: any) => (
                     <button key={a.id} onClick={() => { setSelection({ ...selection, id: String(a.id), price: Number(a.costo) }); setProductSearch(a.descripcion); setShowProductResults(false); }} className="w-full text-left p-4 hover:bg-emerald-50 border-b border-slate-50 flex justify-between items-center group">
                        <span className="text-[11px] font-black text-slate-700 uppercase">{a.descripcion}</span>
                        <span className="text-[9px] font-black text-emerald-600">$ {a.costo}</span>
                     </button>
                   ))}
                 </div>
               )}
             </div>
             <button onClick={addItem} disabled={!selection.id} className="w-full py-4 bg-[#2D3132]/40 hover:bg-[#2D3132]/60 text-white rounded-xl font-black text-[10px] uppercase tracking-[0.2em]">INSERTAR EN LISTADO</button>
          </div>

          <div className="space-y-2 pb-20">
             {items.map((it, idx) => (
               <div key={idx} className="bg-white p-4 rounded-2xl border border-black/5 flex items-center justify-between group shadow-sm">
                  <div>
                    <h4 className="text-[11px] font-black text-slate-800 uppercase">{it.descripcion}</h4>
                    <p className="text-[8px] font-bold text-slate-400 uppercase">{it.cantidad} UNID x $ {it.precioUnitario}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-[11px] font-black text-emerald-700">$ {it.totalLinea.toLocaleString()}</span>
                    <button onClick={() => setItems(items.filter((_, i) => i !== idx))} className="text-rose-400 p-1.5 hover:bg-rose-50 rounded-lg"><Trash2 size={16} /></button>
                  </div>
               </div>
             ))}
          </div>
        </div>

        <footer className="shrink-0 bg-white border-t p-4 lg:px-10 lg:py-6 shadow-2xl flex items-center justify-between z-[110]">
            <div className="bg-emerald-100 px-8 py-3 rounded-2xl flex flex-col items-center">
               <span className="text-[8px] font-black text-emerald-700 uppercase mb-0.5">Total Compra</span>
               <span className="text-xl font-black text-emerald-800 tracking-tighter">$ {formData.total.toLocaleString()}</span>
            </div>
            <button onClick={() => { setIsSaving(true); onSave({ ...formData, items }).finally(() => setIsSaving(false)); }} disabled={isSaving || items.length === 0} className="bg-[#417646] text-white px-10 py-4 rounded-xl font-black text-xs uppercase shadow-xl active:scale-95 transition-all">Confirmar Pedido</button>
        </footer>
      </div>
    </div>
  );
};

export default SupplierOrderForm;