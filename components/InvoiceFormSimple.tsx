0">
"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { 
  X, Trash2, Package, Search, MapPin, 
  Loader2, DollarSign, GripVertical, CheckCircle2, Save, AlertTriangle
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
  const [isDirty, setIsDirty] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [showCobradoModal, setShowCobradoModal] = useState(false);
  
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

  const isLocked = useMemo(() => formData.estado === 'Cobrado', [formData.estado]);

  const filteredArticles = useMemo(() => {
    const term = productSearch.toLowerCase().trim();
    if (!term) return [...(articles || [])].slice(0, 20);
    return articles.filter((a: any) => 
      (a.descripcion?.toLowerCase().includes(term)) || 
      (a.codigo_barras?.toLowerCase().includes(term))
    ).slice(0, 50);
  }, [articles, productSearch]);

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
      setIsDirty(false);
    } else if (nextId) {
      setFormData(f => ({ 
        ...f, 
        numero: nextId.toString().padStart(6, '0'), 
        presupuesto_id: null,
        estado: 'Pendiente'
      }));
      setIsDirty(false);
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
    setFormData(prev => ({
      ...prev,
      cliente: c.razon_social || '',
      nombre_comercial: c.nombre_comercial || '',
      direccion: c.direccion || '',
      cuit: c.cuit || '',
      cliente_id: c.id,
      agente_nombre: c.agente || '',
      agente_tel: agentObj?.telefono || '',
      transportista_nombre: c.transportista || '',
      cliente_tel: c.telefono || '',
      cliente_localidad: c.localidad || '',
      cliente_horario: c.horario || ''
    }));
    setClientSearch(c.direccion || c.razon_social);
    setShowClientResults(false);
    setIsDirty(true);
  };

  const handleClientInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setClientSearch(val);
    if (formData.cliente_id) {
      setFormData(prev => ({ ...prev, direccion: val }));
      setIsDirty(true);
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
      if (ub > 0) it.cantidad = Number(value) * ub;
      else it.bultos = ''; 
    }
    
    const baseTotal = Number(it.cantidad) * Number(it.precioUnitario);
    it.totalLinea = baseTotal * (1 - (Number(it.descuento) || 0) / 100);
    newItems[idx] = it;
    setItems(newItems);
    setIsDirty(true);
  };

  const handleInsertItem = () => {
    if (!selection.id || isLocked) return;
    
    const isManual = selection.id === 'manual_blank';
    const newQty = Number(selection.qty) || 0;
    const newPrice = Number(selection.price) || 0;
    const newBultos = selection.bultos === '' ? 0 : Number(selection.bultos);
    
    // Lógica de búsqueda para unificación
    let existingIdx = -1;
    if (!isManual && newPrice > 0) {
      existingIdx = items.findIndex(it => {
        const sameId = it.articleId && String(it.articleId) === String(selection.id);
        const hasPrice = Number(it.precioUnitario) > 0;
        // Si no hay ID (carga manual previa), comparamos por descripción exacta
        const sameDesc = !it.articleId && it.descripcion === articles.find(a => String(a.id) === selection.id)?.descripcion;
        
        return (sameId || sameDesc) && hasPrice;
      });
    }

    if (existingIdx > -1) {
      // UNIFICAR: Sumar a la línea existente
      const newItems = [...items];
      const it = { ...newItems[existingIdx] };
      const art = articles.find(a => String(a.id) === String(it.articleId || selection.id));
      const ub = Number(art?.unidad_bulto) || 0;
      
      it.cantidad = Number(it.cantidad) + newQty;
      
      // Sumar bultos de forma inteligente
      const currentBultos = (it.bultos === '' || it.bultos === null) ? 0 : Number(it.bultos);
      const totalBultos = currentBultos + newBultos;
      
      if (ub > 0) {
        it.bultos = (it.cantidad % ub === 0) ? it.cantidad / ub : (totalBultos || '');
      } else {
        it.bultos = totalBultos || '';
      }
      
      // Recalcular total de la línea manteniendo el descuento original de esa línea
      const baseTotal = Number(it.cantidad) * Number(it.precioUnitario);
      it.totalLinea = baseTotal * (1 - (Number(it.descuento) || 0) / 100);
      
      newItems[existingIdx] = it;
      setItems(newItems);
    } else {
      // AGREGAR NUEVA LINEA: Si el precio es 0 o no se encontró coincidencia
      let newItem: any;
      if (isManual) {
        newItem = { id: Date.now(), articleId: null, descripcion: 'CARGA MANUAL...', cantidad: newQty, bultos: selection.bultos, precioUnitario: newPrice, descuento: 0, totalLinea: newQty * newPrice, proveedor: 'MANUAL' };
      } else {
        const art = articles.find(a => String(a.id) === selection.id);
        if (!art) return;
        const baseTotal = newQty * newPrice;
        newItem = { 
          id: Date.now(), 
          articleId: art.id, 
          descripcion: art.descripcion, 
          cantidad: newQty, 
          bultos: selection.bultos === '' ? '' : Number(selection.bultos), 
          precioUnitario: newPrice, 
          descuento: Number(selection.disc), 
          totalLinea: baseTotal * (1 - Number(selection.disc) / 100), 
          proveedor: art.proveedor || 'S/D' 
        };
      }
      setItems([...items, newItem]);
    }

    setSelection({ id: '', bultos: '', qty: 1, price: 0, disc: 0 });
    setProductSearch('');
    setIsDirty(true);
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
    setIsDirty(true);
  };

  const handleStatusChange = (newStatus: string) => {
    if (newStatus === 'Cobrado') {
      if (items.length === 0) return;
      setShowCobradoModal(true);
    } else {
      setFormData({ ...formData, estado: newStatus });
      setIsDirty(true);
    }
  };

  const confirmCobrado = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      const updatedData = { ...formData, estado: 'Cobrado' };
      await onSave({ ...updatedData, items, total: totalFinal });
      setShowCobradoModal(false);
      onCancel(); 
    } catch (e) {
      console.error(e);
      setIsSaving(false);
    }
  };

  const handleSimpleSave = async () => {
    if (isSaving || items.length === 0) return;
    setIsSaving(true);
    try {
      await onSave({ ...formData, items, total: totalFinal });
      onCancel(); 
    } catch (e) {
      console.error(e);
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/40 backdrop-blur-sm flex items-center justify-center p-0 lg:p-2 overflow-hidden">
      <div 
        className="w-full h-full lg:max-w-[99vw] lg:max-h-[98vh] bg-[#FAF3E1] lg:rounded-[1.5rem] shadow-2xl border border-white/20 overflow-hidden flex flex-col animate-m3-sheet"
      >
        <header className="px-6 py-4 flex justify-between items-center bg-[#2D3132] text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-[#417646] rounded-md shadow-sm"><Package size={16} /></div>
            <h2 className="text-[10px] font-black uppercase tracking-[0.2em] leading-none">Ventas y Presupuestos</h2>
          </div>
          <button onClick={onCancel} className="p-1 hover:bg-white/10 rounded-full transition-colors"><X size={20}/></button>
        </header>

        <div className="p-4 lg:p-6 space-y-6 overflow-y-auto scrollbar-hide flex-1">
          <div className="bg-white p-4 rounded-xl shadow-sm grid grid-cols-2 lg:grid-cols-5 gap-4">
             <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 uppercase">Tipo</label><select value={formData.tipo} onChange={e => { setFormData({...formData, tipo: e.target.value}); setIsDirty(true); }} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-black text-[10px] outline-none"><option value="Presupuesto">Presupuesto</option><option value="Venta">Venta</option></select></div>
             <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 uppercase">Número</label><div className="w-full px-3 py-2 bg-blue-50 text-blue-600 rounded-lg font-black text-[10px]">{formData.numero || 'AUTO'}</div></div>
             <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 uppercase">Fecha</label><input type="date" value={formData.fecha} onChange={e => { setFormData({...formData, fecha: e.target.value}); setIsDirty(true); }} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-black text-[10px]" /></div>
             <div className="space-y-1"><label className="text-[10px] font-black text-slate-400 uppercase">Pago</label><select value={formData.condicion} onChange={e => { setFormData({...formData, condicion: e.target.value}); setIsDirty(true); }} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-black text-[10px]"><option value="Contado">Contado</option><option value="Transferencia">Transferencia</option><option value="Cta. Cte.">Cta. Cte.</option></select></div>
             <div className="space-y-1">
               <label className="text-[10px] font-black text-slate-400 uppercase">Estado</label>
               <select 
                 value={formData.estado} 
                 onChange={e => handleStatusChange(e.target.value)} 
                 disabled={isLocked} 
                 className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-black text-[10px] outline-none"
               >
                 <option value="Pendiente">Pendiente</option>
                 <option value="Firmado">Firmado</option>
                 <option value="Cobrado">Cobrado</option>
                 <option value="Anulado">Anulado</option>
               </select>
             </div>
          </div>

          <div className="bg-white p-4 rounded-xl shadow-sm">
            <div className="relative" ref={clientSearchRef}>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Dirección de Entrega / Cliente (Editable)</label>
              <input type="text" value={clientSearch} disabled={isLocked} onChange={handleClientInputChange} onFocus={() => !formData.cliente_id && setShowClientResults(true)} placeholder="Buscar cliente o escribir dirección..." className="w-full px-4 py-3 border border-slate-200 rounded-xl font-black text-[10px]" />
              {showClientResults && !formData.cliente_id && (
                <div className="absolute left-0 right-0 top-full mt-1 z-[150] bg-white rounded-xl shadow-2xl border max-h-[250px] overflow-y-auto">
                  {filteredClients.map((c: any) => (
                    <button key={c.id} onClick={() => selectClient(c)} className="w-full text-left p-3 hover:bg-emerald-50 border-b text-[10px] font-black uppercase">{c.razon_social} - {c.direccion || 'S/D'}</button>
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
                      setSelection({ id: String(a.id), price: Number(a.precio_venta) || 0, qty: ub > 0 ? ub : 1, bultos: ub > 0 ? 1 : '', disc: 0 }); 
                      setShowProductResults(false); 
                    }} className="w-full text-left p-4 hover:bg-emerald-50 border-b flex justify-between items-center">
                      <span className="text-[11px] font-black uppercase">{a.descripcion}</span>
                      <span className="text-[10px] font-black text-emerald-600">$ {formatCurrency(Number(a.precio_venta))}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="grid grid-cols-4 gap-4">
              {[{ label: 'BULTOS', field: 'bultos', val: selection.bultos },{ label: 'UNIDADES', field: 'qty', val: selection.qty },{ label: 'P. UNIT.', field: 'price', val: selection.price },{ label: 'DESC. %', field: 'disc', val: selection.disc }].map(inp => ( 
                <div key={inp.field} className="text-center space-y-2">
                  <label className="text-[10px] font-black text-white/70 uppercase block">{inp.label}</label>
                  <input type="text" value={inp.val} onChange={e => {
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
                        } else setSelection({...selection, [inp.field]: val});
                      } else setSelection({...selection, [inp.field]: val}); 
                    }} className="w-full py-3 bg-white rounded-xl font-black text-center text-xs" />
                </div>
              ))}
            </div>
            <button onClick={handleInsertItem} disabled={!selection.id || isLocked} className="w-full py-4 bg-slate-900/60 text-white rounded-xl font-black text-[10px] uppercase tracking-widest active:scale-95">INSERTAR EN LISTADO</button>
          </div>

          <div className="space-y-2 pb-32">
            <div className="hidden lg:flex items-center gap-4 px-6 py-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
               <div className="w-6" />
               <div className="flex-1">Detalle / Producto</div>
               <div className="w-16 text-center">Bultos</div>
               <div className="w-16 text-center">Unid.</div>
               <div className="w-24 text-center">P. Unidad</div>
               <div className="w-16 text-center">Desc.</div>
               <div className="w-28 text-right">Total</div>
               <div className="w-10" />
            </div>

            {items.map((it, idx) => (
              <div key={idx} draggable onDragStart={() => handleDragStart(idx)} onDragOver={(e) => handleDragOver(e, idx)} onDragEnd={() => setDraggedIndex(null)} className={`bg-white p-3 lg:px-6 lg:py-2 rounded-2xl lg:rounded-xl shadow-sm border flex flex-col lg:flex-row items-center gap-3 lg:gap-4 transition-all ${draggedIndex === idx ? 'opacity-30 scale-95 border-emerald-500' : 'border-black/5 hover:border-emerald-200'}`}>
                
                <div className="flex w-full lg:flex-1 items-center gap-3 min-w-0">
                    <GripVertical size={20} className="text-slate-300 cursor-grab shrink-0" />
                    <div className="flex-1 min-w-0">
                        <textarea 
                          value={it.descripcion} 
                          onChange={e => updateItemField(idx, 'descripcion', e.target.value)} 
                          disabled={isLocked} 
                          rows={1}
                          onInput={(e: any) => {
                            e.target.style.height = 'auto';
                            e.target.style.height = e.target.scrollHeight + 'px';
                          }}
                          className="w-full font-black text-xs lg:text-sm uppercase bg-transparent outline-none text-slate-800 resize-none py-1 scrollbar-hide block" 
                        />
                    </div>
                </div>

                <div className="flex flex-wrap lg:flex-nowrap items-center justify-between lg:justify-end gap-2 lg:gap-4 w-full lg:w-auto shrink-0">
                    <div className="flex items-center gap-1 w-[48%] lg:w-16">
                        <span className="lg:hidden text-[8px] font-black text-slate-400 uppercase">Bult:</span>
                        <input type="text" value={it.bultos} onChange={e => updateItemField(idx, 'bultos', e.target.value)} className="w-full text-center font-black text-xs bg-slate-50 lg:bg-transparent p-1.5 lg:p-0 rounded-md outline-none" />
                    </div>
                    <div className="flex items-center gap-1 w-[48%] lg:w-16">
                        <span className="lg:hidden text-[8px] font-black text-slate-400 uppercase">Unid:</span>
                        <input type="number" value={it.cantidad} onChange={e => updateItemField(idx, 'cantidad', e.target.value)} className="w-full text-center font-black text-xs bg-slate-50 lg:bg-transparent p-1.5 lg:p-0 rounded-md outline-none" />
                    </div>
                    <div className="flex items-center gap-1 w-[48%] lg:w-24">
                        <span className="lg:hidden text-[8px] font-black text-slate-400 uppercase">P.Uni:</span>
                        <input type="number" value={it.precioUnitario} onChange={e => updateItemField(idx, 'precioUnitario', e.target.value)} className="w-full text-center font-black text-xs bg-slate-50 lg:bg-transparent p-1.5 lg:p-0 rounded-md outline-none" />
                    </div>
                    <div className="flex items-center gap-1 w-[20%] lg:w-16">
                        <span className="lg:hidden text-[8px] font-black text-slate-400 uppercase">Desc:</span>
                        <input type="number" value={it.descuento} onChange={e => updateItemField(idx, 'descuento', e.target.value)} className="w-full text-center font-black text-xs bg-slate-50 lg:bg-transparent p-1.5 lg:p-0 rounded-md outline-none" />
                    </div>
                    <div className="w-[70%] lg:w-28 text-right pr-2">
                        <p className="font-black text-xs lg:text-sm text-emerald-700">$ {formatCurrency(Number(it.totalLinea))}</p>
                    </div>
                    <button onClick={() => { setItems(items.filter((_, i) => i !== idx)); setIsDirty(true); }} disabled={isLocked} className="p-2 text-rose-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all shrink-0"><Trash2 size={16} /></button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <footer className="shrink-0 bg-white border-t p-6 lg:p-10 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 flex-1">
                <div className="bg-slate-50 px-6 py-4 rounded-[2rem] border border-slate-200 text-center">
                    <span className="text-[10px] font-black text-slate-400 uppercase mb-1 block">Sub Total</span>
                    <h3 className="text-xl font-black text-slate-600 leading-none">$ {formatCurrency(subtotal)}</h3>
                </div>
                <div className="bg-blue-50 px-6 py-4 rounded-[2rem] border border-blue-100 flex items-center gap-4">
                    <div>
                        <span className="text-[10px] font-black text-blue-600 uppercase mb-1 block">Desc. Global</span>
                        <div className="flex items-center gap-1">
                            <input type="number" value={formData.descuento_global} onChange={e => { setFormData({...formData, descuento_global: Number(e.target.value)}); setIsDirty(true); }} className="w-14 bg-transparent font-black text-xl text-blue-700 outline-none" />
                            <span className="font-black text-blue-700">%</span>
                        </div>
                    </div>
                </div>
                <div className="bg-emerald-50 px-8 py-4 rounded-[2rem] border border-emerald-100 text-center">
                    <span className="text-[10px] font-black text-emerald-600 uppercase mb-1 block">Total Operación</span>
                    <h3 className="text-3xl font-black text-slate-900 leading-none tracking-tighter">$ {formatCurrency(totalFinal)}</h3>
                </div>
            </div>
            {!isLocked && (
               <div className="flex gap-3 w-full md:w-auto">
                  <button 
                    onClick={handleSimpleSave} 
                    disabled={items.length === 0 || isSaving || !isDirty} 
                    className="w-full md:px-16 py-6 bg-[#417646] text-white rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] shadow-2xl active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                  >
                    {isSaving ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
                    Confirmar Venta
                  </button>
               </div>
            )}
        </footer>
      </div>

      {showCobradoModal && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/80 backdrop-blur-md px-4">
           <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-sm overflow-hidden animate-m3-sheet border-4 border-emerald-600">
              <div className="p-10 flex flex-col items-center text-center">
                 <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-[2rem] flex items-center justify-center mb-6 shadow-xl border-2 border-emerald-100">
                    <CheckCircle2 size={40} />
                 </div>
                 <h4 className="text-xl font-black text-emerald-700 uppercase mb-4 tracking-tighter leading-tight">Confirmar Cobro</h4>
                 <p className="text-xs font-black text-slate-600 uppercase mb-10 leading-relaxed">
                    Confirmar Cobro desea cobrarle este comprobante a <span className="text-emerald-600 font-black">{formData.nombre_comercial || formData.cliente || 'CONSUMIDOR FINAL'}</span> el importe de <span className="text-emerald-600 font-black">$ {formatCurrency(totalFinal)}</span> si preciona cobrar se archivara como finalizada.
                 </p>
                 <div className="flex gap-4 w-full">
                    <button 
                      onClick={confirmCobrado} 
                      disabled={isSaving}
                      className="flex-1 py-5 bg-emerald-600 text-white font-black rounded-2xl text-[10px] uppercase shadow-xl active:scale-95 flex items-center justify-center gap-2"
                    >
                       {isSaving ? <Loader2 className="animate-spin" size={16} /> : 'COBRAR'}
                    </button>
                    <button 
                      onClick={() => setShowCobradoModal(false)}
                      className="flex-1 py-5 bg-slate-100 text-slate-500 font-black rounded-2xl text-[10px] uppercase active:scale-95"
                    >
                       CANCELAR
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