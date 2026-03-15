import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  X, Trash2, CheckCircle2, ShoppingCart, 
  Plus, ChevronDown, Save, Box, Loader2, AlertCircle,
  ChevronUp, Edit2, Search, RefreshCw, Layers, Lock, Copy, AlertTriangle, MapPin,
  Calendar, ChevronRight
} from 'lucide-react';

const getLocalDate = () => {
  return new Intl.DateTimeFormat('sv-SE', { 
    timeZone: 'America/Argentina/Buenos_Aires' 
  }).format(new Date());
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
  const [selectedArtId, setSelectedArtId] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  
  const [providerSearch, setProviderSearch] = useState('');
  const [showProviderResults, setShowProviderResults] = useState(false);
  const providerSearchRef = useRef<HTMLDivElement>(null);

  const isLocked = useMemo(() => ['Pagado'].includes(formData.estado), [formData.estado]);

  const artMap = useMemo(() => {
    const map = new Map<string, any>();
    if (Array.isArray(articles)) {
      articles.forEach((a: any) => map.set(String(a.id), a));
    }
    return map;
  }, [articles]);

  const filteredProviders = useMemo(() => {
    let result = Array.isArray(providers) ? [...providers] : [];
    if (providerSearch) {
      const term = providerSearch.toLowerCase();
      result = result.filter((p: any) => 
        (p.razon_social || "").toLowerCase().includes(term) || 
        (p.direccion || "").toLowerCase().includes(term)
      );
    }
    return result.sort((a, b) => {
      const nameA = (a.razon_social || "").trim().toUpperCase();
      const nameB = (b.razon_social || "").trim().toUpperCase();
      return nameA.localeCompare(nameB, 'es', { sensitivity: 'base' });
    }).slice(0, 30);
  }, [providers, providerSearch]);

  const availableArticles = useMemo(() => {
    let list = Array.isArray(articles) ? [...articles] : [];
    if (formData.proveedor) {
      const provNorm = formData.proveedor.trim().toUpperCase();
      list = list.filter((a: any) => 
        (a.proveedor || "").trim().toUpperCase() === provNorm
      );
    }
    return list.sort((a, b) => (a.descripcion || "").localeCompare(b.descripcion || "", 'es'));
  }, [articles, formData.proveedor]);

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
        loadedItems = typeof initialData.items === 'string' 
          ? JSON.parse(initialData.items) 
          : (Array.isArray(initialData.items) ? initialData.items : []);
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
      if (providerSearchRef.current && !providerSearchRef.current.contains(event.target as Node)) {
        setShowProviderResults(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const newTotal = Math.round(items.reduce((acc, it) => acc + (Number(it.total_costo) || 0), 0) * 100) / 100;
    setFormData(prev => ({ ...prev, total: newTotal }));
  }, [items]);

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

  const handleAddItem = () => {
    if (!selectedArtId || isLocked) return;

    let newItem: any;
    if (selectedArtId === 'manual_blank') {
      newItem = { 
        articleId: null, 
        descripcion: 'NUEVO ÍTEM MANUAL...', 
        cantidad: 1, 
        bultos: 0, 
        costo_unitario: 0, 
        total_costo: 0,
        categoria: 'MANUAL'
      };
    } else {
      const art = artMap.get(selectedArtId);
      if (!art) return;
      const ub = Number(art.unidad_bulto || 1);
      
      newItem = { 
        articleId: art.id, 
        descripcion: art.descripcion, 
        cantidad: ub, 
        bultos: 1, 
        costo_unitario: Number(art.costo || 0), 
        total_costo: Math.round(ub * Number(art.costo || 0) * 100) / 100,
        categoria: art.categoria || 'S/C'
      };
    }

    setItems(prev => [...prev, newItem]);
    setSelectedArtId('');
  };

  const updateItem = (index: number, field: string, value: any) => {
    if (isLocked) return;
    const newItems = [...items];
    const it = { ...newItems[index] };
    
    if (field === 'descripcion') { 
      it.descripcion = value; 
    } else {
      const numVal = value === '' ? 0 : Number(value);
      it[field] = numVal;
      const art = it.articleId ? artMap.get(String(it.articleId)) : null;
      const ub = art ? (Number(art.unidad_bulto) || 1) : 1;
      
      if (field === 'bultos') it.cantidad = numVal * ub;
      if (field === 'cantidad') {
        const calcBultos = numVal / ub;
        it.bultos = Number.isInteger(calcBultos) ? calcBultos : Number(calcBultos.toFixed(1));
      }
      
      it.total_costo = Math.round(it.cantidad * it.costo_unitario * 100) / 100;
    }
    newItems[index] = it;
    setItems(newItems);
  };

  const moveItem = (index: number, direction: 'up' | 'down') => {
    if (isLocked) return;
    const newItems = [...items];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newItems.length) return;
    [newItems[index], newItems[targetIndex]] = [newItems[targetIndex], newItems[index]];
    setItems(newItems);
  };

  const handleLocalSave = async () => {
    if (!formData.proveedor || isSaving || isLocked) return;
    if (items.length === 0) { alert("Añada productos."); return; }
    setIsSaving(true);
    try {
      await onSave({ ...formData, items, total: formData.total });
      onCancel();
    } catch (e) { console.error(e); } finally { setIsSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm flex items-center justify-center p-0 lg:p-4 animate-m3-sheet">
      <div className="w-full h-full lg:max-w-7xl lg:max-h-[95vh] bg-[#FAF3E1] lg:rounded-[3rem] shadow-2xl overflow-hidden flex flex-col relative border border-white/20">
        
        <header className="px-6 py-5 lg:px-10 flex justify-between items-center bg-slate-900 text-white shrink-0">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-emerald-600 rounded-2xl shadow-lg shadow-emerald-900/20">
              <ShoppingCart size={22} />
            </div>
            <div>
              <h2 className="text-xs lg:text-sm font-black uppercase tracking-[0.2em] leading-none">Gestión de Abastecimiento</h2>
              <p className="text-[8px] font-black text-emerald-400 uppercase tracking-widest mt-1">Órdenes de Compra a Proveedor</p>
            </div>
          </div>
          <button onClick={onCancel} className="p-2 hover:bg-white/10 rounded-full transition-colors"><X size={28}/></button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 lg:p-10 space-y-6 lg:space-y-10 bg-[#FAF3E1]/30 scrollbar-hide">
          
          <section className="space-y-4">
            <h3 className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">1. Información de Cabecera</h3>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 bg-white/60 p-6 rounded-[2.5rem] border border-black/5 shadow-inner">
              <div className="relative" ref={providerSearchRef}>
                <label className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1.5 ml-2 block">Proveedor Seleccionado</label>
                <div className="relative">
                  <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-600" size={16} />
                  <input 
                    type="text" 
                    value={providerSearch}
                    disabled={isLocked}
                    onChange={(e) => { setProviderSearch(e.target.value); setShowProviderResults(true); }}
                    onFocus={() => setShowProviderResults(true)}
                    placeholder="Buscar proveedor..."
                    className="w-full pl-11 pr-4 py-3.5 bg-white border-2 border-transparent focus:border-emerald-500 rounded-2xl font-black text-xs outline-none shadow-sm transition-all"
                  />
                </div>
                {showProviderResults && !isLocked && (
                  <div className="absolute left-0 right-0 top-full mt-2 z-[150] bg-white rounded-2xl shadow-2xl border border-black/5 max-h-[250px] overflow-y-auto scrollbar-hide animate-m3-sheet">
                    {filteredProviders.map((p: any) => (
                      <button key={p.id} onClick={() => selectProvider(p)} className="w-full text-left p-4 hover:bg-emerald-50 border-b border-slate-50 flex items-center justify-between transition-colors">
                        <span className="text-xs font-black uppercase text-slate-700">{p.razon_social}</span>
                        <ChevronRight size={14} className="text-slate-300" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <label className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1.5 ml-2 block">Fecha de Registro</label>
                <div className="relative">
                  <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input type="date" value={formData.fecha} disabled className="w-full pl-11 pr-4 py-3.5 bg-slate-100 rounded-2xl font-black text-xs text-slate-500" />
                </div>
              </div>
              <div>
                <label className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1.5 ml-2 block">Estado de Operación</label>
                <select value={formData.estado} onChange={e => setFormData({...formData, estado: e.target.value})} disabled={isLocked} className="w-full px-5 py-3.5 bg-white border-2 border-emerald-100 focus:border-emerald-500 rounded-2xl font-black text-xs outline-none appearance-none shadow-sm">
                  <option value="A Pagar">A Pagar</option>
                  <option value="Parcial">Parcial</option>
                  <option value="Pagado">Pagado</option>
                </select>
              </div>
            </div>
          </section>

          <section className="bg-[#417646] p-6 lg:p-8 rounded-[3rem] shadow-xl space-y-6">
            <div className="flex items-center gap-3 text-white/90 mb-2">
               <Plus size={20} />
               <h3 className="text-[10px] font-black uppercase tracking-[0.2em]">2. Carga de Productos</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-3">
                <select value={selectedArtId} onChange={e => setSelectedArtId(e.target.value)} className="w-full px-6 py-4 bg-white rounded-2xl font-black text-xs outline-none appearance-none shadow-lg">
                  <option value="">-- SELECCIONAR PRODUCTO DEL CATÁLOGO --</option>
                  <option value="manual_blank">+ AGREGAR ITEM MANUALMENTE</option>
                  {availableArticles.map((a: any) => <option key={a.id} value={a.id}>{a.descripcion}</option>)}
                </select>
              </div>
              <button 
                onClick={handleAddItem} 
                disabled={!selectedArtId} 
                className="w-full py-4 bg-slate-900 text-emerald-400 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl active:scale-95 transition-all disabled:opacity-30"
              >
                Añadir al Listado
              </button>
            </div>
          </section>

          <section className="space-y-4 pb-32">
            <h3 className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">3. Detalle de la Orden ({items.length} ítems)</h3>
            <div className="space-y-3">
              {items.map((it, idx) => (
                <div key={idx} className={`bg-white p-5 rounded-[2.2rem] shadow-md border transition-all relative group ${it.cantidad < 0 ? 'border-rose-200 bg-rose-50/20' : 'border-black/5 hover:border-emerald-200'}`}>
                  <div className="flex flex-col lg:flex-row justify-between items-center gap-6">
                      <div className="flex items-center gap-4 flex-1 w-full lg:w-auto">
                        <div className="flex flex-col items-center gap-1">
                          <button onClick={() => moveItem(idx, 'up')} disabled={isLocked || idx === 0} className="p-1 text-slate-300 hover:text-emerald-600 disabled:opacity-0"><ChevronUp size={16}/></button>
                          <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-[10px] font-black text-slate-400 border border-slate-100">{idx + 1}</div>
                          <button onClick={() => moveItem(idx, 'down')} disabled={isLocked || idx === items.length - 1} className="p-1 text-slate-300 hover:text-emerald-600 disabled:opacity-0"><ChevronDown size={16}/></button>
                        </div>
                        <div className="flex-1">
                           <div className="flex items-center gap-2 mb-1">
                              {it.cantidad < 0 && <AlertTriangle size={14} className="text-rose-500" />}
                              <span className="text-[7px] font-black uppercase text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">{it.categoria || 'S/C'}</span>
                           </div>
                           <input 
                             value={it.descripcion} 
                             onChange={e => updateItem(idx, 'descripcion', e.target.value)} 
                             disabled={isLocked} 
                             className="w-full font-black text-[13px] uppercase outline-none bg-transparent text-slate-800" 
                             placeholder="Descripción del ítem..."
                           />
                        </div>
                      </div>

                      <div className="grid grid-cols-4 gap-3 w-full lg:w-[480px]">
                        <div className="bg-slate-50 p-2.5 rounded-2xl text-center border border-slate-100">
                          <p className="text-[7px] font-black uppercase text-slate-400 mb-1">Bultos</p>
                          <input type="number" value={it.bultos} onChange={e => updateItem(idx, 'bultos', e.target.value)} disabled={isLocked} className="w-full text-center font-black text-xs bg-transparent outline-none text-slate-700" />
                        </div>
                        <div className="bg-slate-50 p-2.5 rounded-2xl text-center border border-slate-100">
                          <p className="text-[7px] font-black uppercase text-slate-400 mb-1">Unidades</p>
                          <input type="number" value={it.cantidad} onChange={e => updateItem(idx, 'cantidad', e.target.value)} disabled={isLocked} className="w-full text-center font-black text-xs bg-transparent outline-none text-slate-700" />
                        </div>
                        <div className="bg-slate-50 p-2.5 rounded-2xl text-center border border-slate-100">
                          <p className="text-[7px] font-black uppercase text-slate-400 mb-1">Costo Unit.</p>
                          <input type="number" value={it.costo_unitario} onChange={e => updateItem(idx, 'costo_unitario', e.target.value)} disabled={isLocked} className="w-full text-center font-black text-xs bg-transparent outline-none text-slate-700" />
                        </div>
                        <div className="bg-emerald-50 p-2.5 rounded-2xl text-center flex flex-col justify-center border border-emerald-100">
                          <p className="text-[7px] font-black uppercase text-emerald-600 mb-1">Subtotal</p>
                          <p className="font-black text-xs text-emerald-700 tracking-tighter">$ {Number(it.total_costo).toLocaleString()}</p>
                        </div>
                      </div>

                      <button onClick={() => setItems(items.filter((_, i) => i !== idx))} disabled={isLocked} className="p-3 text-rose-300 hover:text-rose-500 hover:bg-rose-50 rounded-2xl transition-all opacity-0 group-hover:opacity-100">
                          <Trash2 size={20} />
                      </button>
                  </div>
                </div>
              ))}
              {items.length === 0 && (
                <div className="p-20 text-center border-4 border-dashed border-slate-100 rounded-[3rem] opacity-20">
                   <Box size={60} className="mx-auto mb-4" />
                   <p className="text-xs font-black uppercase tracking-widest">Sin productos cargados</p>
                </div>
              )}
            </div>
          </section>
        </div>

        <footer className="shrink-0 px-6 py-6 lg:px-12 bg-white border-t flex flex-col lg:flex-row items-center justify-between gap-6 shadow-[0_-15px_50px_rgba(0,0,0,0.1)] z-[110]">
            <div className="flex items-center gap-10">
                <div className="bg-emerald-50 px-8 py-4 rounded-[2rem] border border-emerald-100">
                    <span className="text-[8px] font-black text-emerald-600 uppercase tracking-widest mb-1 block">Total Bruto Operación</span>
                    <h3 className={`text-2xl lg:text-3xl font-black tracking-tighter ${formData.total < 0 ? 'text-rose-600' : 'text-slate-900'}`}>$ {Number(formData.total).toLocaleString()}</h3>
                </div>
                <div className="hidden sm:block">
                  <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em]">{items.length} ITEMS REGISTRADOS</p>
                </div>
            </div>
            <div className="flex gap-3 w-full lg:w-auto">
               <button onClick={onCancel} className="flex-1 lg:px-10 py-5 bg-slate-100 text-slate-500 rounded-[2rem] font-black text-xs uppercase tracking-widest active:scale-95 transition-all">Cerrar</button>
               {!isLocked && (
                 <button 
                    onClick={handleLocalSave} 
                    disabled={isSaving} 
                    className="flex-[2] lg:px-14 py-5 bg-slate-900 text-emerald-400 rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-2xl shadow-emerald-900/20 active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                 >
                     {isSaving ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />} 
                     Confirmar y Guardar Pedido
                 </button>
               )}
            </div>
        </footer>
      </div>
    </div>
  );
};

export default SupplierOrderForm;