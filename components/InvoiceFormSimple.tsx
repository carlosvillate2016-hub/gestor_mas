import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { 
  X, Trash2, Package, Camera, Search, MapPin, 
  Loader2, DollarSign, PlusCircle, UserPlus, GripVertical
} from 'lucide-react';

const getLocalDateISO = () => {
  return new Intl.DateTimeFormat('sv-SE', { 
    timeZone: 'America/Argentina/Buenos_Aires' 
  }).format(new Date());
};

const formatCurrency = (val: number) => {
  return val.toLocaleString('es-AR', { 
    minimumFractionDigits: 2, 
    maximumFractionDigits: 2 
  });
};

const InvoiceFormSimple = ({ onCancel, onSave, initialData, nextId, clients = [], articles = [], agents = [] }: any) => {
  const today = getLocalDateISO();
  const [clientSearch, setClientSearch] = useState('');
  const [showClientResults, setShowClientResults] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [showProductResults, setShowProductResults] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  
  const clientSearchRef = useRef<HTMLDivElement>(null);
  const productSearchRef = useRef<HTMLDivElement>(null);

  const [formData, setFormData] = useState({
    presupuesto_id: null as number | null,
    fecha: today, 
    cliente: '', 
    nombre_comercial: '',
    direccion: '', 
    cuit: '', 
    tipo: 'Presupuesto', 
    numero: '', 
    condicion: 'Contado', 
    estado: 'Pendiente', 
    descuento_global: 0,
    cliente_id: null as number | null,
    agente_nombre: '',
    agente_tel: '',
    transportista_nombre: '',
    cliente_tel: '',
    cliente_localidad: '',
    cliente_horario: ''
  });
  
  const [items, setItems] = useState<any[]>([]);
  const [selection, setSelection] = useState({ id: '', bultos: 1, qty: 1, price: 0, disc: 0 });

  const isEdit = !!initialData;
  const isLocked = useMemo(() => formData.estado === 'Cobrado', [formData.estado]);

  // Lógica de Arrastre (Draggable) - Posición centrada adaptable
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const width = Math.min(window.innerWidth * 0.9, 1152);
    const height = Math.min(window.innerHeight * 0.9, 850);
    const centerX = (window.innerWidth - width) / 2;
    const centerY = (window.innerHeight - height) / 2;
    setPosition({ x: Math.max(0, centerX), y: Math.max(0, centerY) });
  }, []);

  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button') || (e.target as HTMLElement).closest('input') || (e.target as HTMLElement).closest('select') || (e.target as HTMLElement).closest('table')) return;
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

  const sortedArticles = useMemo(() => {
    return [...(articles || [])].sort((a, b) => 
      (a.descripcion || "").localeCompare(b.descripcion || "", 'es', { sensitivity: 'base' })
    );
  }, [articles]);

  useEffect(() => {
    if (initialData) {
      setFormData({ 
        presupuesto_id: initialData.presupuesto_id ? Number(initialData.presupuesto_id) : null,
        fecha: initialData.fecha || today, 
        cliente: initialData.cliente || '', 
        nombre_comercial: initialData.nombre_comercial || '',
        direccion: initialData.direccion || '', 
        cuit: initialData.cuit || '',
        tipo: initialData.tipo || 'Presupuesto', 
        numero: initialData.numero || '', 
        condicion: initialData.condicion || 'Contado', 
        estado: initialData.estado || 'Pendiente', 
        descuento_global: Number(initialData.descuento_global || 0),
        cliente_id: initialData.cliente_id ? Number(initialData.cliente_id) : null,
        agente_nombre: initialData.agente_nombre || '',
        agente_tel: initialData.agente_tel || '',
        transportista_nombre: initialData.transportista_nombre || '',
        cliente_tel: initialData.cliente_tel || '',
        cliente_localidad: initialData.cliente_localidad || '',
        cliente_horario: initialData.cliente_horario || ''
      });
      setClientSearch(initialData.direccion || initialData.cliente || '');
      let loadedItems = [];
      try {
        loadedItems = typeof initialData.items === 'string' ? JSON.parse(initialData.items) : (Array.isArray(initialData.items) ? initialData.items : []);
      } catch (e) { loadedItems = []; }
      setItems(loadedItems);
    } else if (nextId) {
      setFormData(f => ({ ...f, numero: nextId.toString().padStart(6, '0'), presupuesto_id: null }));
    }
  }, [initialData, nextId, today]);

  const subtotal = useMemo(() => items.reduce((sum, it) => sum + (Number(it.totalLinea) || 0), 0), [items]);
  const discountAmount = useMemo(() => subtotal * (Number(formData.descuento_global || 0) / 100), [subtotal, formData.descuento_global]);
  const totalFinal = useMemo(() => subtotal - discountAmount, [subtotal, discountAmount]);

  const filteredClients = useMemo(() => {
    const term = clientSearch.toLowerCase().trim();
    return (clients || []).filter((c: any) => (c.direccion?.toLowerCase().includes(term)) || (c.razon_social?.toLowerCase().includes(term))).slice(0, 25);
  }, [clients, clientSearch]);

  const selectClient = (c: any) => {
    setFormData(prev => ({
      ...prev,
      cliente: c.razon_social || '',
      nombre_comercial: c.nombre_comercial || '',
      direccion: c.direccion || '',
      cuit: c.cuit || '',
      cliente_id: c.id,
      agente_nombre: c.agente || '',
      transportista_nombre: c.transportista || '',
      cliente_tel: c.telefono || '',
      cliente_localidad: c.localidad || '',
      cliente_horario: c.horario || ''
    }));
    setClientSearch(c.direccion || c.razon_social);
    setShowClientResults(false);
  };

  const updateItemField = (idx: number, field: string, value: any) => {
    if (isLocked) return;
    const newItems = [...items];
    const it = { ...newItems[idx], [field]: value };
    const art = articles.find((a: any) => String(a.id) === String(it.articleId));
    const ub = art?.unidad_bulto || 1;

    if (field === 'cantidad') {
      it.bultos = Number(value) % ub === 0 ? Number(value) / ub : Number((Number(value) / ub).toFixed(1));
    } else if (field === 'bultos') {
      it.cantidad = Number(value) * ub;
    }
    it.totalLinea = Number(it.cantidad) * Number(it.precioUnitario) * (1 - (Number(it.descuento) || 0) / 100);
    newItems[idx] = it;
    setItems(newItems);
  };

  const handleInsertItem = () => {
    if (!selection.id || isLocked) return;
    let newItem: any;
    if (selection.id === 'manual_blank') {
      newItem = {
        id: Date.now(),
        articleId: null,
        descripcion: 'CARGA MANUAL...',
        cantidad: 1,
        bultos: 0,
        precioUnitario: 0,
        descuento: 0,
        totalLinea: 0,
        proveedor: 'MANUAL'
      };
    } else {
      const art = articles.find(a => String(a.id) === selection.id);
      if (!art) return;
      newItem = {
        id: Date.now(),
        articleId: art.id,
        descripcion: art.descripcion,
        cantidad: Number(selection.qty),
        bultos: Number(selection.bultos),
        precioUnitario: Number(selection.price),
        descuento: Number(selection.disc),
        totalLinea: Number(selection.qty) * Number(selection.price) * (1 - Number(selection.disc) / 100),
        proveedor: art.proveedor || 'S/D'
      };
    }
    setItems([...items, newItem]);
    setSelection({ id: '', bultos: 1, qty: 1, price: 0, disc: 0 });
    setProductSearch('');
  };

  const handleDragStart = (idx: number) => setDraggedIndex(idx);
  const handleDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === idx) return;
    const newItems = [...items];
    const item = newItems.splice(draggedIndex, 1)[0];
    newItems.splice(idx, 0, item);
    setDraggedIndex(idx);
    setItems(newItems);
  };

  const handleStatusChange = (e: any) => {
    const val = e.target.value;
    if (val === 'Cobrado') {
      setShowPaymentModal(true);
    } else {
      setFormData({...formData, estado: val});
    }
  };

  const confirmCobro = async () => {
    setIsSaving(true);
    try {
      await onSave({ ...formData, items, total: totalFinal, estado: 'Cobrado' });
    } catch (e) { console.error(e); } finally { setIsSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/40 backdrop-blur-sm">
      <div 
        className="w-full max-w-6xl max-h-[95vh] bg-[#FAF3E1] rounded-[1.5rem] shadow-2xl border border-white/20 overflow-hidden flex flex-col animate-m3-sheet"
        style={{ position: 'absolute', left: `${position.x}px`, top: `${position.y}px`, cursor: isDragging ? 'grabbing' : 'default' }}
        onMouseDown={handleMouseDown}
      >
        <header className="px-6 py-6 flex justify-between items-center bg-[#2D3132] text-white shrink-0 cursor-move">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-[#417646] rounded-md shadow-sm"><Package size={16} /></div>
            <h2 className="text-[10px] font-black uppercase tracking-[0.2em] leading-none">Ventas y Presupuestos</h2>
          </div>
          <button onClick={onCancel} className="p-1 hover:bg-white/10 rounded-full transition-colors"><X size={20}/></button>
        </header>

        <div className="p-6 space-y-6 overflow-y-auto scrollbar-hide">
          <div className="bg-white p-4 rounded-xl shadow-sm grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="space-y-1">
              <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Tipo</label>
              <select value={formData.tipo} onChange={e => setFormData({...formData, tipo: e.target.value})} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-black text-[10px] outline-none">
                <option value="Presupuesto">Presupuesto</option>
                <option value="Venta">Venta</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Número</label>
              <div className="w-full px-3 py-2 bg-blue-50 text-blue-600 rounded-lg font-black text-[10px]">{formData.numero || 'AUTO'}</div>
            </div>
            <div className="space-y-1">
              <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Fecha</label>
              <input type="date" value={formData.fecha} onChange={e => setFormData({...formData, fecha: e.target.value})} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-black text-[10px] outline-none" />
            </div>
            <div className="space-y-1">
              <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Pago</label>
              <select value={formData.condicion} onChange={e => setFormData({...formData, condicion: e.target.value})} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-black text-[10px] outline-none">
                <option value="Contado">Contado</option>
                <option value="Transferencia">Transferencia</option>
                <option value="Cta. Cte.">Cta. Cte.</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Estado</label>
              <select value={formData.estado} onChange={handleStatusChange} disabled={isLocked} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-black text-[10px] outline-none">
                <option value="Pendiente">Pendiente</option>
                <option value="Firmado">Firmado</option>
                <option value="Cobrado">Cobrado</option>
                <option value="Anulado">Anulado</option>
              </select>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl shadow-sm space-y-4">
            <div className="relative" ref={clientSearchRef}>
              <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Dirección de Entrega / Cliente {isEdit && '(Bloqueado)'}</label>
              <div className="relative">
                <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-[#417646]" size={16} />
                <input 
                  type="text" 
                  value={clientSearch}
                  disabled={isEdit || isLocked}
                  onChange={(e) => { setClientSearch(e.target.value); setShowClientResults(true); setFormData(prev => ({ ...prev, direccion: e.target.value })); }}
                  onFocus={() => !isEdit && setShowClientResults(true)}
                  placeholder="Escriba dirección o nombre..."
                  className={`w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-xl font-black text-[10px] outline-none ${isEdit ? 'opacity-50 cursor-not-allowed' : ''}`}
                />
              </div>
              {showClientResults && !isEdit && (
                <div className="absolute left-0 right-0 top-full mt-1 z-[150] bg-white rounded-xl shadow-2xl border border-black/5 max-h-[250px] overflow-y-auto">
                  {filteredClients.map((c: any) => (
                    <button key={c.id} onClick={() => selectClient(c)} className="w-full text-left p-3 hover:bg-emerald-50 border-b border-slate-50 text-[10px] font-black uppercase">
                      <span className="text-emerald-700">{c.razon_social}</span> - {c.direccion || 'S/D'}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="bg-[#417646] p-6 rounded-xl shadow-xl space-y-4">
            <div className="relative" ref={productSearchRef}>
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text"
                value={productSearch}
                onChange={(e) => { setProductSearch(e.target.value); setShowProductResults(true); }}
                onFocus={() => setShowProductResults(true)}
                placeholder="BUSCAR PRODUCTOS (A-Z)..."
                className="w-full pl-11 pr-4 py-4 bg-white border-none rounded-xl font-black text-[11px] outline-none"
              />
              {showProductResults && (
                <div className="absolute left-0 right-0 top-full mt-2 z-[99999] bg-white rounded-xl shadow-2xl border border-black/5 max-h-[300px] overflow-y-auto">
                   <button 
                     onClick={() => { setProductSearch('CARGA MANUAL...'); setSelection({ id: 'manual_blank', price: 0, qty: 1, bultos: 0, disc: 0 }); setShowProductResults(false); }}
                     className="w-full text-left p-4 bg-blue-50 hover:bg-blue-100 border-b border-blue-200 flex justify-between items-center group"
                   >
                     <span className="text-[11px] font-black text-blue-700 uppercase">+ AGREGAR ITEM MANUAL</span>
                   </button>
                   {sortedArticles.map((a: any) => (
                     <button 
                       key={a.id} 
                       onClick={() => { 
                         setProductSearch(a.descripcion); 
                         setSelection({ id: String(a.id), price: Number(a.precio_venta) || 0, qty: Number(a.unidad_bulto) || 1, bultos: 1, disc: 0 });
                         setShowProductResults(false); 
                       }} 
                       className="w-full text-left p-4 hover:bg-emerald-50 border-b border-slate-50 flex justify-between items-center"
                     >
                        <span className="text-[11px] font-black text-slate-700 uppercase">{a.descripcion}</span>
                        <span className="text-[9px] font-black text-emerald-600">$ {formatCurrency(Number(a.precio_venta))}</span>
                     </button>
                   ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-4 gap-4">
               {[
                 { label: 'BULTOS', field: 'bultos', val: selection.bultos },
                 { label: 'UNIDADES', field: 'qty', val: selection.qty },
                 { label: 'P. UNIT.', field: 'price', val: selection.price },
                 { label: 'DESC. %', field: 'disc', val: selection.disc }
               ].map(inp => (
                 <div key={inp.field} className="text-center space-y-2">
                    <label className="text-[7px] font-black text-white/70 uppercase tracking-widest block">{inp.label}</label>
                    <input 
                      type="number" 
                      value={inp.val} 
                      onChange={e => {
                        const val = Number(e.target.value);
                        if (selection.id && selection.id !== 'manual_blank') {
                          const art = articles.find(a => String(a.id) === selection.id);
                          const ub = art?.unidad_bulto || 1;
                          if (inp.field === 'bultos') setSelection({...selection, bultos: val, qty: val * ub});
                          else if (inp.field === 'qty') setSelection({...selection, qty: val, bultos: val % ub === 0 ? val / ub : Number((val / ub).toFixed(1))});
                          else setSelection({...selection, [inp.field]: val});
                        } else {
                          setSelection({...selection, [inp.field]: val});
                        }
                      }}
                      className="w-full py-3 bg-white rounded-xl font-black text-center text-xs outline-none" 
                    />
                 </div>
               ))}
            </div>

            <button onClick={handleInsertItem} disabled={!selection.id || isLocked} className="w-full py-4 bg-[#2D3132]/60 text-white rounded-xl font-black text-[10px] uppercase tracking-[0.2em] transition-all">
               INSERTAR EN LISTADO
            </button>
          </div>

          <div className="space-y-2 pb-32">
             {items.map((it, idx) => (
               <div 
                 key={idx} 
                 draggable
                 onDragStart={() => handleDragStart(idx)}
                 onDragOver={(e) => handleDragOver(e, idx)}
                 onDragEnd={() => setDraggedIndex(null)}
                 className={`bg-white p-4 rounded-2xl shadow-sm border border-black/5 flex items-center gap-4 group transition-all ${draggedIndex === idx ? 'opacity-30 scale-95' : 'hover:border-emerald-200'}`}
               >
                 <div className="cursor-grab active:cursor-grabbing text-slate-300 group-hover:text-emerald-500 transition-colors">
                    <GripVertical size={18} />
                 </div>
                 
                 <div className="flex-1 min-w-0 flex flex-col lg:flex-row lg:items-center gap-4">
                    <div className="flex-1">
                       <p className="text-[6px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Detalle</p>
                       <input value={it.descripcion} onChange={e => updateItemField(idx, 'descripcion', e.target.value)} disabled={isLocked} className="w-full font-black text-[11px] uppercase outline-none bg-transparent text-slate-800" />
                    </div>
                    <div className="grid grid-cols-4 gap-4 lg:w-[450px]">
                       <div className="text-center">
                          <p className="text-[6px] font-black text-slate-400 uppercase tracking-widest">Bultos</p>
                          <input type="number" value={it.bultos} onChange={e => updateItemField(idx, 'bultos', e.target.value)} disabled={isLocked} className="w-full text-center font-black text-[11px] bg-slate-50 rounded py-1" />
                       </div>
                       <div className="text-center">
                          <p className="text-[6px] font-black text-slate-400 uppercase tracking-widest">Unidades</p>
                          <input type="number" value={it.cantidad} onChange={e => updateItemField(idx, 'cantidad', e.target.value)} disabled={isLocked} className="w-full text-center font-black text-[11px] bg-slate-50 rounded py-1" />
                       </div>
                       <div className="text-center">
                          <p className="text-[6px] font-black text-slate-400 uppercase tracking-widest">P. Unitario</p>
                          <input type="number" value={it.precioUnitario} onChange={e => updateItemField(idx, 'precioUnitario', e.target.value)} disabled={isLocked} className="w-full text-center font-black text-[11px] bg-slate-50 rounded py-1" />
                       </div>
                       <div className="text-right">
                          <p className="text-[6px] font-black text-emerald-600 uppercase tracking-widest">Total</p>
                          <p className="font-black text-[11px] text-emerald-700 tracking-tighter">$ {formatCurrency(Number(it.totalLinea))}</p>
                       </div>
                    </div>
                 </div>
                 <button onClick={() => setItems(items.filter((_, i) => i !== idx))} disabled={isLocked} className="p-2 text-rose-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-all"><Trash2 size={16} /></button>
               </div>
             ))}
          </div>
        </div>

        <footer className="shrink-0 bg-white border-t p-6 lg:px-10 shadow-2xl flex items-center justify-between">
            <div className="bg-emerald-50 px-6 py-3 rounded-2xl border border-emerald-100">
                <span className="text-[8px] font-black text-emerald-600 uppercase tracking-widest mb-0.5 block">Total Operación</span>
                <h3 className="text-xl font-black text-slate-900 tracking-tighter">$ {formatCurrency(totalFinal)}</h3>
            </div>

            <div className="flex gap-2">
               <button onClick={onCancel} className="px-6 py-4 bg-slate-100 text-slate-500 rounded-xl font-black text-[10px] uppercase tracking-widest">Cerrar</button>
               {!isLocked && (
                 <button 
                   onClick={() => onSave({...formData, items, total: totalFinal})}
                   disabled={items.length === 0 || isSaving}
                   className="px-8 py-4 bg-[#417646] text-white rounded-xl font-black text-xs uppercase tracking-widest shadow-lg active:scale-95 transition-all flex items-center gap-2"
                 >
                   {isSaving ? <Loader2 className="animate-spin" size={16} /> : 'Confirmar Venta'}
                 </button>
               )}
            </div>
        </footer>
      </div>

      {/* MODAL EMERGENTE DE COBRO (COLOR ROJO) */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/80 backdrop-blur-md px-4">
           <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-sm overflow-hidden animate-m3-sheet border-4 border-rose-600">
              <div className="p-8 flex flex-col items-center text-center">
                 <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-[1.5rem] flex items-center justify-center mb-6">
                    <DollarSign size={32} />
                 </div>
                 <h4 className="text-lg font-black text-rose-600 uppercase tracking-tighter mb-4">Confirmar Cobro</h4>
                 <p className="text-[11px] font-bold text-slate-700 leading-relaxed uppercase mb-8">
                    ¿Desea cobrar el presupuesto nº <span className="text-rose-600">#{formData.numero || 'AUTO'}</span> de <span className="text-rose-600">{formData.nombre_comercial || formData.cliente}</span> por un importe de <span className="text-rose-600">$ {formatCurrency(totalFinal)}</span>? si acepta quedará cancelada definitivamente.
                 </p>
                 <div className="flex gap-3 w-full">
                    <button 
                      onClick={confirmCobro}
                      disabled={isSaving}
                      className="flex-1 py-4 bg-rose-600 text-white font-black rounded-2xl shadow-xl active:scale-95 transition-all uppercase text-[10px] tracking-widest"
                    >
                       Cobrar Presupuesto
                    </button>
                    <button 
                      onClick={() => setShowPaymentModal(false)}
                      className="flex-1 py-4 bg-slate-100 text-slate-500 font-black rounded-2xl hover:bg-slate-200 transition-all uppercase text-[10px] tracking-widest"
                    >
                       Cancelar
                    </button>
                 </div>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default InvoiceFormSimple;