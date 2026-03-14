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
    if (isDragging) {
      setPosition({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
    }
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
      try {
        loadedItems = typeof initialData.items === 'string' ? JSON.parse(initialData.items) : (Array.isArray(initialData.items) ? initialData.items : []);
      } catch(e) { loadedItems = []; }
      setItems(loadedItems);
    }
  }, [initialData]);

  useEffect(() => {
    const newTotal = items.reduce((acc, it) => acc + (Number(it.totalLinea) || 0), 0);
    setFormData(prev => ({ ...prev, total: Math.round(newTotal * 100) / 100 }));
  }, [items]);

  const formatCurrency = (val: any) => {
    return (Number(val) || 0).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const filteredProviders = useMemo(() => {
    const term = providerSearch.toLowerCase();
    return providers.filter((p: any) => (p.razon_social || "").toLowerCase().includes(term)).slice(0, 20);
  }, [providers, providerSearch]);

  const filteredArticles = useMemo(() => {
    const term = productSearch.toLowerCase().trim();
    return articles.filter((a: any) => 
      (a.descripcion || "").toLowerCase().includes(term) ||
      (a.categoria || "").toLowerCase().includes(term)
    ).slice(0, 20);
  }, [articles, productSearch]);

  const selectProvider = (p: any) => {
    setFormData(prev => ({
      ...prev,
      proveedor: p.razon_social,
      proveedor_id: p.id ? Number(p.id) : null,
      proveedor_telefono: p.telefono || '',
      proveedor_direccion: p.direccion || '',
      proveedor_localidad: p.localidad || ''
    }));
    setProviderSearch(p.razon_social);
    setShowProviderResults(false);
  };

  const updateSelection = (field: string, value: any) => {
    const next = { ...selection, [field]: value };
    if (field === 'id') {
      const art = articles.find((a: any) => String(a.id) === String(value));
      if (art) {
        next.price = Number(art.costo) || 0;
        const ub = Number(art.unidad_bulto) || 1;
        next.bultos = 1;
        next.qty = ub;
      }
    } else if (field === 'bultos') {
      const art = articles.find((a: any) => String(a.id) === selection.id);
      const ub = art ? Number(art.unidad_bulto) : 1;
      next.qty = Number(value) * ub;
    }
    setSelection(next);
  };

  const addItem = () => {
    if (!selection.id) return;
    const art = articles.find((a: any) => String(a.id) === selection.id);
    const newItem = {
      articleId: art?.id || null,
      descripcion: art?.descripcion || 'ÍTEM',
      bultos: Number(selection.bultos),
      cantidad: Number(selection.qty),
      precioUnitario: Number(selection.price),
      totalLinea: Math.round(Number(selection.qty) * Number(selection.price) * 100) / 100,
      proveedor: art?.proveedor || 'S/D'
    };
    setItems([...items, newItem]);
    setSelection({ id: '', bultos: 1, qty: 1, price: 0 });
    setProductSearch('');
  };

  const addManualItem = () => {
    setItems([...items, {
      articleId: null,
      descripcion: 'NUEVO ÍTEM MANUAL...',
      bultos: 0,
      cantidad: 1,
      precioUnitario: 0,
      totalLinea: 0,
      proveedor: formData.proveedor || 'VARIOS'
    }]);
    setShowProductResults(false);
    setProductSearch('');
  };

  const updateItemField = (idx: number, field: string, value: any) => {
    const newItems = [...items];
    const it = { ...newItems[idx], [field]: value };
    
    if (field === 'cantidad' || field === 'precioUnitario') {
      it.totalLinea = Number(it.cantidad) * Number(it.precioUnitario);
    } else if (field === 'bultos') {
      const art = articles.find((a: any) => String(a.id) === String(it.articleId));
      const ub = art?.unidad_bulto || 1;
      it.cantidad = Number(value) * ub;
      it.totalLinea = it.cantidad * Number(it.precioUnitario);
    }
    
    newItems[idx] = it;
    setItems(newItems);
  };

  const handleStatusChange = (newStatus: string) => {
    if (newStatus === 'Pagado') {
      setShowPagadoModal(true);
    } else {
      setFormData({ ...formData, estado: newStatus });
    }
  };

  const confirmPago = async () => {
    setIsSaving(true);
    try {
      await onSave({ ...formData, estado: 'Pagado', items });
      setShowPagadoModal(false);
      onCancel(); // Cerrar automáticamente
    } catch (e) {
      console.error(e);
    } finally {
      setIsSaving(false);
    }
  };

  const onDragStart = (idx: number) => setDraggedIdx(idx);
  const onDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    if (draggedIdx === null || draggedIdx === idx) return;
    const newItems = [...items];
    const item = newItems.splice(draggedIdx, 1)[0];
    newItems.splice(idx, 0, item);
    setDraggedIdx(idx);
    setItems(newItems);
  };

  return (
    <div className="fixed inset-0 z-[110] bg-black/40 backdrop-blur-sm">
      <div 
        className="w-full max-w-6xl max-h-[95vh] bg-[#FAF3E1] rounded-[1.5rem] shadow-2xl overflow-hidden flex flex-col border border-white/20"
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
            <div className="space-y-1">
              <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Tipo Doc.</label>
              <div className="w-full px-3 py-2 bg-white rounded-lg font-black text-[10px] shadow-sm uppercase">Orden Compra</div>
            </div>
            <div className="space-y-1">
              <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">N° Orden</label>
              <div className="w-full px-3 py-2 bg-blue-50/50 text-blue-600 rounded-lg font-black text-[10px] shadow-inner">{formData.id || 'NUEVA'}</div>
            </div>
            <div className="space-y-1">
              <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Fecha</label>
              <input type="date" value={formData.fecha} onChange={e => setFormData({...formData, fecha: e.target.value})} className="w-full px-3 py-2 bg-white rounded-lg font-black text-[10px] outline-none shadow-sm border-none" />
            </div>
            <div className="space-y-1">
              <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Condición</label>
              <div className="w-full px-3 py-2 bg-white rounded-lg font-black text-[10px] shadow-sm uppercase">Cta. Cte.</div>
            </div>
            <div className="space-y-1">
              <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Estado</label>
              <select 
                value={formData.estado} 
                onChange={e => handleStatusChange(e.target.value)} 
                className="w-full px-3 py-2 bg-white rounded-lg font-black text-[10px] text-slate-600 shadow-sm border-none outline-none appearance-none"
              >
                <option value="A Pagar">A Pagar</option>
                <option value="Pagado">Pagado</option>
              </select>
            </div>
          </div>

          <div className="relative" ref={providerSearchRef}>
            <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Proveedor (Bloqueado)</label>
            <div className="relative">
              <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-[#417646]" size={16} />
              <input 
                type="text" 
                value={providerSearch}
                onChange={(e) => { setProviderSearch(e.target.value); setShowProviderResults(true); }}
                onFocus={() => setShowProviderResults(true)}
                disabled={!!formData.proveedor_id}
                placeholder="Buscar proveedor..."
                className="w-full pl-11 pr-4 py-3.5 bg-white border-none rounded-xl font-black text-[10px] outline-none shadow-sm disabled:bg-slate-50 disabled:text-slate-400"
              />
            </div>
            {showProviderResults && !formData.proveedor_id && (
              <div className="absolute left-0 right-0 top-full mt-1 z-[150] bg-white rounded-xl shadow-2xl border border-black/5 max-h-[200px] overflow-y-auto">
                {filteredProviders.map((p: any) => (
                  <button key={p.id} onClick={() => selectProvider(p)} className="w-full text-left p-3 hover:bg-emerald-50 border-b border-slate-50 text-[10px] font-black uppercase">
                    {p.razon_social}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="bg-[#417646] p-6 lg:p-8 rounded-[2rem] shadow-xl space-y-4">
            <div className="relative" ref={productSearchRef}>
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text"
                value={productSearch}
                onChange={(e) => { setProductSearch(e.target.value); setShowProductResults(true); }}
                onFocus={() => setShowProductResults(true)}
                placeholder="BUSCAR PRODUCTOS..."
                className="w-full pl-11 pr-4 py-4 bg-white border-none rounded-xl font-black text-[11px] outline-none"
              />
              {showProductResults && (
                <div className="absolute left-0 right-0 top-full mt-2 z-[160] bg-white rounded-xl shadow-2xl border border-black/5 max-h-[300px] overflow-y-auto">
                   <button onClick={addManualItem} className="w-full text-left p-4 bg-blue-50 hover:bg-blue-100 border-b border-blue-200 flex items-center gap-3 text-blue-700">
                      <PlusCircle size={18} />
                      <span className="text-[11px] font-black uppercase tracking-widest">+ AGREGAR ÍTEM MANUAL</span>
                   </button>
                   {filteredArticles.map((a: any) => (
                     <button key={a.id} onClick={() => { updateSelection('id', String(a.id)); setProductSearch(a.descripcion); setShowProductResults(false); }} className="w-full text-left p-4 hover:bg-emerald-50 border-b border-slate-50 flex justify-between items-center group">
                        <span className="text-[11px] font-black text-slate-700 uppercase">{a.descripcion}</span>
                        <span className="text-[9px] font-black text-emerald-600">$ {formatCurrency(a.costo)}</span>
                     </button>
                   ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-4">
               {[
                 { label: 'BULTOS', field: 'bultos', val: selection.bultos },
                 { label: 'UNIDADES', field: 'qty', val: selection.qty },
                 { label: 'P. COSTO', field: 'price', val: selection.price }
               ].map(inp => (
                 <div key={inp.field} className="text-center space-y-1.5">
                    <label className="text-[7px] font-black text-white/70 uppercase tracking-widest block">{inp.label}</label>
                    <input type="number" value={inp.val} onChange={e => updateSelection(inp.field, e.target.value)} className="w-full py-3 bg-white border-none rounded-xl font-black text-center text-xs outline-none" />
                 </div>
               ))}
            </div>

            <button onClick={addItem} disabled={!selection.id} className="w-full py-4 bg-[#2D3132]/40 hover:bg-[#2D3132]/60 text-white rounded-xl font-black text-[10px] uppercase tracking-[0.2em] transition-all">
               INSERTAR EN LISTADO
            </button>
          </div>

          <div className="space-y-2 pb-20">
             {items.map((it, idx) => (
               <div 
                 key={idx} 
                 draggable 
                 onDragStart={() => onDragStart(idx)} 
                 onDragOver={(e) => onDragOver(e, idx)}
                 onDragEnd={() => setDraggedIdx(null)}
                 className={`bg-white p-4 rounded-2xl border border-black/5 flex items-center gap-4 shadow-sm group transition-all ${draggedIdx === idx ? 'opacity-40 scale-95' : ''}`}
               >
                 <div className="cursor-grab active:cursor-grabbing text-slate-300 group-hover:text-slate-500"><GripVertical size={20}/></div>
                 <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                    <div className="lg:col-span-5">
                       <input value={it.descripcion} onChange={e => updateItemField(idx, 'descripcion', e.target.value)} className="w-full font-black text-[11px] uppercase outline-none bg-transparent border-b border-transparent focus:border-emerald-500" />
                    </div>
                    <div className="lg:col-span-1 text-center">
                       <p className="text-[6px] font-black text-slate-400 uppercase mb-1">Bulto</p>
                       <input type="number" value={it.bultos} onChange={e => updateItemField(idx, 'bultos', e.target.value)} className="w-full text-center font-bold text-[10px] outline-none bg-slate-50 rounded py-1" />
                    </div>
                    <div className="lg:col-span-1 text-center">
                       <p className="text-[6px] font-black text-slate-400 uppercase mb-1">Unidad</p>
                       <input type="number" value={it.cantidad} onChange={e => updateItemField(idx, 'cantidad', e.target.value)} className="w-full text-center font-bold text-[10px] outline-none bg-slate-50 rounded py-1" />
                    </div>
                    <div className="lg:col-span-2 text-center">
                       <p className="text-[6px] font-black text-slate-400 uppercase mb-1">P. Costo</p>
                       <input type="number" value={it.precioUnitario} onChange={e => updateItemField(idx, 'precioUnitario', e.target.value)} className="w-full text-center font-bold text-[10px] outline-none bg-slate-50 rounded py-1" />
                    </div>
                    <div className="lg:col-span-2 text-right">
                       <p className="text-[6px] font-black text-slate-400 uppercase mb-1">Total</p>
                       <span className="text-[11px] font-black text-emerald-700">$ {formatCurrency(it.totalLinea)}</span>
                    </div>
                    <div className="lg:col-span-1 text-right">
                       <button onClick={() => setItems(items.filter((_, i) => i !== idx))} className="text-rose-400 p-1.5 hover:bg-rose-50 rounded-lg"><Trash2 size={16} /></button>
                    </div>
                 </div>
               </div>
             ))}
          </div>
        </div>

        <footer className="shrink-0 bg-white border-t p-4 lg:px-10 lg:py-6 shadow-2xl flex items-center justify-between z-[110]">
            <div className="bg-[#41DBB7]/20 border border-[#41DBB7]/30 px-8 py-3 rounded-2xl flex flex-col items-center mx-auto">
               <span className="text-[8px] font-black text-[#417646] uppercase tracking-widest mb-0.5">Total Operación de Compra</span>
               <span className="text-xl lg:text-2xl font-black text-[#417646] tracking-tighter">$ {formatCurrency(formData.total)}</span>
            </div>
            <button onClick={() => { setIsSaving(true); onSave({ ...formData, items }).finally(() => setIsSaving(false)); }} disabled={isSaving || items.length === 0} className="bg-[#417646] text-white px-10 py-4 rounded-xl font-black text-xs uppercase tracking-widest shadow-xl active:scale-95 transition-all flex items-center gap-2">
              {isSaving ? <Loader2 className="animate-spin" size={16}/> : 'Confirmar Pedido'}
            </button>
        </footer>

        {/* MODAL DE PAGO */}
        {showPagadoModal && (
          <div className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden border border-rose-100 animate-m3-sheet">
              <div className="p-10 flex flex-col items-center text-center">
                <div className="w-20 h-20 bg-rose-50 text-rose-600 rounded-[2rem] flex items-center justify-center mb-6 shadow-xl">
                  <AlertTriangle size={40} />
                </div>
                <h3 className="text-xl font-black text-rose-600 uppercase tracking-tighter mb-4">Confirmar Pago</h3>
                <p className="text-rose-800 font-bold mb-10 leading-relaxed text-sm uppercase">
                  ¿Desea pagarle a <span className="text-rose-600">{formData.proveedor}</span> la suma de <span className="text-rose-600">$ {formatCurrency(formData.total)}</span>?
                </p>
                
                <div className="flex gap-4 w-full">
                  <button
                    onClick={confirmPago}
                    disabled={isSaving}
                    className="flex-1 px-4 py-4 bg-rose-600 text-white font-black rounded-2xl hover:bg-rose-700 transition-all shadow-xl active:scale-95 uppercase text-xs tracking-widest flex items-center justify-center gap-2"
                  >
                    {isSaving ? <Loader2 className="animate-spin" size={16}/> : <CheckCircle2 size={16}/>}
                    PAGAR
                  </button>
                  <button
                    onClick={() => setShowPagadoModal(false)}
                    className="flex-1 px-4 py-4 bg-slate-100 text-slate-500 font-black rounded-2xl hover:bg-white transition-all active:scale-95 uppercase text-xs tracking-widest"
                  >
                    CANCELAR
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SupplierOrderForm;