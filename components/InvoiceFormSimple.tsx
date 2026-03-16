import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { 
  X, Trash2, Package, Camera, Search, MapPin, 
  Loader2, DollarSign, PlusCircle, UserPlus, GripVertical, Percent
} from 'lucide-react';

/**
 * InvoiceFormSimple - v1.0.4 - Control de bultos vacíos si unidad_bulto es 0
 */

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
  const [selection, setSelection] = useState<any>({ id: '', bultos: '', qty: 1, price: 0, disc: 0 });

  const isEdit = !!initialData;
  const isLocked = useMemo(() => formData.estado === 'Cobrado', [formData.estado]);

  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const updatePosition = () => {
      const formWidth = Math.min(window.innerWidth * 0.95, 1200);
      const centerX = (window.innerWidth - formWidth) / 2;
      setPosition({ x: Math.max(0, centerX), y: 20 });
    };
    updatePosition();
    window.addEventListener('resize', updatePosition);
    return () => window.removeEventListener('resize', updatePosition);
  }, []);

  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button') || (e.target as HTMLElement).closest('input') || (e.target as HTMLElement).closest('select') || (e.target as HTMLElement).closest('table')) return;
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

  const sortedArticles = useMemo(() => {
    return [...(articles || [])].sort((a, b) => 
      (a.descripcion || "").localeCompare(b.descripcion || "", 'es', { sensitivity: 'base' })
    );
  }, [articles]);

  const filteredArticles = useMemo(() => {
    const term = productSearch.toLowerCase().trim();
    if (!term) return sortedArticles.slice(0, 20);
    return sortedArticles.filter((a: any) => 
      (a.descripcion?.toLowerCase().includes(term)) || 
      (a.codigo_barras?.toLowerCase().includes(term)) ||
      (a.categoria?.toLowerCase().includes(term))
    ).slice(0, 50);
  }, [sortedArticles, productSearch]);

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
  const totalFinal = subtotal - discountAmount;

  const filteredClients = useMemo(() => {
    const term = clientSearch.toLowerCase().trim();
    return (clients || []).filter((c: any) => (c.direccion?.toLowerCase().includes(term)) || (c.razon_social?.toLowerCase().includes(term))).slice(0, 25);
  }, [clients, clientSearch]);

  const selectClient = (c: any) => {
    const agentObj = agents.find((a: any) => a.nombre === c.agente);
    const agentTel = agentObj ? agentObj.telefono : '';

    setFormData(prev => ({
      ...prev,
      cliente: c.razon_social || '',
      nombre_comercial: c.nombre_comercial || '',
      direccion: c.direccion || '',
      cuit: c.cuit || '',
      cliente_id: c.id,
      agente_nombre: c.agente || '',
      agente_tel: agentTel,
      transportista_nombre: c.transportista || '',
      cliente_tel: c.telefono || '',
      cliente_localidad: c.localidad || '',
      cliente_horario: c.horario || ''
    }));
    setClientSearch(c.direccion || c.razon_social);
    setShowClientResults(false);
  };

  const handleClientInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setClientSearch(val);
    if (formData.cliente_id) {
      setFormData(prev => ({ ...prev, direccion: val }));
    } else {
      setShowClientResults(true);
    }
  };

  const updateItemField = (idx: number, field: string, value: any) => {
    if (isLocked) return;
    const newItems = [...items];
    const it = { ...newItems[idx], [field]: value };
    const art = articles.find((a: any) => String(a.id) === String(it.articleId));
    const ub = Number(art?.unidad_bulto) || 0;
    
    if (field === 'cantidad') {
      const numVal = Number(value);
      it.bultos = (ub > 0 && numVal % ub === 0) ? numVal / ub : '';
    } else if (field === 'bultos') {
      if (ub > 0) {
        it.cantidad = Number(value) * ub;
      } else {
        it.bultos = ''; // Forzar vacío si ub es 0
      }
    }
    
    const baseTotal = Number(it.cantidad) * Number(it.precioUnitario);
    it.totalLinea = baseTotal * (1 - (Number(it.descuento) || 0) / 100);
    
    newItems[idx] = it;
    setItems(newItems);
  };

  const handleInsertItem = () => {
    if (!selection.id || isLocked) return;
    let newItem: any;
    if (selection.id === 'manual_blank') {
      newItem = { id: Date.now(), articleId: null, descripcion: 'CARGA MANUAL...', cantidad: 1, bultos: '', precioUnitario: 0, descuento: 0, totalLinea: 0, proveedor: 'MANUAL' };
    } else {
      const art = articles.find(a => String(a.id) === selection.id);
      if (!art) return;
      const baseTotal = Number(selection.qty) * Number(selection.price);
      newItem = { 
        id: Date.now(), 
        articleId: art.id, 
        descripcion: art.descripcion, 
        cantidad: Number(selection.qty), 
        bultos: selection.bultos === '' ? '' : Number(selection.bultos), 
        precioUnitario: Number(selection.price), 
        descuento: Number(selection.disc), 
        totalLinea: baseTotal * (1 - Number(selection.disc) / 100), 
        proveedor: art.proveedor || 'S/D' 
      };
    }
    setItems([...items, newItem]);
    setSelection({ id: '', bultos: '', qty: 1, price: 0, disc: 0 });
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
    if (val === 'Cobrado') setShowPaymentModal(true);
    else setFormData({...formData, estado: val});
  };

  const confirmCobro = async () => {
    setIsSaving(true);
    try { await onSave({ ...formData, items, total: totalFinal, estado: 'Cobrado' }); }
    catch (e) { console.error(e); } finally { setIsSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/40 backdrop-blur-sm flex items-start justify-center overflow-hidden">
      <div 
        className="w-full h-full lg:max-w-7xl lg:max-h-[95vh] bg-[#FAF3E1] lg:rounded-[1.5rem] shadow-2xl border border-white/20 overflow-hidden flex flex-col animate-m3-sheet"
        style={{ position: 'absolute', left: `${position.x}px`, top: `${position.y}px`, cursor: isDragging ? 'grabbing' : 'default' }}
        onMouseDown={handleMouseDown}
      >
        <header className="px-6 py-4 flex justify-between items-center bg-[#2D3132] text-white shrink-0 cursor-move">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-[#417646] rounded-md shadow-sm"><Package size={16} /></div>
            <h2 className="text-[10px] font-black uppercase tracking-[0.2em] leading-none">Ventas y Presupuestos</h2>
          </div>
          <button onClick={onCancel} className="p-1 hover:bg-white/10 rounded-full transition-colors"><X size={20}/></button>
        </header>

        <div className="p-4 lg:p-6 space-y-6 overflow-y-auto scrollbar-hide flex-1">
          <div className="bg-white p-4 rounded-xl shadow-sm grid grid-cols-2 lg:grid-cols-5 gap-4">
             <div className="space-y-1"><label className="text-[8px] font-black text-slate-400 uppercase">Tipo</label><select value={formData.tipo} onChange={e => setFormData({...formData, tipo: e.target.value})} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-black text-[10px] outline-none"><option value="Presupuesto">Presupuesto</option><option value="Venta">Venta</option></select></div>
             <div className="space-y-1"><label className="text-[8px] font-black text-slate-400 uppercase">Número</label><div className="w-full px-3 py-2 bg-blue-50 text-blue-600 rounded-lg font-black text-[10px]">{formData.numero || 'AUTO'}</div></div>
             <div className="space-y-1"><label className="text-[8px] font-black text-slate-400 uppercase">Fecha</label><input type="date" value={formData.fecha} onChange={e => setFormData({...formData, fecha: e.target.value})} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-black text-[10px]" /></div>
             <div className="space-y-1"><label className="text-[8px] font-black text-slate-400 uppercase">Pago</label><select value={formData.condicion} onChange={e => setFormData({...formData, condicion: e.target.value})} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-black text-[10px]"><option value="Contado">Contado</option><option value="Transferencia">Transferencia</option><option value="Cta. Cte.">Cta. Cte.</option></select></div>
             <div className="space-y-1"><label className="text-[8px] font-black text-slate-400 uppercase">Estado</label><select value={formData.estado} onChange={handleStatusChange} disabled={isLocked} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-black text-[10px]"><option value="Pendiente">Pendiente</option><option value="Firmado">Firmado</option><option value="Cobrado">Cobrado</option><option value="Anulado">Anulado</option></select></div>
          </div>

          <div className="bg-white p-4 rounded-xl shadow-sm">
            <div className="relative" ref={clientSearchRef}>
              <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Dirección de Entrega / Cliente (Editable)</label>
              <input 
                type="text" 
                value={clientSearch} 
                disabled={isLocked} 
                onChange={handleClientInputChange} 
                onFocus={() => !formData.cliente_id && setShowClientResults(true)} 
                placeholder="Buscar cliente o escribir dirección..." 
                className="w-full px-4 py-3 border border-slate-200 rounded-xl font-black text-[10px]" 
              />
              {showClientResults && !formData.cliente_id && (
                <div className="absolute left-0 right-0 top-full mt-1 z-[150] bg-white rounded-xl shadow-2xl border max-h-[250px] overflow-y-auto">
                  {filteredClients.map((c: any) => (
                    <button key={c.id} onClick={() => selectClient(c)} className="w-full text-left p-3 hover:bg-emerald-50 border-b text-[10px] font-black uppercase">
                      {c.razon_social} - {c.direccion || 'S/D'}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="bg-[#417646] p-6 rounded-xl shadow-xl space-y-4">
            <div className="relative" ref={productSearchRef}>
              <input type="text" value={productSearch} onChange={(e) => { setProductSearch(e.target.value); setShowProductResults(true); }} onFocus={() => setShowProductResults(true)} placeholder="BUSCAR PRODUCTOS (A-Z)..." className="w-full px-4 py-4 bg-white rounded-xl font-black text-[11px]" />
              {showProductResults && (
                <div className="absolute left-0 right-0 top-full mt-2 z-[99999] bg-white rounded-xl shadow-2xl border max-h-[300px] overflow-y-auto">
                  <button onClick={() => { setProductSearch('CARGA MANUAL...'); setSelection({ id: 'manual_blank', price: 0, qty: 1, bultos: '', disc: 0 }); setShowProductResults(false); }} className="w-full text-left p-4 bg-blue-50 font-black text-[11px] text-blue-700">+ AGREGAR ITEM MANUAL</button>
                  {filteredArticles.map((a: any) => (
                    <button key={a.id} onClick={() => { 
                      setProductSearch(a.descripcion); 
                      const ub = Number(a.unidad_bulto) || 0;
                      setSelection({ 
                        id: String(a.id), 
                        price: Number(a.precio_venta) || 0, 
                        qty: ub > 0 ? ub : 1, 
                        bultos: ub > 0 ? 1 : '', 
                        disc: 0 
                      }); 
                      setShowProductResults(false); 
                    }} className="w-full text-left p-4 hover:bg-emerald-50 border-b flex justify-between items-center">
                      <span className="text-[11px] font-black uppercase">{a.descripcion}</span>
                      <span className="text-[9px] font-black text-emerald-600">$ {formatCurrency(Number(a.precio_venta))}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="grid grid-cols-4 gap-4">
              {[{ label: 'BULTOS', field: 'bultos', val: selection.bultos },{ label: 'UNIDADES', field: 'qty', val: selection.qty },{ label: 'P. UNIT.', field: 'price', val: selection.price },{ label: 'DESC. %', field: 'disc', val: selection.disc }].map(inp => ( 
                <div key={inp.field} className="text-center space-y-2">
                  <label className="text-[7px] font-black text-white/70 uppercase block">{inp.label}</label>
                  <input 
                    type={inp.field === 'bultos' ? 'text' : 'number'} 
                    value={inp.val} 
                    onChange={e => { 
                      const rawVal = e.target.value;
                      const val = rawVal === '' ? '' : Number(rawVal); 
                      if (selection.id && selection.id !== 'manual_blank') { 
                        const art = articles.find(a => String(a.id) === selection.id); 
                        const ub = Number(art?.unidad_bulto) || 0; 
                        if (inp.field === 'bultos') {
                          if (ub > 0) setSelection({...selection, bultos: val, qty: Number(val) * ub});
                          else setSelection({...selection, bultos: '', qty: selection.qty});
                        } else if (inp.field === 'qty') {
                          const numQty = Number(val);
                          setSelection({...selection, qty: val, bultos: (ub > 0 && numQty % ub === 0) ? numQty / ub : ''});
                        } else {
                          setSelection({...selection, [inp.field]: val});
                        }
                      } else { 
                        setSelection({...selection, [inp.field]: val}); 
                      } 
                    }} className="w-full py-3 bg-white rounded-xl font-black text-center text-xs" 
                  />
                </div>
              ))}
            </div>
            <button onClick={handleInsertItem} disabled={!selection.id || isLocked} className="w-full py-4 bg-slate-900/60 text-white rounded-xl font-black text-[10px] uppercase tracking-widest">INSERTAR EN LISTADO</button>
          </div>

          <div className="space-y-2 pb-32">
            {items.map((it, idx) => (
              <div key={idx} draggable onDragStart={() => handleDragStart(idx)} onDragOver={(e) => handleDragOver(e, idx)} onDragEnd={() => setDraggedIndex(null)} className={`bg-white p-4 rounded-2xl shadow-sm border flex items-center gap-4 group transition-all ${draggedIndex === idx ? 'opacity-30' : ''}`}>
                <GripVertical size={18} className="text-slate-300 cursor-grab" />
                <div className="flex-1 flex flex-col lg:flex-row lg:items-center gap-4">
                  <div className="flex-1">
                    <p className="text-[6px] font-black text-slate-400 uppercase">Detalle</p>
                    <input value={it.descripcion} onChange={e => updateItemField(idx, 'descripcion', e.target.value)} disabled={isLocked} className="w-full font-black text-[11px] uppercase bg-transparent outline-none" />
                  </div>
                  <div className="grid grid-cols-5 gap-4 lg:w-[600px]">
                    <div className="text-center">
                      <p className="text-[6px] font-black text-slate-400 uppercase">Bultos</p>
                      <input type="text" value={it.bultos} onChange={e => updateItemField(idx, 'bultos', e.target.value)} className="w-full text-center font-black text-[11px] bg-slate-50 rounded py-1" />
                    </div>
                    <div className="text-center">
                      <p className="text-[6px] font-black text-slate-400 uppercase">Unidades</p>
                      <input type="number" value={it.cantidad} onChange={e => updateItemField(idx, 'cantidad', e.target.value)} className="w-full text-center font-black text-[11px] bg-slate-50 rounded py-1" />
                    </div>
                    <div className="text-center">
                      <p className="text-[6px] font-black text-slate-400 uppercase">Desc. %</p>
                      <input type="number" value={it.descuento} onChange={e => updateItemField(idx, 'descuento', e.target.value)} className="w-full text-center font-black text-[11px] bg-slate-50 rounded py-1" />
                    </div>
                    <div className="text-center">
                      <p className="text-[6px] font-black text-slate-400 uppercase">Precio Unidad</p>
                      <input type="number" value={it.precioUnitario} onChange={e => updateItemField(idx, 'precioUnitario', e.target.value)} className="w-full text-center font-black text-[11px] bg-slate-50 rounded py-1" />
                    </div>
                    <div className="text-right">
                      <p className="text-[6px] font-black text-emerald-600 uppercase">Total</p>
                      <p className="font-black text-[11px] text-emerald-700 mt-1">$ {formatCurrency(Number(it.totalLinea))}</p>
                    </div>
                  </div>
                </div>
                <button onClick={() => setItems(items.filter((_, i) => i !== idx))} disabled={isLocked} className="p-2 text-rose-300 hover:text-rose-500 lg:opacity-0 group-hover:opacity-100"><Trash2 size={16} /></button>
              </div>
            ))}
          </div>
        </div>

        <footer className="shrink-0 bg-white border-t p-4 lg:p-8 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex flex-wrap items-center gap-4 flex-1">
                <div className="bg-slate-50 px-5 py-3 rounded-2xl border border-slate-200">
                    <span className="text-[7px] font-black text-slate-400 uppercase mb-0.5 block">Sub Total</span>
                    <h3 className="text-lg font-black text-slate-600 leading-none">$ {formatCurrency(subtotal)}</h3>
                </div>
                
                <div className="bg-blue-50 px-5 py-3 rounded-2xl border border-blue-100 flex items-center gap-3">
                    <div>
                      <span className="text-[7px] font-black text-blue-600 uppercase mb-0.5 block">Descuento Global</span>
                      <div className="flex items-center gap-1">
                        <input 
                          type="number" 
                          value={formData.descuento_global} 
                          onChange={e => setFormData({...formData, descuento_global: Number(e.target.value)})}
                          className="w-12 bg-transparent font-black text-lg text-blue-700 outline-none"
                        />
                        <span className="font-black text-blue-700">%</span>
                      </div>
                    </div>
                </div>

                <div className="bg-emerald-50 px-6 py-3 rounded-2xl border border-emerald-100">
                    <span className="text-[7px] font-black text-emerald-600 uppercase mb-0.5 block">Total Operación</span>
                    <h3 className="text-xl lg:text-2xl font-black text-slate-900 leading-none tracking-tighter">$ {formatCurrency(totalFinal)}</h3>
                </div>
            </div>

            {!isLocked && (
               <button 
                 onClick={() => onSave({...formData, items, total: totalFinal})}
                 disabled={items.length === 0 || isSaving}
                 className="w-full md:w-auto px-12 py-5 bg-[#417646] text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-all"
               >
                 {isSaving ? <Loader2 className="animate-spin" size={16} /> : 'Confirmar Venta'}
               </button>
            )}
        </footer>
      </div>

      {showPaymentModal && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/80 backdrop-blur-md px-4">
           <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-sm overflow-hidden animate-m3-sheet border-4 border-rose-600">
              <div className="p-8 flex flex-col items-center text-center">
                 <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-[1.5rem] flex items-center justify-center mb-6"><DollarSign size={32} /></div>
                 <h4 className="text-lg font-black text-rose-600 uppercase mb-4">Confirmar Cobro</h4>
                 <p className="text-[11px] font-bold text-slate-700 uppercase mb-8 leading-relaxed">¿Desea cobrar el presupuesto nº <span className="text-rose-600">#{formData.numero || 'AUTO'}</span> de <span className="text-rose-600">{formData.nombre_comercial || formData.cliente}</span> por un importe de <span className="text-rose-600">$ {formatCurrency(totalFinal)}</span>? si acepta quedará cancelada definitivamente.</p>
                 <div className="flex gap-3 w-full"><button onClick={confirmCobro} disabled={isSaving} className="flex-1 py-4 bg-rose-600 text-white font-black rounded-2xl text-[10px] uppercase shadow-xl active:scale-95">Cobrar</button><button onClick={() => setShowPaymentModal(false)} className="flex-1 py-4 bg-slate-100 text-slate-500 font-black rounded-2xl text-[10px] uppercase">Cancelar</button></div>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default InvoiceFormSimple;