import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { 
  X, Trash2, Package, Camera, Search, MapPin, 
  Loader2, DollarSign
} from 'lucide-react';

const getLocalDateISO = () => {
  return new Date().toLocaleDateString('sv-SE');
};

const InvoiceFormSimple = ({ onCancel, onSave, initialData, nextId, clients = [], articles = [], agents = [] }: any) => {
  console.log("InvoiceFormSimple - Props recibidas:", { initialData, nextId, clientsCount: clients.length, articlesCount: articles.length, agentsCount: agents.length });
  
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
  const [isDragging, setIsDragging] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  // Centrar la ventana al montar
  useEffect(() => {
    const centerX = (window.innerWidth - 1200) / 2; // max-w-6xl = 1200px
    const centerY = (window.innerHeight - 700) / 2; // altura estimada
    setPosition({ x: Math.max(0, centerX), y: Math.max(0, centerY) });
  }, []);

  useEffect(() => {
    console.log("InvoiceFormSimple - useEffect initialData:", initialData);
    if (initialData) {
      console.log("Cargando datos iniciales del presupuesto...");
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
      
      // Cargar items con unidad_bulto
      const itemsConUnidadBulto = (Array.isArray(initialData.items) ? initialData.items : []).map((item: any) => {
        // Buscar el artículo original para obtener unidad_bulto
        const article = articles.find((a: any) => a.descripcion === item.descripcion);
        return {
          ...item,
          unidad_bulto: article ? (article.unidad_bulto || 1) : 1
        };
      });
      
      console.log("Items cargados con unidad_bulto:", itemsConUnidadBulto);
      setItems(itemsConUnidadBulto);
    } else if (nextId) {
      console.log("Nuevo presupuesto, nextId:", nextId);
      setFormData(f => ({ ...f, numero: nextId.toString().padStart(6, '0') }));
    }
  }, [initialData, nextId, today, articles]);

  const subtotalSum = useMemo(() => items.reduce((a, b) => a + (Number(b.totalLinea) || 0), 0), [items]);
  const subtotal = useMemo(() => items.reduce((sum, it) => sum + (it.totalLinea || 0), 0), [items]);
  const discountAmount = useMemo(() => subtotal * (formData.descuento_global / 100), [subtotal, formData.descuento_global]);
  const totalFinal = useMemo(() => subtotal - discountAmount, [subtotal, discountAmount]);
  const totalBultos = useMemo(() => items.reduce((sum, it) => sum + (it.bultos || 0), 0), [items]);

  // Búsqueda de clientes ordenada alfabéticamente por dirección
  const filteredClients = useMemo(() => {
    console.log("Filtrando clientes - clientSearch:", clientSearch, "clients:", clients);
    if (!clientSearch) return [];
    const filtered = clients
      .filter((c: any) => 
        (c.direccion && c.direccion.toLowerCase().includes(clientSearch.toLowerCase())) ||
        (c.razon_social && c.razon_social.toLowerCase().includes(clientSearch.toLowerCase()))
      )
      .sort((a: any, b: any) => {
        const aAddr = (a.direccion || '').toLowerCase();
        const bAddr = (b.direccion || '').toLowerCase();
        return aAddr.localeCompare(bAddr);
      });
    console.log("Clientes filtrados:", filtered);
    return filtered;
  }, [clients, clientSearch]);

  // Búsqueda de productos ordenada alfabéticamente
  const filteredArticles = useMemo(() => {
    console.log("Filtrando artículos - productSearch:", productSearch, "articles:", articles);
    if (!productSearch) return [];
    const filtered = articles
      .filter((a: any) => 
        a.descripcion && a.descripcion.toLowerCase().includes(productSearch.toLowerCase())
      )
      .sort((a: any, b: any) => {
        const aDesc = (a.descripcion || '').toLowerCase();
        const bDesc = (b.descripcion || '').toLowerCase();
        return aDesc.localeCompare(bDesc);
      });
    console.log("Artículos filtrados:", filtered);
    return filtered;
  }, [articles, productSearch]);

  const formatCurrency = (val: any) => {
    return (Number(val) || 0).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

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
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  return (
    <div className="fixed inset-0 z-[9999] bg-black/40 backdrop-blur-sm">
      <div 
        className="w-full max-w-6xl max-h-[95vh] bg-[#FAF3E1] rounded-[1.5rem] shadow-2xl border border-white/20"
        style={{
          position: 'absolute',
          left: position.x,
          top: position.y,
          cursor: isDragging ? 'grabbing' : 'default'
        }}
      >
        
        {/* HEADER ARRASTABLE */}
        <header 
          className="px-6 py-8 flex justify-between items-center bg-[#2D3132] text-white rounded-t-[1.5rem] cursor-move"
          onMouseDown={handleMouseDown}
        >
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-[#417646] rounded-md shadow-sm">
                <Package size={16} />
            </div>
            <h2 className="text-[10px] font-black uppercase tracking-[0.2em] leading-none">Ventas y Presupuestos</h2>
          </div>
          <button onClick={onCancel} className="p-1 hover:bg-white/10 rounded-full transition-colors"><X size={20}/></button>
        </header>

        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          
          {/* METADATOS */}
          <div className="bg-white p-4 rounded-xl shadow-sm">
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="space-y-1">
                <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Tipo de Comprobante</label>
                <select value={formData.tipo} onChange={e => setFormData({...formData, tipo: e.target.value})} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-black text-[10px] outline-none">
                  <option value="Presupuesto">Presupuesto</option>
                  <option value="Factura">Factura</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Número de Comprobante</label>
                <div className="w-full px-3 py-2 bg-blue-50 text-blue-600 rounded-lg font-black text-[10px]">{formData.numero || 'AUTO'}</div>
              </div>
              <div className="space-y-1">
                <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Fecha</label>
                <input type="date" value={formData.fecha} onChange={e => setFormData({...formData, fecha: e.target.value})} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-black text-[10px] outline-none" />
              </div>
              <div className="space-y-1">
                <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Forma de Pago</label>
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
                placeholder="Escriba para buscar por dirección..."
                className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-xl font-black text-[10px] outline-none"
              />
              {showClientResults && filteredClients.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1 z-[150] bg-white rounded-xl shadow-2xl border border-black/5 max-h-[200px] overflow-y-auto">
                  {filteredClients.map((c: any) => (
                    <button 
                      key={c.id} 
                      onClick={() => { 
                        console.log("Cliente seleccionado:", c);
                        setClientSearch(c.direccion || c.razon_social); 
                        setFormData({...formData, cliente: c.razon_social || '', direccion: c.direccion || '', cliente_id: c.id});
                        setShowClientResults(false); 
                      }} 
                      className="w-full text-left p-3 hover:bg-emerald-50 border-b border-slate-50 text-[10px] font-black uppercase"
                    >
                      {c.direccion || c.razon_social}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* PANEL DE PRODUCTOS */}
          <div className="bg-[#417646] p-6 rounded-xl shadow-xl">
            <h3 className="text-white text-xs font-black mb-4">AGREGAR PRODUCTOS</h3>
            <div className="space-y-4">
              <div className="relative" ref={productSearchRef}>
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input 
                  type="text"
                  value={productSearch}
                  onChange={(e) => { setProductSearch(e.target.value); setShowProductResults(true); }}
                  onFocus={() => setShowProductResults(true)}
                  placeholder="ESCRIBA PARA BUSCAR PRODUCTOS..."
                  className="w-full pl-11 pr-4 py-4 bg-white border-none rounded-xl font-black text-[11px] outline-none"
                />
                {showProductResults && filteredArticles.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-2 z-[99999] bg-white rounded-xl shadow-2xl border border-black/5 max-h-[300px] overflow-y-auto">
                     {filteredArticles.map((a: any) => (
                       <button 
                         key={a.id} 
                         onClick={() => { 
                           console.log("Producto seleccionado:", a);
                           setProductSearch(a.descripcion); 
                           
                           // Cargar datos reales del artículo desde articulo_j
                           const stockTotal = a.stock || 0;
                           const bultosDelArticulo = a.bultos || 1;
                           const unidadPorBulto = a.unidad_bulto || 1; // Usar unidad_bulto
                           const precioUnitario = Number(a.precio_venta) || 0;
                           
                           setSelection({
                             id: String(a.id), 
                             price: precioUnitario,
                             qty: unidadPorBulto, // Cargar unidad_bulto como unidades
                             bultos: bultosDelArticulo, // Cargar bultos del artículo
                             disc: 0
                           });
                           setShowProductResults(false); 
                         }} 
                         className="w-full text-left p-4 hover:bg-emerald-50 border-b border-slate-50 flex justify-between items-center group"
                       >
                          <div className="flex-1">
                            <span className="text-[11px] font-black text-slate-700 uppercase">{a.descripcion}</span>
                            <span className="text-[8px] text-slate-500">
                              Stock: {a.stock} | {Math.floor((a.stock || 0) / (a.unidades_por_bulto || 1))} bultos
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-[9px] font-black text-emerald-600">$ {formatCurrency(a.precio_venta)}</span>
                          </div>
                       </button>
                     ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-4 gap-4">
                 <div className="text-center space-y-2">
                    <label className="text-[7px] font-black text-white/70 uppercase tracking-widest block">BULTOS</label>
                    <input 
                      type="number" 
                      value={selection.bultos} 
                      onChange={e => setSelection({...selection, bultos: Number(e.target.value)})}
                      className="w-full py-3 bg-white rounded-xl font-black text-center text-xs outline-none" 
                    />
                 </div>
                 <div className="text-center space-y-2">
                    <label className="text-[7px] font-black text-white/70 uppercase tracking-widest block">UNIDADES</label>
                    <input 
                      type="number" 
                      value={selection.qty} 
                      onChange={e => setSelection({...selection, qty: Number(e.target.value)})}
                      className="w-full py-3 bg-white rounded-xl font-black text-center text-xs outline-none" 
                    />
                 </div>
                 <div className="text-center space-y-2">
                    <label className="text-[7px] font-black text-white/70 uppercase tracking-widest block">P. UNIT.</label>
                    <input 
                      type="number" 
                      value={selection.price} 
                      onChange={e => setSelection({...selection, price: Number(e.target.value)})}
                      className="w-full py-3 bg-white rounded-xl font-black text-center text-xs outline-none" 
                    />
                 </div>
                 <div className="text-center space-y-2">
                    <label className="text-[7px] font-black text-white/70 uppercase tracking-widest block">DESC. %</label>
                    <input 
                      type="number" 
                      value={selection.disc} 
                      onChange={e => setSelection({...selection, disc: Number(e.target.value)})}
                      className="w-full py-3 bg-white rounded-xl font-black text-center text-xs outline-none" 
                    />
                 </div>
              </div>

              <button 
                onClick={() => {
                  console.log("Intentando insertar producto - selection:", selection, "articles.length:", articles.length);
                  if (selection.id && articles.length > 0) {
                    const article = articles.find((a: any) => a.id === Number(selection.id));
                    console.log("Artículo encontrado:", article);
                    if (article) {
                      const unidadPorBulto = article.unidad_bulto || 1;
                      const newItem = {
                        id: Date.now(),
                        descripcion: article.descripcion,
                        cantidad: selection.qty,
                        bultos: selection.bultos,
                        unidad_bulto: unidadPorBulto, // Guardar unidad_bulto para cálculos
                        precioUnitario: selection.price,
                        descuento: selection.disc,
                        totalLinea: selection.qty * selection.price * (1 - selection.disc / 100)
                      };
                      console.log("Nuevo item a agregar:", newItem);
                      setItems([...items, newItem]);
                      setSelection({ id: '', bultos: 1, qty: 1, price: 0, disc: 0 });
                      setProductSearch('');
                    }
                  } else {
                    console.log("No se puede insertar - selection.id:", selection.id, "articles.length:", articles.length);
                  }
                }}
                disabled={!selection.id}
                className="w-full py-4 bg-[#2D3132]/60 text-white rounded-xl font-black text-[10px] uppercase tracking-[0.2em] transition-all"
              >
                 INSERTAR EN LISTADO
              </button>
            </div>
          </div>

          {/* LISTADO DE ITEMS EDITABLE */}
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
                         <th className="text-center p-2 font-black text-slate-700">Descuento</th>
                         <th className="text-center p-2 font-black text-slate-700">P. Unitario</th>
                         <th className="text-center p-2 font-black text-slate-700">Total</th>
                         <th className="text-center p-2 font-black text-slate-700">Acciones</th>
                       </tr>
                     </thead>
                     <tbody>
                       {items.map((it, idx) => (
                         <tr key={idx} className="border-b">
                           <td className="p-2">
                             <input 
                               type="text" 
                               value={it.descripcion}
                               onChange={(e) => {
                                 const newItems = [...items];
                                 newItems[idx].descripcion = e.target.value;
                                 setItems(newItems);
                               }}
                               className="w-full px-2 py-1 border rounded text-[10px] font-black"
                             />
                           </td>
                           <td className="p-2">
                             <input 
                               type="number" 
                               value={it.bultos}
                               onChange={(e) => {
                                 const newItems = [...items];
                                 const nuevosBultos = Number(e.target.value);
                                 
                                 // Siempre buscar unidad_bulto del artículo original en la base de datos
                                 const article = articles.find((a: any) => a.descripcion === it.descripcion);
                                 const unidadPorBulto = article ? (article.unidad_bulto || 1) : 1;
                                 
                                 // Calcular unidades automáticamente basado en bultos
                                 const nuevasUnidades = nuevosBultos * unidadPorBulto;
                                 
                                 newItems[idx].bultos = nuevosBultos;
                                 newItems[idx].cantidad = nuevasUnidades;
                                 newItems[idx].totalLinea = nuevasUnidades * newItems[idx].precioUnitario * (1 - newItems[idx].descuento / 100);
                                 setItems(newItems);
                               }}
                               className="w-full px-2 py-1 border rounded text-[10px] text-center"
                             />
                           </td>
                           <td className="p-2">
                             <input 
                               type="number" 
                               value={it.cantidad}
                               onChange={(e) => {
                                 const newItems = [...items];
                                 const nuevasUnidades = Number(e.target.value);
                                 
                                 // Siempre buscar unidad_bulto del artículo original en la base de datos
                                 const article = articles.find((a: any) => a.descripcion === it.descripcion);
                                 const unidadPorBulto = article ? (article.unidad_bulto || 1) : 1;
                                 
                                 console.log("🔍 Cálculo de bultos:", {
                                   descripcion: it.descripcion,
                                   nuevasUnidades,
                                   unidadPorBulto,
                                   esMultiplo: nuevasUnidades % unidadPorBulto === 0,
                                   resultado: nuevasUnidades % unidadPorBulto
                                 });
                                 
                                 // Control automático de bultos
                                 if (nuevasUnidades % unidadPorBulto === 0) {
                                   // Es múltiplo exacto → calcular bultos
                                   newItems[idx].bultos = nuevasUnidades / unidadPorBulto;
                                   console.log("✅ Es múltiplo exacto, bultos:", nuevasUnidades / unidadPorBulto);
                                 } else {
                                   // No es múltiplo exacto → poner 0
                                   newItems[idx].bultos = 0;
                                   console.log("❌ No es múltiplo exacto, bultos: 0");
                                 }
                                 
                                 newItems[idx].cantidad = nuevasUnidades;
                                 newItems[idx].totalLinea = nuevasUnidades * newItems[idx].precioUnitario * (1 - newItems[idx].descuento / 100);
                                 setItems(newItems);
                               }}
                               className="w-full px-2 py-1 border rounded text-[10px] text-center"
                             />
                           </td>
                           <td className="p-2">
                             <input 
                               type="number" 
                               value={it.descuento}
                               onChange={(e) => {
                                 const newItems = [...items];
                                 newItems[idx].descuento = Number(e.target.value);
                                 newItems[idx].totalLinea = newItems[idx].cantidad * newItems[idx].precioUnitario * (1 - newItems[idx].descuento / 100);
                                 setItems(newItems);
                               }}
                               className="w-full px-2 py-1 border rounded text-[10px] text-center"
                             />
                           </td>
                           <td className="p-2">
                             <input 
                               type="number" 
                               value={it.precioUnitario}
                               onChange={(e) => {
                                 const newItems = [...items];
                                 newItems[idx].precioUnitario = Number(e.target.value);
                                 newItems[idx].totalLinea = newItems[idx].cantidad * newItems[idx].precioUnitario * (1 - newItems[idx].descuento / 100);
                                 setItems(newItems);
                               }}
                               className="w-full px-2 py-1 border rounded text-[10px] text-center"
                             />
                           </td>
                           <td className="p-2 text-center font-black text-emerald-700">
                             $ {formatCurrency(it.totalLinea)}
                           </td>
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

          {/* TOTALES Y ACCIONES */}
          <div className="bg-white p-4 rounded-xl shadow-sm">
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Sub Total</label>
                <div className="w-full px-3 py-2 bg-gray-50 text-gray-700 rounded-lg font-black text-[10px]">
                  $ {formatCurrency(subtotal)}
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Descuento Global</label>
                <input 
                  type="number" 
                  value={formData.descuento_global}
                  onChange={e => setFormData({...formData, descuento_global: Number(e.target.value)})}
                  placeholder="0"
                  min="0"
                  max="100"
                  step="0.1"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-black text-[10px] outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Total Final</label>
                <div className="w-full px-3 py-2 bg-green-50 text-green-700 rounded-lg font-black text-[10px]">
                  $ {formatCurrency(totalFinal)}
                </div>
              </div>
            </div>
            
            <div className="flex justify-center pt-4">
              <button 
                onClick={() => {
                  console.log("🔍 Botón CARGAR VENTAS presionado");
                  console.log("📊 Datos a guardar:", {
                    items: items,
                    itemsLength: items.length,
                    formData,
                    subtotal,
                    totalFinal,
                    totalBultos
                  });
                  
                  const orderData = {
                    ...formData,
                    items: items,
                    subtotal: subtotal,
                    descuento_global: formData.descuento_global,
                    total: totalFinal,
                    totalBultos: totalBultos
                  };
                  console.log("📦 orderData final:", orderData);
                  onSave(orderData);
                }}
                disabled={items.length === 0}
                className="px-8 py-3 bg-[#417646] text-white rounded-xl font-black text-[12px] uppercase tracking-[0.2em] hover:bg-[#417646]/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                CARGAR VENTA
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default InvoiceFormSimple;
