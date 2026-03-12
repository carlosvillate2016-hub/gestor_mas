import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  X, Trash2, Package, Camera, Search, MapPin, 
  Loader2, DollarSign
} from 'lucide-react';
import BarcodeScanner from './BarcodeScanner';

const getLocalDateISO = () => {
  return new Date().toLocaleDateString('sv-SE');
};

const InvoiceForm = ({ onCancel, onSave, initialData, nextId, clients = [], articles = [], agents = [] }: any) => {
  const today = getLocalDateISO();
  const [isScanning, setIsScanning] = useState(false);
  const [clientSearch, setClientSearch] = useState('');
  const [showClientResults, setShowClientResults] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [showProductResults, setShowProductResults] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  const clientSearchRef = useRef<HTMLDivElement>(null);
  const productSearchRef = useRef<HTMLDivElement>(null);

  const [formData, setFormData] = useState({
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

  useEffect(() => {
    if (initialData) {
      setFormData({ 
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
      setItems(Array.isArray(initialData.items) ? initialData.items : []);
    } else if (nextId) {
      setFormData(f => ({ ...f, numero: nextId.toString().padStart(6, '0') }));
    }
  }, [initialData, nextId, today]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (clientSearchRef.current && !clientSearchRef.current.contains(event.target as Node)) setShowClientResults(false);
      if (productSearchRef.current && !productSearchRef.current.contains(event.target as Node)) setShowProductResults(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const subtotalSum = useMemo(() => items.reduce((a, b) => a + (Number(b.totalLinea) || 0), 0), [items]);
  const discountAmount = useMemo(() => (subtotalSum * Number(formData.descuento_global || 0)) / 100, [subtotalSum, formData.descuento_global]);
  const totalFinal = useMemo(() => Math.round((subtotalSum - discountAmount) * 100) / 100, [subtotalSum, discountAmount]);
  const totalBultos = useMemo(() => items.reduce((a, b) => a + (Number(b.bultos) || 0), 0), [items]);

  const filteredClients = useMemo(() => {
    if (!clientSearch) return clients.slice(0, 10);
    const term = clientSearch.toLowerCase();
    return clients.filter((c: any) => 
      (c.direccion || "").toLowerCase().includes(term) || 
      (c.razon_social || "").toLowerCase().includes(term)
    ).slice(0, 30);
  }, [clients, clientSearch]);

  const filteredArticles = useMemo(() => {
    if (!productSearch) return articles.slice(0, 10);
    const term = productSearch.toLowerCase();
    return articles.filter((a: any) => 
      (a.descripcion || "").toLowerCase().includes(term) || 
      (a.categoria || "").toLowerCase().includes(term)
    ).slice(0, 30);
  }, [articles, productSearch]);

  const selectClient = (c: any) => {
    setFormData(prev => ({
      ...prev, 
      cliente: c.nombre_comercial || c.razon_social,
      direccion: c.direccion || '',
      cuit: c.cuit || '',
      cliente_id: c.id,
      agente_nombre: c.agente || '',
      transportista_nombre: c.transportista || '',
      cliente_tel: c.telefono || '',
      cliente_localidad: c.localidad || ''
    }));
    setClientSearch(c.direccion || c.razon_social);
    setShowClientResults(false);
  };

  const updateSelection = (field: string, value: any) => {
    const next = { ...selection, [field]: value };
    if (field === 'id') {
      const art = articles.find((a: any) => String(a.id) === String(value));
      if (art) {
        next.price = Number(art.precio_venta) || 0;
        const ub = Number(art.unidad_bulto) || 0;
        next.bultos = ub > 0 ? 1 : 0;
        next.qty = ub > 0 ? ub : 1;
      }
    } else if (field === 'bultos') {
      const art = articles.find((a: any) => String(a.id) === selection.id);
      const ub = art ? Number(art.unidad_bulto) : 0;
      if (ub > 0) next.qty = Number(value) * ub;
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
      descuento: Number(selection.disc),
      categoria: art?.categoria || 'VARIOS',
      totalLinea: Math.round(Number(selection.qty) * Number(selection.price) * (1 - Number(selection.disc)/100) * 100) / 100
    };
    setItems([...items, newItem]);
    setSelection({ id: '', bultos: 1, qty: 1, price: 0, disc: 0 });
    setProductSearch('');
  };

  const formatCurrency = (val: any) => {
    return (Number(val) || 0).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm flex items-center justify-center p-0 lg:p-4">
      <div className="w-full h-full lg:max-w-6xl lg:max-h-[95vh] bg-[#FAF3E1] lg:rounded-[1.5rem] shadow-2xl overflow-hidden flex flex-col relative border border-white/20">
        
        {/* HEADER */}
        <header className="px-6 py-4 flex justify-between items-center bg-[#2D3132] text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-[#417646] rounded-md shadow-sm">
                <Package size={16} />
            </div>
            <h2 className="text-[10px] font-black uppercase tracking-[0.2em] leading-none">Ventas y Presupuestos</h2>
          </div>
          <button onClick={onCancel} className="p-1 hover:bg-white/10 rounded-full transition-colors"><X size={20}/></button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 lg:p-8 space-y-6 bg-[#FAF3E1]">
          
          {/* METADATOS */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="space-y-1">
              <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Tipo Doc.</label>
              <select value={formData.tipo} onChange={e => setFormData({...formData, tipo: e.target.value})} className="w-full px-3 py-2 bg-white rounded-lg font-black text-[10px] outline-none shadow-sm border-none appearance-none">
                <option value="Presupuesto">Presupuesto</option>
                <option value="Venta">Venta</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">N° Comprobante</label>
              <div className="w-full px-3 py-2 bg-blue-50/50 text-blue-600 rounded-lg font-black text-[10px] shadow-inner">{formData.numero}</div>
            </div>
            <div className="space-y-1">
              <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Fecha</label>
              <input type="date" value={formData.fecha} onChange={e => setFormData({...formData, fecha: e.target.value})} className="w-full px-3 py-2 bg-white rounded-lg font-black text-[10px] outline-none shadow-sm border-none" />
            </div>
            <div className="space-y-1">
              <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Cond. Pago</label>
              <select value={formData.condicion} onChange={e => setFormData({...formData, condicion: e.target.value})} className="w-full px-3 py-2 bg-white rounded-lg font-black text-[10px] outline-none shadow-sm border-none appearance-none">
                <option value="Contado">Contado</option>
                <option value="Cta. Cte.">Cta. Cte.</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Estado</label>
              <div className="w-full px-3 py-2 bg-white rounded-lg font-black text-[10px] text-slate-600 shadow-sm">{formData.estado}</div>
            </div>
          </div>

          {/* BUSCADOR DE CLIENTE */}
          <div className="relative" ref={clientSearchRef}>
            <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Dirección de Entrega / Cliente (Editable)</label>
            <div className="relative">
              <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-[#417646]" size={16} />
              <input 
                type="text" 
                value={clientSearch}
                onChange={(e) => { setClientSearch(e.target.value); setShowClientResults(true); }}
                onFocus={() => setShowClientResults(true)}
                placeholder="Escriba para buscar o edite la dirección seleccionada..."
                className="w-full pl-11 pr-4 py-3.5 bg-white border-none rounded-xl font-black text-[10px] outline-none shadow-sm"
              />
            </div>
            {showClientResults && (
              <div className="absolute left-0 right-0 top-full mt-1 z-[150] bg-white rounded-xl shadow-2xl border border-black/5 max-h-[200px] overflow-y-auto scrollbar-hide">
                {filteredClients.map((c: any) => (
                  <button key={c.id} onClick={() => selectClient(c)} className="w-full text-left p-3 hover:bg-emerald-50 border-b border-slate-50 text-[10px] font-black uppercase">
                    {c.direccion || c.razon_social}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* PANEL DE PRODUCTOS */}
          <div className="bg-[#417646] p-4 lg:p-10 rounded-[2.5rem] shadow-xl space-y-6">
            <div className="relative" ref={productSearchRef}>
              <div className="relative flex items-center">
                <Search className="absolute left-4 text-slate-400" size={18} />
                <input 
                  type="text"
                  value={productSearch}
                  onChange={(e) => { setProductSearch(e.target.value); setShowProductResults(true); }}
                  onFocus={() => setShowProductResults(true)}
                  placeholder="ESCRIBA PARA BUSCAR PRODUCTOS..."
                  className="w-full pl-11 pr-14 py-4 lg:py-5 bg-white border-none rounded-2xl font-black text-[11px] lg:text-sm outline-none shadow-inner"
                />
                <button onClick={() => setIsScanning(true)} className="absolute right-4 p-2 bg-slate-100 rounded-lg text-slate-500 hover:bg-slate-200 transition-colors">
                  <Camera size={20} />
                </button>
              </div>
              {showProductResults && (
                <div className="absolute left-0 right-0 top-full mt-2 z-[160] bg-white rounded-2xl shadow-2xl border border-black/5 max-h-[300px] overflow-y-auto scrollbar-hide">
                   {filteredArticles.map((a: any) => (
                     <button key={a.id} onClick={() => { updateSelection('id', String(a.id)); setProductSearch(a.descripcion); setShowProductResults(false); }} className="w-full text-left p-4 hover:bg-emerald-50 border-b border-slate-50 flex justify-between items-center group">
                        <span className="text-[11px] font-black text-slate-700 uppercase">{a.descripcion}</span>
                        <span className="text-[9px] font-black text-emerald-600">$ {a.precio_venta}</span>
                     </button>
                   ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-4 gap-2 lg:gap-4">
               {[
                 { label: 'BULTOS', field: 'bultos', val: selection.bultos },
                 { label: 'UNIDADES', field: 'qty', val: selection.qty },
                 { label: 'P. UNIT.', field: 'price', val: selection.price },
                 { label: 'DESC. %', field: 'disc', val: selection.disc }
               ].map(inp => (
                 <div key={inp.field} className="text-center space-y-1.5">
                    <label className="text-[7px] font-black text-white/70 uppercase tracking-widest block">{inp.label}</label>
                    <input 
                      type="number" 
                      value={inp.val} 
                      onChange={e => updateSelection(inp.field, e.target.value)}
                      className="w-full py-3 bg-white border-none rounded-xl lg:rounded-2xl font-black text-center text-xs outline-none shadow-inner" 
                    />
                 </div>
               ))}
            </div>

            <button onClick={addItem} disabled={!selection.id} className="w-full py-4 lg:py-5 bg-[#2D3132]/40 hover:bg-[#2D3132]/60 text-white rounded-2xl font-black text-[10px] lg:text-xs uppercase tracking-[0.2em] transition-all border border-white/5 shadow-lg">
               INSERTAR EN LISTADO
            </button>
          </div>

          {/* LISTADO DE ITEMS */}
          <div className="space-y-2 pb-20">
             {items.map((it, idx) => (
               <div key={idx} className="bg-white p-3 rounded-2xl border border-black/5 flex items-center justify-between shadow-sm">
                 <div className="flex-1 min-w-0">
                    <h4 className="text-[10px] font-black text-slate-800 uppercase truncate">{it.descripcion}</h4>
                    <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">{it.cantidad} UNID. x ${formatCurrency(it.precioUnitario)}</p>
                 </div>
                 <div className="flex items-center gap-4">
                    <span className="text-[11px] font-black text-emerald-700">$ {formatCurrency(it.totalLinea)}</span>
                    <button onClick={() => setItems(items.filter((_, i) => i !== idx))} className="text-rose-400 p-1.5 hover:bg-rose-50 rounded-lg"><Trash2 size={14} /></button>
                 </div>
               </div>
             ))}
          </div>
        </div>

        {/* FOOTER */}
        <footer className="shrink-0 bg-white border-t p-4 lg:px-10 lg:py-8 shadow-2xl flex items-center justify-between">
            <div className="flex items-center gap-10">
              <div className="flex flex-col">
                  <span className="text-[11px] lg:text-sm font-black text-slate-700">$ {formatCurrency(totalFinal)}</span>
                  <span className="text-[9px] font-black text-slate-300">{totalBultos}</span>
              </div>
            </div>

            <div className="flex-1 flex justify-center">
               <div className="bg-[#41DBB7]/20 border border-[#41DBB7]/30 px-8 py-3 rounded-2xl flex flex-col items-center">
                  <span className="text-[8px] font-black text-[#417646] uppercase tracking-widest mb-0.5">Total Final Operación</span>
                  <span className="text-xl lg:text-2xl font-black text-[#417646] tracking-tighter">$ {formatCurrency(totalFinal)}</span>
               </div>
            </div>

            <button 
              onClick={async () => { 
                setIsSaving(true); 
                try {
                  await onSave({ ...formData, items, total: totalFinal });
                } finally {
                  setIsSaving(false);
                }
              }} 
              disabled={isSaving || items.length === 0}
              className="bg-[#417646] text-white px-8 py-4 lg:px-12 lg:py-5 rounded-2xl font-black text-[10px] lg:text-xs uppercase tracking-widest shadow-xl active:scale-95 transition-all flex items-center gap-2"
            >
              {isSaving ? <Loader2 className="animate-spin" size={16}/> : 'Confirmar Venta'}
            </button>
        </footer>
      </div>
    </div>
  );
};

export default InvoiceForm;