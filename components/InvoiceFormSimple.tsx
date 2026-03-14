import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { 
  X, Trash2, Package, Camera, Search, MapPin, 
  Loader2, DollarSign, PlusCircle, UserPlus
} from 'lucide-react';

const getLocalDateISO = () => {
  return new Date().toLocaleDateString('sv-SE');
};

const InvoiceFormSimple = ({ onCancel, onSave, initialData, nextId, clients = [], articles = [], agents = [] }: any) => {
  const today = getLocalDateISO();
  const [clientSearch, setClientSearch] = useState('');
  const [showClientResults, setShowClientResults] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [showProductResults, setShowProductResults] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  const clientSearchRef = useRef<HTMLDivElement>(null);
  const productSearchRef = useRef<HTMLDivElement>(null);

  const [formData, setFormData] = useState({
    presupuesto_id: null as number | null, // Campo crítico para evitar duplicados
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
    setIsDragging(true);
    setDragStart({
      x: e.clientX - position.x,
      y: e.clientY - position.y
    });
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isDragging) {
      setPosition({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    }
  }, [isDragging, dragStart]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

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
        if (typeof initialData.items === 'string') {
          loadedItems = JSON.parse(initialData.items);
        } else if (Array.isArray(initialData.items)) {
          loadedItems = initialData.items;
        }
      } catch (e) {
        console.error("Error al parsear items:", e);
        loadedItems = [];
      }
      setItems(loadedItems);

    } else if (nextId) {
      setFormData(f => ({ ...f, numero: nextId.toString().padStart(6, '0'), presupuesto_id: null }));
    }
  }, [initialData, nextId, today]);

  const subtotal = useMemo(() => items.reduce((sum, it) => sum + (it.totalLinea || 0), 0), [items]);
  const discountAmount = useMemo(() => subtotal * (formData.descuento_global / 100), [subtotal, formData.descuento_global]);
  const totalFinal = useMemo(() => subtotal - discountAmount, [subtotal, discountAmount]);

  const filteredClients = useMemo(() => {
    const term = clientSearch.toLowerCase().trim();
    const filtered = clients.filter((c: any) => 
      (c.direccion && c.direccion.toLowerCase().includes(term)) ||
      (c.razon_social && c.razon_social.toLowerCase().includes(term)) ||
      (c.nombre_comercial && c.nombre_comercial.toLowerCase().includes(term))
    );
    return filtered.sort((a: any, b: any) => (a.razon_social || "").localeCompare(b.razon_social || "")).slice(0, 25);
  }, [clients, clientSearch]);

  const filteredArticles = useMemo(() => {
    const term = productSearch.toLowerCase().trim();
    const filtered = articles.filter((a: any) => 
      (a.descripcion && a.descripcion.toLowerCase().includes(term)) ||
      (a.categoria && a.categoria.toLowerCase().includes(term))
    );
    return filtered.sort((a: any, b: any) => (a.descripcion || "").localeCompare(b.descripcion || "")).slice(0, 25);
  }, [articles, productSearch]);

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

  const handleManualClient = () => {
    setFormData(prev => ({ ...prev, direccion: clientSearch, cliente: clientSearch, cliente_id: null }));
    setShowClientResults(false);
  };

  const addManualItem = () => {
    setItems([...items, {
      id: Date.now(),
      articleId: null,
      descripcion: 'NUEVO ÍTEM...',
      cantidad: 1,
      bultos: 0,
      precioUnitario: 0,
      descuento: 0,
      totalLinea: 0,
      isManual: true,
      proveedor: 'VARIOS'
    }]);
    setShowProductResults(false);
    setProductSearch('');
  };

  const updateItemField = (idx: number, field: string, value: any) => {
    const newItems = [...items];
    const it = { ...newItems[idx], [field]: value };
    
    const art = articles.find((a: any) => String(a.id) === String(it.articleId));
    const ub = art?.unidad_bulto || 1;

    if (field === 'cantidad') {
      const qty = Number(value);
      const isMultiple = qty > 0 && qty % ub === 0;
      it.bultos = isMultiple ? qty / ub : 0;
      it.totalLinea = qty * Number(it.precioUnitario) * (1 - Number(it.descuento) / 100);
    } else if (field === 'bultos') {
      const bultos = Number(value);
      it.cantidad = bultos * ub;
      it.totalLinea = it.cantidad * Number(it.precioUnitario) * (1 - Number(it.descuento) / 100);
    } else if (field === 'precioUnitario' || field === 'descuento') {
      const qty = Number(it.cantidad);
      const price = field === 'precioUnitario' ? Number(value) : Number(it.precioUnitario);
      const disc = field === 'descuento' ? Number(value) : Number(it.descuento);
      it.totalLinea = qty * price * (1 - disc / 100);
    } else if (field === 'descripcion') {
      it.descripcion = value;
    }
    
    newItems[idx] = it;
    setItems(newItems);
  };

  const formatCurrency = (val: any) => {
    return (Number(val) || 0).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const handleInsertItem = () => {
    if (!selection.id) return;
    const art = articles.find(a => String(a.id) === selection.id);
    if (!art) return;

    const price = Number(selection.price);
    const qty = Number(selection.qty);
    const bultos = Number(selection.bultos);
    const disc = Number(selection.disc);

    const existingIdx = items.findIndex(it => String(it.articleId) === String(art.id) && it.precioUnitario > 0);

    if (price > 0 && existingIdx !== -1) {
      const newItems = [...items];
      const it = { ...newItems[existingIdx] };
      it.cantidad += qty;
      it.bultos += bultos;
      it.totalLinea = it.cantidad * it.precioUnitario * (1 - it.descuento / 100);
      newItems[existingIdx] = it;
      setItems(newItems);
    } else {
      setItems([...items, {
        id: Date.now(),
        articleId: art.id,
        descripcion: art.descripcion,
        cantidad: qty,
        bultos: bultos,
        precioUnitario: price,
        descuento: disc,
        totalLinea: qty * price * (1 - disc / 100),
        proveedor: art.proveedor || 'S/D'
      }]);
    }

    setSelection({ id: '', bultos: 1, qty: 1, price: 0, disc: 0 });
    setProductSearch('');
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/40 backdrop-blur-sm">
      <div 
        className="w-full max-w-6xl max-h-[95vh] bg-[#FAF3E1] rounded-[1.5rem] shadow-2xl border border-white/20 overflow-hidden flex flex-col"
        style={{
          position: 'absolute',
          left: `${position.x}px`,
          top: `${position.y}px`,
          cursor: isDragging ? 'grabbing' : 'default'
        }}
      >
        
        <header 
          className="px-6 py-6 flex justify-between items-center bg-[#2D3132] text-white shrink-0 cursor-move"
          onMouseDown={handleMouseDown}
        >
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
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Estado</label>
              <select value={formData.estado} onChange={e => setFormData({...formData, estado: e.target.value})} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-black text-[10px] outline-none">
                <option value="Pendiente">Pendiente</option>
                <option value="Firmado">Firmado</option>
                <option value="Cobrado">Cobrado</option>
              </select>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl shadow-sm space-y-4">
            <div className="relative" ref={clientSearchRef}>
              <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Dirección de Entrega / Cliente (Editable)</label>
              <div className="relative">
                <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-[#417646]" size={16} />
                <input 
                  type="text" 
                  value={clientSearch}
                  onChange={(e) => { setClientSearch(e.target.value); setShowClientResults(true); setFormData(prev => ({ ...prev, direccion: e.target.value })); }}
                  onFocus={() => setShowClientResults(true)}
                  placeholder="Escriba dirección o nombre..."
                  className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-xl font-black text-[10px] outline-none"
                />
              </div>
              {showClientResults && (
                <div className="absolute left-0 right-0 top-full mt-1 z-[150] bg-white rounded-xl shadow-2xl border border-black/5 max-h-[250px] overflow-y-auto">
                  {clientSearch && (
                    <button onClick={handleManualClient} className="w-full text-left p-4 bg-blue-50 hover:bg-blue-100 border-b border-blue-200 flex items-center gap-3 text-blue-700">
                      <UserPlus size={18} />
                      <span className="text-[10px] font-black uppercase tracking-widest">+ USAR DIRECCIÓN MANUAL</span>
                    </button>
                  )}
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
                placeholder="BUSCAR PRODUCTOS..."
                className="w-full pl-11 pr-4 py-4 bg-white border-none rounded-xl font-black text-[11px] outline-none"
              />
              {showProductResults && (
                <div className="absolute left-0 right-0 top-full mt-2 z-[99999] bg-white rounded-xl shadow-2xl border border-black/5 max-h-[300px] overflow-y-auto">
                   <button onClick={addManualItem} className="w-full text-left p-4 bg-blue-50 hover:bg-blue-100 border-b border-blue-200 flex items-center gap-3 text-blue-700">
                      <PlusCircle size={18} />
                      <span className="text-[11px] font-black uppercase tracking-widest">+ AGREGAR ÍTEM MANUAL</span>
                   </button>
                   {filteredArticles.map((a: any) => (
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
                        <span className="text-[9px] font-black text-emerald-600">$ {formatCurrency(a.precio_venta)}</span>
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
                        if (selection.id) {
                          const art = articles.find(a => String(a.id) === selection.id);
                          const ub = art?.unidad_bulto || 1;
                          if (inp.field === 'bultos') {
                            setSelection({...selection, bultos: val, qty: val * ub});
                          } else if (inp.field === 'qty') {
                            const isMultiple = val > 0 && val % ub === 0;
                            setSelection({...selection, qty: val, bultos: isMultiple ? val / ub : 0});
                          } else {
                            setSelection({...selection, [inp.field]: val});
                          }
                        } else {
                          setSelection({...selection, [inp.field]: val});
                        }
                      }}
                      className="w-full py-3 bg-white rounded-xl font-black text-center text-xs outline-none" 
                    />
                 </div>
               ))}
            </div>

            <button 
              onClick={handleInsertItem}
              disabled={!selection.id}
              className="w-full py-4 bg-[#2D3132]/60 text-white rounded-xl font-black text-[10px] uppercase tracking-[0.2em] transition-all disabled:opacity-50"
            >
               INSERTAR EN LISTADO
            </button>
          </div>

          <div className="bg-white p-4 rounded-xl shadow-sm overflow-x-auto">
             <table className="w-full text-[10px]">
               <thead>
                 <tr className="border-b">
                   <th className="text-left p-2 font-black text-slate-700">Detalle</th>
                   <th className="text-center p-2 font-black text-slate-700">Bultos</th>
                   <th className="text-center p-2 font-black text-slate-700">Unidades</th>
                   <th className="text-center p-2 font-black text-slate-700">P. Unitario</th>
                   <th className="text-center p-2 font-black text-slate-700">Total</th>
                   <th className="text-center p-2 font-black text-slate-700"></th>
                 </tr>
               </thead>
               <tbody>
                 {items.map((it, idx) => (
                   <tr key={idx} className="border-b">
                     <td className="p-2">
                        <input value={it.descripcion} onChange={e => updateItemField(idx, 'descripcion', e.target.value)} className="w-full font-black uppercase outline-none bg-transparent border-b border-transparent focus:border-emerald-500" />
                     </td>
                     <td className="p-2 text-center">
                        <input type="number" value={it.bultos} onChange={e => updateItemField(idx, 'bultos', e.target.value)} className="w-12 text-center outline-none bg-transparent" />
                     </td>
                     <td className="p-2 text-center">
                        <input type="number" value={it.cantidad} onChange={e => updateItemField(idx, 'cantidad', e.target.value)} className="w-12 text-center outline-none bg-transparent" />
                     </td>
                     <td className="p-2 text-center">
                        <input type="number" value={it.precioUnitario} onChange={e => updateItemField(idx, 'precioUnitario', e.target.value)} className="w-20 text-center outline-none bg-transparent" />
                     </td>
                     <td className="p-2 text-center font-black text-emerald-700">$ {formatCurrency(it.totalLinea)}</td>
                     <td className="p-2 text-center">
                       <button onClick={() => setItems(items.filter((_, i) => i !== idx))} className="text-rose-400 p-1 hover:bg-rose-50 rounded"><Trash2 size={12} /></button>
                     </td>
                   </tr>
                 ))}
               </tbody>
             </table>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex gap-8">
              <div className="text-center">
                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Subtotal</p>
                <p className="text-sm font-black text-slate-700">$ {formatCurrency(subtotal)}</p>
              </div>
              <div className="text-center">
                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Desc. Global %</p>
                <input type="number" value={formData.descuento_global} onChange={e => setFormData({...formData, descuento_global: Number(e.target.value)})} className="w-16 text-center font-black text-sm border-b-2 border-emerald-500 outline-none" />
              </div>
            </div>
            
            <div className="bg-emerald-600 text-white px-10 py-4 rounded-2xl text-center shadow-xl">
              <p className="text-[8px] font-black uppercase tracking-widest opacity-70">Total Final</p>
              <p className="text-2xl font-black tracking-tighter">$ {formatCurrency(totalFinal)}</p>
            </div>

            <button 
              onClick={() => { setIsSaving(true); onSave({...formData, items, total: totalFinal}).finally(() => setIsSaving(false)); }}
              disabled={items.length === 0 || isSaving}
              className="px-10 py-4 bg-[#417646] text-white rounded-xl font-black text-xs uppercase tracking-widest shadow-lg active:scale-95 transition-all flex items-center gap-2"
            >
              {isSaving ? <Loader2 className="animate-spin" size={16} /> : 'Confirmar Venta'}
            </button>
          </div>

        </div>
      </div>
    </div>
  );
};

export default InvoiceFormSimple;