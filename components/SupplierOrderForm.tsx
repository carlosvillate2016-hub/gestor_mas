import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { 
  X, Trash2, CheckCircle2, ShoppingCart, 
  Plus, ChevronDown, Save, Box, Loader2, AlertCircle,
  Search, RefreshCw, MapPin, Calendar, ChevronRight, Package, DollarSign, GripVertical, ListFilter, Wallet
} from 'lucide-react';

const getLocalDate = () => {
  return new Intl.DateTimeFormat('sv-SE', { 
    timeZone: 'America/Argentina/Buenos_Aires' 
  }).format(new Date());
};

// Formato: Separador de miles '.' y decimales ','
const formatCurrency = (val: number) => {
  return val.toLocaleString('es-AR', { 
    minimumFractionDigits: 2, 
    maximumFractionDigits: 2 
  });
};

const SupplierOrderForm = ({ onCancel, onSave, initialData, articles = [], providers = [], budgets = [], orders = [] }: any) => {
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
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showSaldoModal, setShowSaldoModal] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  
  // Estados para el buscador de proveedores
  const [providerSearch, setProviderSearch] = useState('');
  const [showProviderResults, setShowProviderResults] = useState(false);
  const providerSearchRef = useRef<HTMLDivElement>(null);

  // Estados para el buscador de productos letra a letra
  const [productSearch, setProductSearch] = useState('');
  const [showProductResults, setShowProductResults] = useState(false);
  const productSearchRef = useRef<HTMLDivElement>(null);

  const isEdit = !!initialData;
  const isLocked = useMemo(() => formData.estado === 'Pagado' || formData.estado === 'Saldo Pasado', [formData.estado]);
  
  const artMap = useMemo(() => new Map<string, any>((articles || []).map((a: any) => [String(a.id), a])), [articles]);

  const filteredArticles = useMemo(() => {
    const term = productSearch.toLowerCase().trim();
    if (!term) return articles.slice(0, 10);
    return articles.filter((a: any) => 
      (a.descripcion || "").toLowerCase().includes(term) ||
      (a.categoria || "").toLowerCase().includes(term)
    ).slice(0, 30);
  }, [articles, productSearch]);

  useEffect(() => {
    if (initialData) {
      setFormData({ 
        id: initialData.id, 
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

      setItems(loadedItems.map((it: any) => ({
        ...it,
        articleId: it.articleId || it.id || null,
        costo_unitario: Number(it.costo_unitario || it.precioUnitario || 0),
        total_costo: Number(it.total_costo || it.totalLinea || 0),
        cantidad: Number(it.cantidad || 0),
        bultos: Number(it.bultos || 0),
        categoria: it.categoria || 'S/C'
      })));
    }
  }, [initialData]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (providerSearchRef.current && !providerSearchRef.current.contains(event.target as Node)) setShowProviderResults(false);
      if (productSearchRef.current && !productSearchRef.current.contains(event.target as Node)) setShowProductResults(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const newTotal = Math.round(items.reduce((acc, it) => acc + (Number(it.total_costo) || 0), 0) * 100) / 100;
    setFormData(prev => ({ ...prev, total: newTotal }));
  }, [items]);

  const handleSelectItem = (art: any) => {
    if (isLocked) return;
    const ub = Number(art.unidad_bulto || 1);
    const newItem = { 
      articleId: art.id, 
      descripcion: art.descripcion, 
      cantidad: ub, 
      bultos: 1, 
      costo_unitario: Number(art.costo || 0), 
      total_costo: Math.round(ub * Number(art.costo || 0) * 100) / 100, 
      categoria: art.categoria || 'S/C' 
    };
    setItems(prev => [...prev, newItem]);
    setProductSearch('');
    setShowProductResults(false);
  };

  const handleAddManualItem = () => {
    if (isLocked) return;
    const newItem = { articleId: null, descripcion: 'NUEVO ÍTEM MANUAL...', cantidad: 1, bultos: 0, costo_unitario: 0, total_costo: 0, categoria: 'MANUAL' };
    setItems(prev => [...prev, newItem]);
    setProductSearch('');
    setShowProductResults(false);
  };

  const sortItemsByCategory = () => {
    const PRIORITY = [
      'CAMISETAS',
      'CAMISETAS CIUDAD',
      'BOLSAS DE TELA',
      'BANDAS ELASTICAS',
      'ARRANQUES CHICOS',
      'ARRANQUES GRUESOS',
      'ARRANQUES FINOS',
      'PAPELES',
      'LAMINAS',
      'FILM',
      'ETIQUETA BALANZA',
      'TICKET',
      'RESIDUOS',
      'CONSORCIO',
      'FREEZER Y HORNO',
      'ROLLOS HOGAREÑOS',
      'EXPANDIDO',
      'ETIQUETA DE MOTEX',
      'CINTAS',
      'DESCARTABLE',
      'GUANTES',
      'POLIPROPILENO',
      'RESMAS'
    ];

    const normalize = (s: string) => String(s || '').toUpperCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

    const sorted = [...items].sort((a, b) => {
      const nameA = normalize(a.descripcion);
      const nameB = normalize(b.descripcion);
      const catA = normalize(a.categoria);
      const catB = normalize(b.categoria);

      // 1. SALDO ANTERIOR AL PRINCIPIO
      if (nameA.includes("SALDO ANTERIOR")) return -1;
      if (nameB.includes("SALDO ANTERIOR")) return 1;

      // 2. DEVOLUCION / ENTREGA AL FINAL
      const isEndA = nameA.includes("DEVOLUCION") || nameA.includes("ENTREGA");
      const isEndB = nameB.includes("DEVOLUCION") || nameB.includes("ENTREGA");
      if (isEndA && !isEndB) return 1;
      if (!isEndA && isEndB) return -1;

      // 3. POR CATEGORÍA SEGÚN PRIORIDAD
      const idxA = PRIORITY.findIndex(p => normalize(p) === catA);
      const idxB = PRIORITY.findIndex(p => normalize(p) === catB);

      if (idxA !== -1 && idxB !== -1) {
        if (idxA !== idxB) return idxA - idxB;
        return nameA.localeCompare(nameB, 'es', { numeric: true });
      }

      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;

      // 4. ORDEN ALFABÉTICO POR DEFECTO
      return catA.localeCompare(catB) || nameA.localeCompare(nameB);
    });

    setItems(sorted);
  };

  const updateItem = (index: number, field: string, value: any) => {
    if (isLocked) return;
    const newItems = [...items];
    const it = { ...newItems[index] };
    if (field === 'descripcion') { it.descripcion = value; } 
    else {
      const numVal = value === '' ? 0 : Number(value);
      it[field] = numVal;
      const art = it.articleId ? artMap.get(String(it.articleId)) : null;
      const ub = Number(art?.unidad_bulto || 1);
      if (field === 'bultos') it.cantidad = numVal * ub;
      else if (field === 'cantidad') it.bultos = (ub > 0 && numVal % ub === 0) ? numVal / ub : '';
      it.total_costo = Math.round(it.cantidad * it.costo_unitario * 100) / 100;
    }
    newItems[index] = it;
    setItems(newItems);
  };

  const handleDragStart = (idx: number) => { if (!isLocked) setDraggedIndex(idx); };
  const handleDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === idx || isLocked) return;
    const newItems = [...items];
    const item = newItems.splice(draggedIndex, 1)[0];
    newItems.splice(idx, 0, item);
    setDraggedIndex(idx);
    setItems(newItems);
  };

  const handleStatusChange = (e: any) => {
    const val = e.target.value;
    if (val === 'Pagado') setShowPaymentModal(true);
    else if (val === 'Saldo Pasado') setShowSaldoModal(true);
    else setFormData({...formData, estado: val});
  };

  const confirmPayment = async () => {
    setIsSaving(true);
    try { await onSave({ ...formData, items, total: formData.total, estado: 'Pagado' }); onCancel(); }
    catch (e) { console.error(e); } finally { setIsSaving(false); }
  };

  const confirmSaldoPasado = async () => {
    setIsSaving(true);
    try { await onSave({ ...formData, items, total: formData.total, estado: 'Saldo Pasado' }); onCancel(); }
    catch (e) { console.error(e); } finally { setIsSaving(false); }
  };

  const handleLocalSave = async () => {
    if (!formData.provider || isSaving || isLocked) return;
    if (items.length === 0) { alert("Añada productos."); return; }
    setIsSaving(true);
    try { await onSave({ ...formData, items, total: formData.total }); onCancel(); }
    catch (e) { console.error(e); } finally { setIsSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-md flex items-center justify-center p-0 lg:p-4 animate-m3-sheet">
      <div className="w-full h-full lg:max-w-7xl lg:max-h-[92vh] bg-[#FAF3E1] lg:rounded-[3rem] shadow-2xl overflow-hidden flex flex-col relative border border-white/20">
        
        <header className="px-6 py-4 flex justify-between items-center bg-slate-900 text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-600 rounded-xl"><ShoppingCart size={18} /></div>
            <h2 className="text-[10px] font-black uppercase tracking-widest leading-none">Abastecimiento</h2>
          </div>
          <button onClick={onCancel} className="p-2 hover:bg-white/10 rounded-full transition-colors"><X size={24}/></button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 lg:p-10 space-y-6 scrollbar-hide bg-[#FAF3E1]/30">
          
          {/* SECCIÓN DATOS CABECERA */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 bg-white/60 p-6 rounded-[2.5rem] border border-black/5">
            <div className="relative" ref={providerSearchRef}>
              <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Proveedor {isEdit && '(Bloqueado)'}</label>
              <input 
                type="text" 
                value={providerSearch} 
                disabled={isEdit || isLocked} 
                onChange={(e) => { setProviderSearch(e.target.value); setShowProviderResults(true); }} 
                onFocus={() => !isEdit && setShowProviderResults(true)} 
                placeholder="BUSCAR PROVEEDOR..."
                className={`w-full px-4 py-3 bg-white border-2 border-transparent focus:border-emerald-500 rounded-xl font-black text-xs outline-none shadow-sm ${isEdit ? 'opacity-50 cursor-not-allowed' : ''}`} 
              />
              {showProviderResults && !isEdit && (
                <div className="absolute left-0 right-0 top-full mt-1 z-[150] bg-white rounded-xl shadow-2xl border border-black/5 max-h-[200px] overflow-y-auto scrollbar-hide">
                  {providers.filter(p => p.razon_social.toLowerCase().includes(providerSearch.toLowerCase())).map((p: any) => (
                    <button key={p.id} onClick={() => { setFormData({...formData, proveedor: p.razon_social, proveedor_id: p.id}); setProviderSearch(p.razon_social); setShowProviderResults(false); }} className="w-full text-left p-3 hover:bg-emerald-50 border-b border-slate-50 text-[10px] font-black uppercase">{p.razon_social}</button>
                  ))}
                </div>
              )}
            </div>
            <div>
              <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Fecha</label>
              <input type="date" value={formData.fecha} disabled className="w-full px-4 py-3 bg-slate-100 rounded-xl font-black text-xs text-slate-500" />
            </div>
            <div>
              <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Estado</label>
              <select value={formData.estado} onChange={handleStatusChange} disabled={isLocked} className="w-full px-4 py-3 bg-white border-2 border-emerald-100 rounded-xl font-black text-xs outline-none">
                <option value="A Pagar">A Pagar</option>
                <option value="Parcial">Parcial</option>
                <option value="Pagado">Pagado</option>
                <option value="Saldo Pasado">Saldo Acumulado</option>
              </select>
            </div>
          </div>

          {/* BUSCADOR DE PRODUCTOS LETRA A LETRA */}
          <div className="bg-[#417646] p-6 rounded-[2.5rem] shadow-xl space-y-4">
            <div className="relative" ref={productSearchRef}>
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input 
                  type="text"
                  value={productSearch}
                  onChange={(e) => { setProductSearch(e.target.value); setShowProductResults(true); }}
                  onFocus={() => setShowProductResults(true)}
                  placeholder="BUSCAR PRODUCTO POR NOMBRE O CATEGORÍA..."
                  className="w-full pl-12 pr-4 py-4 bg-white rounded-xl font-black text-xs outline-none shadow-inner"
                />
              </div>
              
              {showProductResults && (
                <div className="absolute left-0 right-0 top-full mt-2 z-[9999] bg-white rounded-2xl shadow-2xl border border-black/5 max-h-[300px] overflow-y-auto scrollbar-hide">
                  <button 
                    onClick={handleAddManualItem}
                    className="w-full text-left p-4 bg-blue-50 text-blue-600 font-black text-[11px] uppercase border-b border-blue-100 flex items-center gap-2"
                  >
                    <Plus size={14} /> + Agregar Ítem Manual
                  </button>
                  {filteredArticles.length > 0 ? (
                    filteredArticles.map((a: any) => (
                      <button 
                        key={a.id} 
                        onClick={() => handleSelectItem(a)}
                        className="w-full text-left p-4 hover:bg-emerald-50 border-b border-slate-50 flex justify-between items-center group"
                      >
                        <div className="flex flex-col">
                          <span className="text-[11px] font-black text-slate-800 uppercase">{a.descripcion}</span>
                          <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">{a.categoria || 'S/C'}</span>
                        </div>
                        <span className="text-[10px] font-black text-emerald-600 group-hover:scale-110 transition-transform">$ {formatCurrency(Number(a.costo))}</span>
                      </button>
                    ))
                  ) : (
                    <div className="p-10 text-center text-slate-400 text-[10px] font-black uppercase">No se encontraron productos</div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* BOTÓN DE ORDENAR */}
          <div className="flex justify-end px-2">
             <button 
               onClick={sortItemsByCategory}
               className="flex items-center gap-2 px-6 py-3 bg-white border border-black/5 rounded-2xl font-black text-[9px] uppercase tracking-widest text-slate-600 hover:bg-emerald-50 hover:text-emerald-700 transition-all shadow-sm active:scale-95"
             >
               <ListFilter size={14} />
               Ordenar Carrito por Categorías
             </button>
          </div>

          {/* LISTADO DE ITEMS */}
          <div className="space-y-3 pb-32">
            {items.map((it, idx) => (
              <div 
                key={idx} 
                draggable={!isLocked}
                onDragStart={() => handleDragStart(idx)}
                onDragOver={(e) => handleDragOver(e, idx)}
                onDragEnd={() => setDraggedIndex(null)}
                className={`bg-white p-5 rounded-[2rem] shadow-sm border border-black/5 group hover:border-emerald-200 transition-all flex items-center gap-4 ${draggedIndex === idx ? 'opacity-30' : ''}`}
              >
                <div className="cursor-grab active:cursor-grabbing text-slate-300 group-hover:text-emerald-500 transition-colors">
                  <GripVertical size={20} />
                </div>
                <div className="flex-1 flex flex-col lg:flex-row justify-between items-center gap-6">
                  <div className="flex-1 w-full lg:w-auto">
                    <span className="text-[7px] font-black uppercase text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded mb-1 inline-block">{it.categoria || 'S/C'}</span>
                    <input value={it.descripcion} onChange={e => updateItem(idx, 'descripcion', e.target.value)} disabled={isLocked} className="w-full font-black text-xs uppercase outline-none bg-transparent text-slate-800" />
                  </div>
                  <div className="grid grid-cols-4 gap-3 w-full lg:w-[500px]">
                    <div className="bg-slate-50 p-2 rounded-xl text-center">
                      <p className="text-[6px] font-black uppercase text-slate-400">Bultos</p>
                      <input type="number" value={it.bultos} onChange={e => updateItem(idx, 'bultos', e.target.value)} disabled={isLocked} className="w-full text-center font-black text-xs bg-transparent outline-none" />
                    </div>
                    <div className="bg-slate-50 p-2 rounded-xl text-center">
                      <p className="text-[6px] font-black uppercase text-slate-400">Unidades</p>
                      <input type="number" value={it.cantidad} onChange={e => updateItem(idx, 'cantidad', e.target.value)} disabled={isLocked} className="w-full text-center font-black text-xs bg-transparent outline-none" />
                    </div>
                    <div className="bg-slate-50 p-2 rounded-xl text-center">
                      <p className="text-[6px] font-black uppercase text-slate-400">Costo U.</p>
                      <input type="number" value={it.costo_unitario} onChange={e => updateItem(idx, 'costo_unitario', e.target.value)} disabled={isLocked} className="w-full text-center font-black text-xs bg-transparent outline-none" />
                    </div>
                    <div className="bg-emerald-50 p-2 rounded-xl text-center flex flex-col justify-center border border-emerald-100">
                      <p className="text-[6px] font-black uppercase text-emerald-600">Subtotal</p>
                      <p className="font-black text-[10px] text-emerald-700 tracking-tighter">$ {formatCurrency(Number(it.total_costo))}</p>
                    </div>
                  </div>
                  <button onClick={() => setItems(items.filter((_, i) => i !== idx))} disabled={isLocked} className="p-2 text-rose-300 hover:text-rose-500 transition-all lg:opacity-0 group-hover:opacity-100"><Trash2 size={18} /></button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <footer className="shrink-0 px-4 py-6 bg-white border-t flex flex-col md:flex-row items-center justify-between gap-4 shadow-2xl">
            <div className="bg-emerald-50 px-6 py-3 rounded-2xl border border-emerald-100 w-full md:w-auto text-center">
                <span className="text-[7px] font-black text-emerald-600 uppercase tracking-widest mb-0.5 block">Monto Total Pedido</span>
                <h3 className="text-xl lg:text-2xl font-black text-slate-900 tracking-tighter">$  {formatCurrency(Number(formData.total))}</h3>
            </div>
            {!isLocked && (
              <button 
                onClick={handleLocalSave} 
                disabled={isSaving} 
                className="w-full md:w-auto px-12 py-5 bg-slate-900 text-emerald-400 rounded-[1.5rem] font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 shadow-xl active:scale-95 transition-all"
              >
                  {isSaving ? <Loader2 className="animate-spin" size={16} /> : <Save size={18} />} Guardar Operación
              </button>
            )}
        </footer>
      </div>

      {/* MODAL PAGADO */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/80 backdrop-blur-md px-4">
           <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-sm overflow-hidden animate-m3-sheet border-4 border-rose-600">
              <div className="p-8 flex flex-col items-center text-center">
                 <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-[1.5rem] flex items-center justify-center mb-6">
                    <Trash2 size={32} />
                 </div>
                 <h4 className="text-lg font-black text-rose-600 uppercase tracking-tighter mb-4">Confirmar Liquidación</h4>
                 <p className="text-[11px] font-bold text-slate-700 leading-relaxed uppercase mb-8">
                    ¿Desea cancelar la orden nº <span className="text-rose-600">#{formData.id || 'AUTO'}</span> del proveedor <span className="text-rose-600">{formData.proveedor}</span> por un importe de <span className="text-rose-600">$  {formatCurrency(formData.total)}</span>? si acepta quedará cancelada definitivamente.
                 </p>
                 <div className="flex gap-3 w-full">
                    <button 
                      onClick={confirmPayment}
                      disabled={isSaving}
                      className="flex-1 py-4 bg-rose-600 text-white font-black rounded-2xl shadow-xl active:scale-95 transition-all uppercase text-[10px] tracking-widest"
                    >
                       Pagar Ahora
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

      {/* MODAL SALDO ACUMULADO (DISEÑO VERDE ESMERALDA) */}
      {showSaldoModal && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/80 backdrop-blur-md px-4">
           <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-sm overflow-hidden animate-m3-sheet border-4 border-emerald-600">
              <div className="p-8 flex flex-col items-center text-center">
                 <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-[1.5rem] flex items-center justify-center mb-6">
                    <Wallet size={32} />
                 </div>
                 <h4 className="text-lg font-black text-emerald-600 uppercase tracking-tighter mb-4">Confirmar Saldo Pasado</h4>
                 <p className="text-[11px] font-bold text-emerald-600 leading-relaxed uppercase mb-8">
                    ESTE SALDO. PASARA A LA BOLETA DEL SIGUIENTE DIA, SUMANDOSE A LAS COMPRAS
                 </p>
                 <div className="flex gap-3 w-full">
                    <button 
                      onClick={confirmSaldoPasado}
                      disabled={isSaving}
                      className="flex-1 py-4 bg-emerald-600 text-white font-black rounded-2xl shadow-xl active:scale-95 transition-all uppercase text-[10px] tracking-widest"
                    >
                       Siguiente
                    </button>
                    <button 
                      onClick={() => setShowSaldoModal(false)}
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

export default SupplierOrderForm;