import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { 
  X, Trash2, Package, Camera, Search, MapPin, 
  Loader2, DollarSign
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

  useEffect(() => {
    const centerX = (window.innerWidth - 1200) / 2;
    const centerY = (window.innerHeight - 700) / 2;
    setPosition({ x: Math.max(0, centerX), y: Math.max(0, centerY) });
  }, []);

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

  const subtotal = useMemo(() => items.reduce((sum, it) => sum + (it.totalLinea || 0), 0), [items]);
  const discountAmount = useMemo(() => subtotal * (formData.descuento_global / 100), [subtotal, formData.descuento_global]);
  const totalFinal = useMemo(() => subtotal - discountAmount, [subtotal, discountAmount]);
  const totalBultos = useMemo(() => items.reduce((sum, it) => sum + (it.bultos || 0), 0), [items]);

  // Búsqueda de clientes: Si está vacío, muestra los primeros 20
  const filteredClients = useMemo(() => {
    if (!clientSearch) return clients.slice(0, 20);
    const term = clientSearch.toLowerCase();
    return clients
      .filter((c: any) => 
        (c.direccion && c.direccion.toLowerCase().includes(term)) ||
        (c.razon_social && c.razon_social.toLowerCase().includes(term)) ||
        (c.nombre_comercial && c.nombre_comercial.toLowerCase().includes(term))
      )
      .sort((a: any, b: any) => (a.direccion || '').localeCompare(b.direccion || ''))
      .slice(0, 30);
  }, [clients, clientSearch]);

  // Búsqueda de productos: Si está vacío, muestra los primeros 20
  const filteredArticles = useMemo(() => {
    if (!productSearch) return articles.slice(0, 20);
    const term = productSearch.toLowerCase();
    return articles
      .filter((a: any) => 
        a.descripcion && a.descripcion.toLowerCase().includes(term)
      )
      .sort((a: any, b: any) => (a.descripcion || '').localeCompare(b.descripcion || ''))
      .slice(0, 30);
  }, [articles, productSearch]);

  const formatCurrency = (val: any) => {
    return (Number(val) || 0).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/40 backdrop-blur-sm flex items-center justify-center">
      <div 
        className="w-full max-w-6xl max-h-[95vh] bg-[#FAF3E1] rounded-[1.5rem] shadow-2xl border border-white/20 flex flex-col overflow-hidden"
      >
        <header className="px-6 py-6 flex justify-between items-center bg-[#2D3132] text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-[#417646] rounded-md shadow-sm">
                <Package size={16} />
            </div>
            <h2 className="text-[10px] font-black uppercase tracking-[0.2em] leading-none">Ventas y Presupuestos</h2>
          </div>
          <button onClick={onCancel} className="p-1 hover:bg-white/10 rounded-full transition-colors"><X size={20}/></button>
        </header>

        <div className="p-6 space-y-6 overflow-y-auto scrollbar-hide">
          
          {/* METADATOS */}
          <div className="bg-white p-4 rounded-xl shadow-sm grid grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="space-y-1">
                <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Tipo Doc.</label>
                <select value={formData.tipo} onChange={e => setFormData({...formData, tipo: e.target.value})} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-black text-[10px] outline-none">
                  <option value="Presupuesto">Presupuesto</option>
                  <option value="Venta">Venta</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">N° Comprobante</label>
                <div className="w-full px-3 py-2 bg-blue-50 text-blue-600 rounded-lg font-black text-[10px]">{formData.numero || 'AUTO'}</div>
              </div>
              <div className="space-y-1">
                <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Fecha</label>
                <input type="date" value={formData.fecha} onChange={e => setFormData({...formData, fecha: e.target.value})} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-black text-[10px] outline-none" />
              </div>
              <div className="space-y-1">
                <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Condición</label>
                <select value={formData.condicion} onChange={e => setFormData({...formData, condicion: e.target.value})} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-black text-[10px] outline-none">
                  <option value="Contado">Contado</option>
                  <option value="Cta. Cte.">Cta. Cte.</option>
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

          {/* BUSCADOR DE CLIENTE */}
          <div className="bg-white p-4 rounded-xl shadow-sm">
            <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Dirección de Entrega / Cliente</label>
            <div className="relative" ref={clientSearchRef}>
              <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-[#417646]" size={16} />
              <input 
                type="text" 
                value={clientSearch}
                onChange={(e) => { setClientSearch(e.target.value); setShowClientResults(true); }}
                onFocus={() => setShowClientResults(true)}
                placeholder="Buscar por dirección o nombre..."
                className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-xl font-black text-[10px] outline-none"
              />
              {showClientResults && (
                <div className="absolute left-0 right-0 top-full mt-1 z-[150] bg-white rounded-xl shadow-2xl border border-black/5 max-h-[200px] overflow-y-auto">
                  {filteredClients.map((c: any) => (
                    <button 
                      key={c.id} 
                      onClick={() => { 
                        setClientSearch(c.direccion || c.razon_social); 
                        setFormData({...formData, cliente: c.razon_social || '', direccion: c.direccion || '', cliente_id: c.id, nombre_comercial: c.nombre_comercial || ''});
                        setShowClientResults(false); 
                      }} 
                      className="w-full text-left p-3 hover:bg-emerald-50 border-b border-slate-50 text-[10px] font-black uppercase"
                    >
                      <div className="flex justify-between">
                        <span>{c.direccion || 'S/D'}</span>
                        <span className="text-slate-400">{c.razon_social}</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
            {formData.direccion && (
              <div className="mt-2 px-4 py-2 bg-emerald-50 rounded-lg border border-emerald-100">
                <p className="text-[9px] font-black text-emerald-700 uppercase">Dirección Seleccionada: {formData.direccion}</p>
              </div>
            )}
          </div>

          {/* PANEL DE PRODUCTOS */}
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
                     {filteredArticles.map((a: any) => (
                       <button 
                         key={a.id} 
                         onClick={() => { 
                           setProductSearch(a.descripcion); 
                           setSelection({
                             id: String(a.id), 
                             price: Number(a.precio_venta) || 0,
                             qty: Number(a.unidad_bulto) || 1,
                             bultos: 1,
                             disc: 0
                           });
                           setShowProductResults(false); 
                         }} 
                         className="w-full text-left p-4 hover:bg-emerald-50 border-b border-slate-50 flex justify-between items-center group"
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
                          if (inp.field === 'bultos' && selection.id) {
                            const art = articles.find((a:any) => String(a.id) === selection.id);
                            const ub = art ? Number(art.unidad_bulto) : 1;
                            setSelection({...selection, bultos: val, qty: val * ub});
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
                onClick={() => {
                  if (!selection.id) return;
                  const art = articles.find((a: any) => String(a.id) === selection.id);
                  if (art) {
                    const newItem = {
                      articleId: art.id,
                      descripcion: art.descripcion,
                      cantidad: selection.qty,
                      bultos: selection.bultos,
                      precioUnitario: selection.price,
                      descuento: selection.disc,
                      totalLinea: selection.qty * selection.price * (1 - selection.disc / 100)
                    };
                    setItems([...items, newItem]);
                    setSelection({ id: '', bultos: 1, qty: 1, price: 0, disc: 0 });
                    setProductSearch('');
                  }
                }}
                disabled={!selection.id}
                className="w-full py-4 bg-[#2D3132]/60 text-white rounded-xl font-black text-[10px] uppercase tracking-[0.2em] transition-all"
              >
                 INSERTAR EN LISTADO
              </button>
          </div>

          {/* LISTADO DE ITEMS */}
          <div className="bg-white p-4 rounded-xl shadow-sm">
            <h3 className="text-xs font-black text-slate-700 mb-4">PRODUCTOS AGREGADOS</h3>
            <div className="space-y-2">
               {items.length === 0 ? (
                 <p className="text-center text-slate-400 text-sm py-8">No hay productos agregados</p>
               ) : (
                 <div className="overflow-x-auto">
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
                           <td className="p-2 font-black uppercase">{it.descripcion}</td>
                           <td className="p-2 text-center">{it.bultos}</td>
                           <td className="p-2 text-center">{it.cantidad}</td>
                           <td className="p-2 text-center">$ {formatCurrency(it.precioUnitario)}</td>
                           <td className="p-2 text-center font-black text-emerald-700">$ {formatCurrency(it.totalLinea)}</td>
                           <td className="p-2 text-center">
                             <button onClick={() => setItems(items.filter((_, i) => i !== idx))} className="text-rose-400 p-1 hover:bg-rose-50 rounded">
                               <Trash2 size={12} />
                             </button>
                           </td>
                         </tr>
                       ))}
                     </tbody>
                   </table>
                 </div>
               )}
            </div>
          </div>

          {/* TOTALES */}
          <div className="bg-white p-6 rounded-xl shadow-sm flex justify-between items-center">
            <div className="flex gap-8">
              <div>
                <p className="text-[8px] font-black text-slate-400 uppercase">Subtotal</p>
                <p className="text-sm font-black text-slate-700">$ {formatCurrency(subtotal)}</p>
              </div>
              <div>
                <p className="text-[8px] font-black text-slate-400 uppercase">Descuento %</p>
                <input type="number" value={formData.descuento_global} onChange={e => setFormData({...formData, descuento_global: Number(e.target.value)})} className="w-16 px-2 py-1 border rounded font-black text-xs" />
              </div>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-black text-emerald-600 uppercase">Total Final</p>
              <p className="text-2xl font-black text-emerald-700 tracking-tighter">$ {formatCurrency(totalFinal)}</p>
            </div>
          </div>

          <div className="flex justify-center pb-8">
            <button 
              onClick={() => onSave({ ...formData, items, total: totalFinal })}
              disabled={items.length === 0 || !formData.cliente}
              className="px-12 py-4 bg-[#417646] text-white rounded-xl font-black text-[12px] uppercase tracking-[0.2em] shadow-xl active:scale-95 disabled:opacity-50"
            >
              {isSaving ? <Loader2 className="animate-spin" size={18}/> : 'CARGAR VENTA'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InvoiceFormSimple;