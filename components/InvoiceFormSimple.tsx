"use client";

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  X, Trash2, Package, Search, MapPin, 
  Loader2, DollarSign, GripVertical, CheckCircle2, Save, AlertTriangle, Printer, XCircle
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

const InvoiceFormSimple = ({ onCancel, onSave, initialData, nextId, clients = [], articles = [], agents = [], addToast }: any) => {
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

  const isLocked = useMemo(() => initialData?.estado === 'Cobrado' || initialData?.estado === 'Pagado' || initialData?.estado === 'Saldo Pasado', [initialData]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (clientSearchRef.current && !clientSearchRef.current.contains(event.target as Node)) setShowClientResults(false);
      if (productSearchRef.current && !productSearchRef.current.contains(event.target as Node)) setShowProductResults(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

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
      
      // Enriquecer items cargados con proveedor si falta
      const enriched = loadedItems.map((it: any) => {
        if (!it.proveedor && it.articleId) {
          const art = articles.find((a: any) => String(a.id) === String(it.articleId));
          return { ...it, proveedor: art?.proveedor || 'S/D' };
        }
        return it;
      });
      
      setItems(enriched);
      setIsDirty(false);
    } else if (nextId) {
      setFormData(f => ({ ...f, numero: nextId.toString().padStart(6, '0'), presupuesto_id: null, estado: 'Pendiente' }));
      setIsDirty(false);
    }
  }, [initialData, nextId, today, articles]);

  const subtotal = useMemo(() => items.reduce((sum, it) => sum + (Number(it.totalLinea) || 0), 0), [items]);
  const discountAmount = useMemo(() => subtotal * (Number(formData.descuento_global || 0) / 100), [subtotal, formData.descuento_global]);
  const totalFinal = subtotal - discountAmount;

  const filteredClients = useMemo(() => {
    const term = clientSearch.toLowerCase().trim();
    if (!term) return (clients || []).slice(0, 25);
    return (clients || []).filter((c: any) => 
      (c.direccion?.toLowerCase().includes(term)) || 
      (c.razon_social?.toLowerCase().includes(term)) ||
      (c.nombre_comercial?.toLowerCase().includes(term))
    ).slice(0, 25);
  }, [clients, clientSearch]);

  const selectClient = (c: any) => {
    if (isLocked) return;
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

  const updateItemField = (idx: number, field: string, value: any) => {
    if (isLocked) return;
    const newItems = [...items];
    const it = { ...newItems[idx] };
    if (field === 'descripcion') it.descripcion = value;
    else {
        const numVal = value === '' ? '' : Number(value);
        it[field] = numVal;
        const art = articles.find((a: any) => String(a.id) === String(it.articleId));
        const ub = Number(art?.unidades_bulto || art?.unidad_bulto) || 0;
        if (field === 'cantidad') it.bultos = (ub > 0 && Number(numVal) % ub === 0) ? Number(numVal) / ub : '';
        else if (field === 'bultos') if (ub > 0) it.cantidad = Number(numVal) * ub;
        const baseTotal = (Number(it.cantidad) || 0) * (Number(it.precioUnitario) || 0);
        it.totalLinea = baseTotal * (1 - (Number(it.descuento) || 0) / 100);
    }
    newItems[idx] = it;
    setItems(newItems);
    setIsDirty(true);
  };

  const handleDragStart = (idx: number) => !isLocked && setDraggedIndex(idx);
  const handleDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    if (isLocked || draggedIndex === null || draggedIndex === idx) return;
    const newItems = [...items];
    const item = newItems.splice(draggedIndex, 1)[0];
    newItems.splice(idx, 0, item);
    setDraggedIndex(idx);
    setItems(newItems);
    setIsDirty(true);
  };
  const handleDragEnd = () => setDraggedIndex(null);

  const handleInsertItem = () => {
    if (!selection.id || isLocked) return;
    const isManual = selection.id === 'manual_blank';
    const newQty = Number(selection.qty) || 0;
    const newBultos = Number(selection.bultos) || 0;
    const newPrice = Number(selection.price) || 0;
    const newDisc = Number(selection.disc) || 0;

    const selectedArt = articles.find(a => String(a.id) === selection.id);
    const targetDesc = isManual ? 'CARGA MANUAL...' : (selectedArt?.descripcion || '').trim().toUpperCase();

    const existingIdx = (newQty > 0 && newPrice > 0) ? items.findIndex(it => {
      const isSame = (!isManual && it.articleId && String(it.articleId) === String(selection.id)) ||
                     (String(it.descripcion).trim().toUpperCase() === targetDesc);
      return isSame && Number(it.cantidad) > 0 && Number(it.precioUnitario) > 0;
    }) : -1;

    if (existingIdx > -1) {
      const newItems = [...items];
      const it = { ...newItems[existingIdx] };
      it.cantidad = Number(it.cantidad) + newQty;
      const prevBultos = it.bultos === '' ? 0 : Number(it.bultos);
      it.bultos = (prevBultos + newBultos) || '';
      it.precioUnitario = newPrice; 
      const baseTotal = Number(it.cantidad) * Number(it.precioUnitario);
      it.totalLinea = baseTotal * (1 - (Number(it.descuento) || 0) / 100);
      newItems[existingIdx] = it;
      setItems(newItems);
      addToast("Artículo existente: se sumaron cantidades");
    } else {
      let newItem: any;
      if (isManual) {
        newItem = { articleId: null, descripcion: 'CARGA MANUAL...', cantidad: newQty, bultos: selection.bultos, precioUnitario: newPrice, descuento: 0, totalLinea: newQty * newPrice, proveedor: 'MANUAL', categoria: 'MANUAL' };
      } else {
        if (!selectedArt) return;
        newItem = { articleId: selectedArt.id, descripcion: selectedArt.descripcion, cantidad: newQty, bultos: selection.bultos, precioUnitario: newPrice, descuento: newDisc, totalLinea: (newQty * newPrice) * (1 - newDisc / 100), proveedor: selectedArt.proveedor || 'S/D', categoria: selectedArt.categoria || 'VARIOS' };
      }
      setItems([...items, newItem]);
    }

    setProductSearch('');
    setSelection({ id: '', bultos: '', qty: 1, price: 0, disc: 0 });
    setIsDirty(true);
  };

  const handleSimpleSave = async (finalStatus?: string) => {
    if (isSaving || items.length === 0) return;
    const statusToSave = finalStatus || formData.estado;
    setIsSaving(true);
    try {
      const payload = { ...formData, estado: statusToSave, items, total: Number(totalFinal.toFixed(2)), cliente: (formData.cliente || clientSearch).trim() };
      await onSave(payload);
      setIsDirty(false);
    } catch (e) { 
      console.error(e); 
      setIsSaving(false); 
    }
  };

  const handleStatusChange = (val: string) => {
    if (isLocked) return;
    if (val === 'Cobrado') setShowCobradoModal(true);
    else { 
      setFormData({...formData, estado: val}); 
      setIsDirty(true);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/40 backdrop-blur-sm flex items-center justify-center p-0 lg:p-2">
      <div className="w-full h-full lg:max-w-[99vw] lg:max-h-[98vh] bg-[#FAF3E1] lg:rounded-[1.5rem] shadow-2xl border border-white/20 overflow-hidden flex flex-col animate-m3-sheet">
        <header className="px-6 py-4 flex justify-between items-center bg-[#2D3132] text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-[#417646] rounded-md shadow-sm"><Package size={16} /></div>
            <h2 className="text-[10px] font-black uppercase tracking-[0.2em] leading-none">Ventas y Presupuestos</h2>
          </div>
          <button onClick={onCancel} className="p-1 hover:bg-white/10 rounded-full transition-colors"><X size={20}/></button>
        </header>

        <div className="p-4 lg:p-6 space-y-6 overflow-y-auto scrollbar-hide flex-1">
          <div className="bg-white p-4 rounded-xl shadow-sm grid grid-cols-2 lg:grid-cols-5 gap-4">
             <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase">Tipo</label>
                <select value={formData.tipo} onChange={e => { setFormData({...formData, tipo: e.target.value}); setIsDirty(true); }} disabled={isLocked} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-black text-[10px] outline-none">
                  <option value="Presupuesto">Presupuesto</option>
                  <option value="Venta">Venta</option>
                </select>
             </div>
             <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase">Número</label>
                <div className="w-full px-3 py-2 bg-blue-50 text-blue-600 rounded-lg font-black text-[10px]">{formData.numero || 'AUTO'}</div>
             </div>
             <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase">Fecha</label>
                <input
                  type="date"
                  value={formData.fecha}
                  onChange={e => { setFormData({...formData, fecha: e.target.value}); setIsDirty(true); }}
                  onMouseDown={e => e.stopPropagation()}
                  onClick={e => {
                    if (isLocked) return;
                    const input = e.currentTarget as HTMLInputElement & { showPicker?: () => void };
                    try { input.showPicker?.(); } catch {}
                  }}
                  disabled={isLocked}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-black text-[10px] cursor-pointer"
                />
             </div>
             <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase">Pago</label>
                <select value={formData.condicion} onChange={e => { setFormData({...formData, condicion: e.target.value}); setIsDirty(true); }} disabled={isLocked} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-black text-[10px]">
                  <option value="Contado">Contado</option>
                  <option value="Transferencia">Transferencia</option>
                  <option value="Cta. Cte.">Cta. Cte.</option>
                </select>
             </div>
             <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase">Estado</label>
                <select value={formData.estado} onChange={e => handleStatusChange(e.target.value)} disabled={isLocked} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-black text-[10px] outline-none">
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
              <input type="text" value={clientSearch} disabled={isLocked} onFocus={() => !isLocked && setShowClientResults(true)} onChange={(e) => { setClientSearch(e.target.value); setFormData(prev => ({...prev, cliente: e.target.value})); setShowClientResults(true); setIsDirty(true); }} placeholder="Buscar cliente o escribir dirección..." className="w-full px-4 py-3 border border-slate-200 rounded-xl font-black text-[10px]" />
              {showClientResults && filteredClients.length > 0 && !isLocked && (
                <div className="absolute left-0 right-0 top-full mt-1 z-[150] bg-white rounded-xl shadow-2xl border max-h-[250px] overflow-y-auto">
                  {filteredClients.map((c: any) => (
                    <button key={c.id} onClick={() => selectClient(c)} className="w-full text-left p-3 hover:bg-emerald-50 border-b text-[10px] font-black uppercase">
                      {c.razon_social} {c.nombre_comercial ? `(${c.nombre_comercial})` : ''} - {c.direccion || 'S/D'}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="bg-[#417646] p-6 rounded-xl shadow-xl space-y-4">
             <div className="relative" ref={productSearchRef}>
              <input type="text" value={productSearch} disabled={isLocked} onChange={(e) => { setProductSearch(e.target.value); setShowProductResults(true); }} onFocus={() => !isLocked && setShowProductResults(true)} placeholder="BUSCAR PRODUCTOS (A-Z)..." className="w-full px-4 py-4 bg-white rounded-xl font-black text-[11px]" />
              {showProductResults && !isLocked && (
                <div className="absolute left-0 right-0 top-full mt-2 z-[99999] bg-white rounded-xl shadow-2xl border max-h-[300px] overflow-y-auto">
                  <button onClick={() => { setProductSearch('CARGA MANUAL...'); setSelection({ id: 'manual_blank', price: 0, qty: 1, bultos: '', disc: 0 }); setShowProductResults(false); }} className="w-full text-left p-4 bg-blue-50 font-black text-[11px] text-blue-700">+ AGREGAR ITEM MANUAL</button>
                  {articles.filter((a:any) => a.descripcion.toLowerCase().includes(productSearch.toLowerCase())).slice(0,30).map((a: any) => (
                    <button key={a.id} onClick={() => { setProductSearch(a.descripcion); const ub = Number(a.unidad_bulto) || 0; setSelection({ id: String(a.id), price: Number(a.precio_venta) || 0, qty: ub > 0 ? ub : 1, bultos: ub > 0 ? 1 : '', disc: 0 }); setShowProductResults(false); }} className="w-full text-left p-4 hover:bg-emerald-50 border-b flex justify-between items-center">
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
                  <input type="text" value={inp.val} disabled={isLocked} onChange={e => {
                      const rawVal = e.target.value;
                      const val = rawVal === '' ? '' : Number(rawVal); 
                      if (selection.id && selection.id !== 'manual_blank') { 
                        const art = articles.find((a:any) => String(a.id) === selection.id); 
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
            {items.map((it, idx) => (
              <div key={idx} draggable={!isLocked} onDragStart={() => handleDragStart(idx)} onDragOver={(e) => handleDragOver(e, idx)} onDragEnd={handleDragEnd} className={`bg-white p-3 lg:px-6 lg:py-2 rounded-xl border flex flex-col lg:flex-row items-center gap-3 transition-all ${draggedIndex === idx ? 'opacity-30 scale-95 border-emerald-500' : 'border-black/5 hover:border-emerald-200'}`}>
                <div className="flex flex-1 items-center gap-3 min-w-0 w-full">
                    <GripVertical size={20} className="text-slate-300 cursor-grab shrink-0" />
                    <textarea value={it.descripcion} onChange={e => updateItemField(idx, 'descripcion', e.target.value)} disabled={isLocked} rows={1} className="flex-1 font-black text-xs uppercase bg-transparent outline-none text-slate-800 resize-none py-1" />
                </div>
                <div className="flex flex-wrap lg:flex-nowrap items-center justify-between lg:justify-end gap-2 lg:gap-4 w-full lg:w-auto shrink-0">
                    <div className="flex items-center gap-1 w-[48%] lg:w-16"><span className="lg:hidden text-[8px] font-black text-slate-400 uppercase">Bult:</span><input type="text" value={it.bultos} onChange={e => updateItemField(idx, 'bultos', e.target.value)} disabled={isLocked} className="w-full text-center font-black text-xs bg-slate-50 lg:bg-transparent p-1.5 lg:p-0 rounded-md outline-none" /></div>
                    <div className="flex items-center gap-1 w-[48%] lg:w-16"><span className="lg:hidden text-[8px] font-black text-slate-400 uppercase">Unid:</span><input type="text" value={it.cantidad} onChange={e => updateItemField(idx, 'cantidad', e.target.value)} disabled={isLocked} className="w-full text-center font-black text-xs bg-slate-50 lg:bg-transparent p-1.5 lg:p-0 rounded-md outline-none" /></div>
                    <div className="flex items-center gap-1 w-[48%] lg:w-24"><span className="lg:hidden text-[8px] font-black text-slate-400 uppercase">Prec:</span><input type="number" value={it.precioUnitario} onChange={e => updateItemField(idx, 'precioUnitario', e.target.value)} disabled={isLocked} className="w-full text-center font-black text-xs bg-slate-50 lg:bg-transparent p-1.5 lg:p-0 rounded-md outline-none" /></div>
                    <div className="flex items-center gap-1 w-[48%] lg:w-16"><span className="lg:hidden text-[8px] font-black text-slate-400 uppercase">Desc%:</span><input type="number" value={it.descuento} onChange={e => updateItemField(idx, 'descuento', e.target.value)} disabled={isLocked} className="w-full text-center font-black text-xs bg-slate-50 lg:bg-transparent p-1.5 lg:p-0 rounded-md outline-none" /></div>
                    <div className="w-full lg:w-28 text-right lg:pr-2"><p className="font-black text-xs lg:text-sm text-emerald-700">$ {formatCurrency(Number(it.totalLinea))}</p></div>
                    <button onClick={() => { setItems(items.filter((_, i) => i !== idx)); setIsDirty(true); }} disabled={isLocked} className="p-2 text-rose-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all shrink-0"><Trash2 size={16} /></button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <footer className="shrink-0 bg-white border-t p-6 lg:px-12 lg:py-8 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="flex flex-wrap items-center justify-around flex-1 gap-4 lg:gap-12 w-full">
                <div className="flex items-center gap-4">
                    <span className="text-base font-black text-slate-400 uppercase tracking-widest">Subtotal</span>
                    <span className="text-base font-black text-slate-800 tracking-tighter">$ {formatCurrency(subtotal)}</span>
                </div>
                
                <div className="flex items-center gap-4">
                    <span className="text-base font-black text-slate-400 uppercase tracking-widest">Desc %</span>
                    <input 
                      type="number" 
                      value={formData.descuento_global} 
                      disabled={isLocked} 
                      onChange={e => { setFormData({...formData, descuento_global: Number(e.target.value)}); setIsDirty(true); }} 
                      className="w-20 py-2 bg-slate-50 border border-slate-200 rounded-xl text-center font-black text-base outline-none focus:border-emerald-500" 
                    />
                </div>

                <div className="flex items-center gap-4 bg-emerald-50 px-8 py-3 rounded-2xl border border-emerald-100">
                    <span className="text-base font-black text-emerald-600 uppercase tracking-widest">Total Final</span>
                    <span className="text-base font-black text-emerald-700 tracking-tighter">$ {formatCurrency(totalFinal)}</span>
                </div>
            </div>

            <button onClick={() => handleSimpleSave()} disabled={items.length === 0 || isSaving || (!isDirty && !isLocked)} className="w-full md:w-auto md:px-14 py-5 bg-slate-900 text-emerald-400 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl active:scale-95 transition-all flex items-center justify-center gap-2 shrink-0 disabled:opacity-50">
              {isSaving ? <Loader2 className="animate-spin" size={18} /> : <CheckCircle2 size={18} />}
              {isLocked ? 'Cerrar Formulario' : 'Confirmar Venta'}
            </button>
        </footer>
      </div>

      {showCobradoModal && (
        <div className="fixed inset-0 z-[10000] bg-black/60 backdrop-blur-md flex items-center justify-center p-4 animate-m3-sheet">
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-lg overflow-hidden border-4 border-emerald-600">
            <div className="p-10 flex flex-col items-center text-center">
              <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-[2rem] flex items-center justify-center mb-6 shadow-xl border-2 border-emerald-100">
                <DollarSign size={40} />
              </div>
              <h3 className="text-xl font-black text-emerald-700 uppercase tracking-tighter mb-4">¿Confirmar Cobro?</h3>
              <p className="text-slate-600 font-bold mb-10 leading-relaxed text-sm uppercase">
                DESEA COBRAR ESTE PRESUPUESTO A NOMBRE DE {(formData.nombre_comercial || formData.cliente || 'CLIENTE').toUpperCase()} POR UN VALOR DE $ {formatCurrency(totalFinal)}. AL CONFIRMAR, SE GUARDARÁ COMO FINALIZADA.
              </p>
              <div className="flex gap-4 w-full">
                <button 
                  onClick={() => { setShowCobradoModal(false); handleSimpleSave('Cobrado'); }} 
                  className="flex-1 py-4 bg-emerald-600 text-white font-black rounded-2xl hover:bg-emerald-700 transition-all shadow-xl active:scale-95 uppercase text-xs tracking-widest flex items-center justify-center gap-2"
                >
                  <CheckCircle2 size={16} />
                  COBRAR
                </button>
                <button 
                  onClick={() => setShowCobradoModal(false)} 
                  className="flex-1 py-4 bg-slate-100 text-slate-500 font-black rounded-2xl hover:bg-slate-200 transition-all active:scale-95 uppercase text-xs tracking-widest flex items-center justify-center gap-2"
                >
                  <XCircle size={16} />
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