import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { 
  X, Trash2, ShoppingCart, Save, Loader2, ListFilter, GripVertical, Package, Wallet, ArrowRight, CheckCircle2, DollarSign, Search
} from 'lucide-react';

const getLocalDate = () => {
  return new Intl.DateTimeFormat('sv-SE', { 
    timeZone: 'America/Argentina/Buenos_Aires' 
  }).format(new Date());
};

const fN = (val: number) => val.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const SupplierOrderForm = ({ onCancel, onSave, initialData, articles = [], providers = [], addToast }: any) => {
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
  const [isDirty, setIsDirty] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [showSaldoModal, setShowSaldoModal] = useState(false);
  const [showPagadoModal, setShowPagadoModal] = useState(false);
  
  const [providerSearch, setProviderSearch] = useState('');
  const [showProviderResults, setShowProviderResults] = useState(false);
  const providerSearchRef = useRef<HTMLDivElement>(null);

  const isLocked = useMemo(() => ['Pagado', 'Saldo Pasado'].includes(initialData?.estado || ''), [initialData]);
  const artMap = useMemo(() => new Map<string, any>(articles.map((a: any) => [String(a.id), a])), [articles]);

  const consolidateItems = (list: any[]) => {
    const map = new Map();
    list.forEach(it => {
      const key = it.descripcion.trim().toUpperCase();
      if (map.has(key)) {
        const existing = map.get(key);
        existing.cantidad = Number(existing.cantidad) + Number(it.cantidad);
        const b1 = it.bultos === '' ? 0 : Number(it.bultos);
        const b2 = existing.bultos === '' ? 0 : Number(existing.bultos);
        existing.bultos = (b1 + b2) || '';
        existing.total_costo = Math.round(existing.cantidad * existing.costo_unitario * 100) / 100;
      } else {
        map.set(key, { ...it });
      }
    });
    return Array.from(map.values());
  };

  const filteredProviders = useMemo(() => {
    const term = providerSearch.toLowerCase().trim();
    if (!term) return providers.slice(0, 10);
    return providers.filter((p: any) => 
      (p.razon_social || "").toLowerCase().includes(term) || 
      (p.cuit || "").includes(term)
    ).slice(0, 20);
  }, [providers, providerSearch]);

  const availableArticles = useMemo(() => {
    const provNorm = (formData.proveedor || "").trim().toUpperCase();
    const filtered = articles.filter((a: any) => (a.proveedor || "").trim().toUpperCase() === provNorm || !formData.proveedor);
    return filtered.sort((a, b) => (a.descripcion || "").localeCompare(b.descripcion || ""));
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
        loadedItems = typeof initialData.items === 'string' ? JSON.parse(initialData.items) : (Array.isArray(initialData.items) ? initialData.items : []);
      } catch(e) { loadedItems = []; }

      const mapped = loadedItems.map((it: any) => {
        const art = it.articleId ? artMap.get(String(it.articleId)) : null;
        const costoCorrecto = Number(it.costo_unitario || art?.costo || 0);

        return {
          ...it,
          articleId: it.articleId || it.id || null,
          costo_unitario: costoCorrecto,
          total_costo: Math.round(Number(it.cantidad || 0) * costoCorrecto * 100) / 100,
          cantidad: Number(it.cantidad || 0),
          bultos: it.bultos === 0 ? '' : (it.bultos || ''),
          categoria: it.categoria || art?.categoria || 'S/C',
          isManual: it.isManual || false
        };
      });
      
      setItems(consolidateItems(mapped));
      setIsDirty(false);
    }
  }, [initialData, articles, artMap]);

  useEffect(() => {
    const newTotal = Math.round(items.reduce((acc, it) => acc + (Number(it.total_costo) || 0), 0) * 100) / 100;
    setFormData(prev => ({ ...prev, total: newTotal }));
  }, [items]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (providerSearchRef.current && !providerSearchRef.current.contains(event.target as Node)) {
        setShowProviderResults(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectProvider = (p: any) => {
    setFormData(prev => ({
      ...prev,
      proveedor: p.razon_social,
      proveedor_id: p.id,
      proveedor_telefono: p.telefono || '',
      proveedor_direccion: p.direccion || '',
      proveedor_localidad: p.localidad || ''
    }));
    setProviderSearch(p.razon_social);
    setShowProviderResults(false);
    setIsDirty(true);
  };

  const handleSortByCategory = () => {
    const categoryOrder = [
      "CAMISETAS", "CAMISETAS CIUDAD", "BOLSA TELA", "BANDAS ELASTICAS", 
      "ARRANQUES CHICOS", "ARRANQUES GRUESOS", "ARRANQUES FINOS", "PAPELES", 
      "LAMINAS", "FILM", "ETIQUETA BALANZA", "TICKET", "RESIDUOS", 
      "CONSORCIO", "FREEZER Y HORNO", "ROLLOS OGAREÑOS", "EXPANDIDO", 
      "ETIQUETA DE MOTEX", "CINTAS", "DESCARTABLE", "GUANTES", 
      "POLIPROPILENO", "RESMAS"
    ];

    const getFirstTwoWords = (str: string) => {
      if (!str) return "";
      return str.trim().split(/\s+/).slice(0, 2).join(" ").toUpperCase();
    };

    const getPriorityScore = (item: any) => {
      const desc = (item.descripcion || '').toUpperCase();
      const qty = Number(item.cantidad) || 0;

      // 1. SALDO / ANTERIOR (Prioridad absoluta arriba - basado en descripción)
      if (desc.includes('SALDO') || desc.includes('ANTERIOR')) return 10;

      // 5. NEGATIVOS (Al final de todo)
      if (qty < 0) return 10000;

      // 4. DEVOLUCION (Arriba de negativos - basado en descripción)
      if (desc.includes('DEVOLUCION')) return 9000;

      // 3. ENTREGA / TRANSFERENCIA (Arriba de devoluciones - basado en descripción)
      if (desc.includes('ENTREGA') || desc.includes('TRANSFERENCIA')) return 8000;

      // 2. CATEGORÍAS (Uso exclusivo de las 2 primeras palabras de la CATEGORIA)
      const itemCat2 = getFirstTwoWords(item.categoria || '');

      for (let i = 0; i < categoryOrder.length; i++) {
        const catRef = categoryOrder[i].toUpperCase();
        const catRefWords2 = getFirstTwoWords(catRef);

        if (itemCat2 === catRefWords2) {
          return 100 + i;
        }
      }

      // Otros (si la categoría no coincide)
      return 5000;
    };

    const sortedItems = [...items].sort((a, b) => {
      const scoreA = getPriorityScore(a);
      const scoreB = getPriorityScore(b);
      if (scoreA !== scoreB) return scoreA - scoreB;
      return (a.descripcion || '').localeCompare(b.descripcion || '', 'es', { sensitivity: 'base' });
    });

    setItems(sortedItems);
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
  const handleDragEnd = () => setDraggedIndex(null);

  const handleAddItem = () => {
    if (!selectedArtId || isLocked) return;
    if (selectedArtId === 'manual_blank') {
      const newItem = { articleId: null, descripcion: 'NUEVO ÍTEM MANUAL...', cantidad: 1, bultos: 1, costo_unitario: 0, total_costo: 0, categoria: 'MANUAL', isManual: true };
      setItems(prev => consolidateItems([...prev, newItem]));
    } else {
      const art = artMap.get(selectedArtId);
      if (!art) return;
      const existingIdx = items.findIndex(it => (it.articleId && String(it.articleId) === String(selectedArtId)) || (it.descripcion.trim().toUpperCase() === art.descripcion.trim().toUpperCase()));
      if (existingIdx > -1) {
        const newItems = [...items];
        const it = { ...newItems[existingIdx] };
        const ub = Number(art.unidad_bulto || 1);
        it.cantidad = Number(it.cantidad) + ub;
        it.bultos = (it.bultos === '' ? 0 : Number(it.bultos)) + 1;
        it.total_costo = Math.round(it.cantidad * it.costo_unitario * 100) / 100;
        newItems[existingIdx] = it;
        setItems(newItems);
      } else {
        const ub = Number(art.unidad_bulto || 1);
        const newItem = { articleId: art.id, descripcion: art.descripcion, cantidad: ub, bultos: 1, costo_unitario: Number(art.costo || 0), total_costo: Math.round(ub * Number(art.costo || 0) * 100) / 100, categoria: (art.categoria || 'S/C').toUpperCase(), isManual: false };
        setItems(prev => consolidateItems([...prev, newItem]));
      }
    }
    setSelectedArtId('');
    setIsDirty(true);
  };

  const updateItem = (index: number, field: string, value: any) => {
    if (isLocked) return;
    const newItems = [...items];
    const it = { ...newItems[index] };
    
    if (field === 'descripcion') { 
      it.descripcion = value; 
      it.isManual = true; 
    } else {
      const rawVal = value === '' ? '' : Number(value);
      it[field] = rawVal;
      
      if (it.articleId) {
        const art = artMap.get(String(it.articleId));
        const ub = Number(art?.unidad_bulto || 0);
        if (field === 'bultos' && ub > 0 && rawVal !== '') it.cantidad = Number(rawVal) * ub;
        else if (field === 'cantidad' && ub > 0 && rawVal !== '') it.bultos = (Number(rawVal) % ub === 0) ? Number(rawVal) / ub : '';
      } else {
        if (field === 'bultos' && rawVal !== '') it.cantidad = Number(rawVal);
        else if (field === 'cantidad' && rawVal !== '') it.bultos = Number(rawVal);
      }
      
      it.total_costo = Math.round((Number(it.cantidad) || 0) * (Number(it.costo_unitario) || 0) * 100) / 100;
    }
    
    newItems[index] = it;
    setItems(newItems);
    setIsDirty(true);
  };

  const handleStatusChange = (val: string) => {
    if (val === 'Saldo Acumulado') setShowSaldoModal(true);
    else if (val === 'Pagado') setShowPagadoModal(true);
    else {
        setFormData({...formData, estado: val});
        setIsDirty(true);
    }
  };

  const confirmSaldoPasado = async () => {
    const updatedData = { ...formData, estado: 'Saldo Pasado' };
    setFormData(updatedData);
    setShowSaldoModal(false);
    setIsSaving(true);
    try { await onSave({ ...updatedData, items, total: formData.total }); onCancel(); }
    catch (e) { console.error(e); } finally { setIsSaving(false); }
  };

  const confirmPagado = async () => {
    const updatedData = { ...formData, estado: 'Pagado' };
    setFormData(updatedData);
    setShowPagadoModal(false);
    setIsSaving(true);
    try { await onSave({ ...updatedData, items, total: formData.total }); onCancel(); }
    catch (e) { console.error(e); } finally { setIsSaving(false); }
  };

  const handleLocalSave = async () => {
    if (!formData.proveedor) {
        addToast("Debe seleccionar un proveedor", "error");
        return;
    }
    if (items.length === 0) {
        addToast("Añada productos a la lista", "error");
        return;
    }
    setIsSaving(true);
    try {
        await onSave({ ...formData, items, total: formData.total });
        onCancel();
    } catch (e) {
        console.error(e);
        setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm flex items-center justify-center p-0 lg:p-2 overflow-hidden">
      <div className="w-full h-full lg:max-w-[99vw] lg:max-h-[98vh] bg-[#FAF3E1] lg:rounded-[1.5rem] shadow-2xl overflow-hidden flex flex-col relative border border-white/20 animate-m3-sheet">
        <header className="px-6 py-4 flex justify-between items-center bg-slate-800 text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-600 rounded-xl"><ShoppingCart size={18} /></div>
            <h2 className="text-[11px] lg:text-sm font-black uppercase tracking-widest leading-none">Abastecimiento / Pedido</h2>
          </div>
          <button onClick={onCancel} className="p-1 hover:bg-white/10 rounded-full transition-colors"><X size={24}/></button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 lg:p-10 space-y-6 scrollbar-hide bg-[#FAF3E1]/30">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 bg-white/60 p-6 rounded-[2.5rem] border border-black/5">
            <div className="relative" ref={providerSearchRef}>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1.5">Proveedor</label>
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input 
                  type="text" 
                  value={providerSearch} 
                  disabled={isLocked}
                  onChange={(e) => { setProviderSearch(e.target.value); setShowProviderResults(true); }}
                  onFocus={() => !isLocked && setShowProviderResults(true)}
                  placeholder="Buscar proveedor..."
                  className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-xl font-black text-xs outline-none focus:border-emerald-500 transition-all"
                />
              </div>
              {showProviderResults && !isLocked && (
                <div className="absolute left-0 right-0 top-full mt-2 z-[150] bg-white rounded-xl shadow-2xl border border-slate-100 max-h-[200px] overflow-y-auto scrollbar-hide">
                  {filteredProviders.map((p: any) => (
                    <button key={p.id} onClick={() => selectProvider(p)} className="w-full text-left p-4 hover:bg-emerald-50 border-b border-slate-50 flex flex-col gap-1 transition-colors">
                      <span className="text-[11px] font-black uppercase text-slate-700">{p.razon_social}</span>
                      <span className="text-[9px] font-bold text-slate-400 uppercase">{p.localidad || 'S/D'}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Fecha de Compra</label>
              <input type="date" value={formData.fecha} onChange={e => { setFormData({...formData, fecha: e.target.value}); setIsDirty(true); }} disabled={isLocked} className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl font-black text-xs" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Estado del Pago</label>
              <select value={formData.estado === 'Saldo Pasado' ? 'Saldo Acumulado' : formData.estado} onChange={e => handleStatusChange(e.target.value)} disabled={isLocked} className="w-full px-4 py-3 bg-white border-2 border-emerald-100 rounded-xl font-black text-xs outline-none">
                <option value="A Pagar">A Pagar</option>
                <option value="Parcial">Parcial</option>
                <option value="Pagado">Pagado</option>
                <option value="Saldo Acumulado">Saldo Acumulado</option>
              </select>
            </div>
          </div>

          <div className="bg-[#417646] p-6 rounded-[2.5rem] shadow-xl space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-8">
                <select value={selectedArtId} onChange={e => setSelectedArtId(e.target.value)} disabled={isLocked} className="w-full px-4 py-4 bg-white rounded-xl font-black text-xs outline-none appearance-none shadow-inner">
                  <option value="">-- SELECCIONAR PRODUCTO --</option>
                  <option value="manual_blank">+ AGREGAR ITEM MANUAL</option>
                  {availableArticles.map((a: any) => <option key={a.id} value={a.id}>{a.descripcion}</option>)}
                </select>
              </div>
              <div className="md:col-span-4 flex gap-2">
                <button onClick={handleAddItem} disabled={!selectedArtId || isLocked} className="flex-1 py-4 bg-slate-900 text-emerald-400 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-xl active:scale-95 transition-all">Añadir</button>
                <button onClick={handleSortByCategory} disabled={items.length < 2 || isLocked} className="px-5 py-4 bg-white/10 hover:bg-white/20 text-white rounded-xl active:scale-95 transition-all border border-white/20 flex items-center justify-center gap-2" title="Ordenar por Categoría">
                   <span className="text-[10px] font-black uppercase hidden sm:block">Ordenar Categorías</span>
                   <ListFilter size={20} />
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-2 pb-32">
            <div className="hidden lg:flex items-center gap-4 px-6 py-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
               <div className="w-6" />
               <div className="flex-1">Detalle / Producto</div>
               <div className="w-16 text-center">Bultos</div>
               <div className="w-16 text-center">Unid.</div>
               <div className="w-24 text-center">Costo U.</div>
               <div className="w-28 text-right">Subtotal</div>
               <div className="w-10" />
            </div>

            {items.map((it, idx) => (
              <div key={it.id || idx} draggable={true} onDragStart={() => handleDragStart(idx)} onDragOver={(e) => handleDragOver(e, idx)} onDragEnd={handleDragEnd} className={`bg-white p-3 lg:px-6 lg:py-2 rounded-2xl lg:rounded-xl shadow-sm border flex flex-col lg:flex-row items-center gap-3 lg:gap-4 transition-all ${draggedIndex === idx ? 'opacity-30 scale-95 border-emerald-500' : 'border-black/5 hover:border-emerald-200'}`}>
                
                <div className="flex flex-1 items-center gap-3 min-w-0">
                    <GripVertical size={20} className="text-slate-300 cursor-grab shrink-0" />
                    <div className="flex-1 min-w-0">
                        <textarea 
                          value={it.descripcion} 
                          onChange={e => updateItem(idx, 'descripcion', e.target.value)} 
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
                        <input type="text" value={it.bultos} onChange={e => updateItem(idx, 'bultos', e.target.value)} className="w-full text-center font-black text-xs bg-slate-50 lg:bg-transparent p-1.5 lg:p-0 rounded-md outline-none" />
                    </div>
                    <div className="flex items-center gap-1 w-[48%] lg:w-16">
                        <span className="lg:hidden text-[8px] font-black text-slate-400 uppercase">Unid:</span>
                        <input type="text" value={it.cantidad} onChange={e => updateItem(idx, 'cantidad', e.target.value)} className="w-full text-center font-black text-xs bg-slate-50 lg:bg-transparent p-1.5 lg:p-0 rounded-md outline-none" />
                    </div>
                    <div className="flex items-center gap-1 w-[48%] lg:w-24">
                        <span className="lg:hidden text-[8px] font-black text-slate-400 uppercase">Costo:</span>
                        <input type="number" value={it.costo_unitario} onChange={e => updateItem(idx, 'costo_unitario', e.target.value)} className="w-full text-center font-black text-xs bg-slate-50 lg:bg-transparent p-1.5 lg:p-0 rounded-md outline-none" />
                    </div>
                    <div className="w-[48%] lg:w-28 text-right pr-2">
                        <p className="font-black text-xs lg:text-sm text-emerald-700">$ {fN(Number(it.total_costo))}</p>
                    </div>
                    <button onClick={() => { setItems(items.filter((_, i) => i !== idx)); setIsDirty(true); }} disabled={isLocked} className="p-2 text-rose-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all shrink-0"><Trash2 size={16} /></button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <footer className="shrink-0 px-6 py-6 bg-white border-t flex flex-col md:flex-row items-center justify-between gap-6 shadow-2xl z-[110]">
            <div className="bg-emerald-50 px-8 py-4 rounded-[2rem] border border-emerald-100 w-full md:w-auto text-center flex flex-col items-center"><span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-1 block">Monto Total de Operación</span><h3 className="text-2xl font-black text-slate-900 tracking-tighter">$ {formData.total.toLocaleString('es-AR', {minimumFractionDigits: 2})}</h3></div>
            {!isLocked && (<button onClick={handleLocalSave} disabled={isSaving || items.length === 0 || !isDirty} className="w-full md:w-auto px-16 py-6 bg-slate-900 text-emerald-400 rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-4 shadow-2xl active:scale-95 transition-all disabled:opacity-30">{isSaving ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />} Guardar Pedido</button>)}
        </footer>
      </div>

      {showSaldoModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 backdrop-blur-md px-4">
           <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-sm overflow-hidden animate-m3-sheet border-4 border-emerald-600">
              <div className="p-10 flex flex-col items-center text-center">
                 <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-[2rem] flex items-center justify-center mb-6 shadow-xl border-2 border-emerald-100"><Wallet size={40} /></div>
                 <h4 className="text-xl font-black text-emerald-700 uppercase mb-4 tracking-tighter leading-tight">Saldo Acumulado</h4>
                 <div className="bg-slate-50 p-4 rounded-2xl w-full mb-6 border border-slate-100">
                    <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Proveedor</p>
                    <p className="text-sm font-black text-slate-800 uppercase mb-3">{formData.proveedor}</p>
                    <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Importe a Traspasar</p>
                    <p className="text-2xl font-black text-rose-600 tracking-tighter">$ {formData.total.toLocaleString()}</p>
                 </div>
                 <p className="text-xs font-black text-rose-600 uppercase mb-10 leading-relaxed italic">"Este saldo pasará a la boleta del siguiente día sumándose a las compras"</p>
                 <div className="flex gap-4 w-full">
                    <button onClick={confirmSaldoPasado} disabled={isSaving} className="flex-1 py-5 bg-emerald-600 text-white font-black rounded-2xl text-[10px] uppercase shadow-xl active:scale-95 flex items-center justify-center gap-2">
                       {isSaving ? <Loader2 className="animate-spin" size={16} /> : <ArrowRight size={16} />} SIGUIENTE
                    </button>
                    <button onClick={() => setShowSaldoModal(false)} className="flex-1 py-5 bg-slate-100 text-slate-500 font-black rounded-2xl text-[10px] uppercase active:scale-95">CANCELAR</button>
                 </div>
              </div>
           </div>
        </div>
      )}

      {showPagadoModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 backdrop-blur-md px-4">
           <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-sm overflow-hidden animate-m3-sheet border-4 border-emerald-600">
              <div className="p-10 flex flex-col items-center text-center">
                 <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-[2rem] flex items-center justify-center mb-6 shadow-xl border-2 border-emerald-100"><CheckCircle2 size={40} /></div>
                 <h4 className="text-xl font-black text-emerald-700 uppercase mb-4 tracking-tighter leading-tight">Confirmar Pago</h4>
                 <p className="text-xs font-black text-slate-600 uppercase mb-10 leading-relaxed">
                    ¿Desea marcar como PAGADO este comprobante de <span className="text-emerald-600 font-black">{formData.proveedor}</span> por <span className="text-emerald-600 font-black">$ {formData.total.toLocaleString()}</span>? Se archivará como finalizado.
                 </p>
                 <div className="flex gap-4 w-full">
                    <button onClick={confirmPagado} disabled={isSaving} className="flex-1 py-5 bg-emerald-600 text-white font-black rounded-2xl text-[10px] uppercase shadow-xl active:scale-95 flex items-center justify-center gap-2">
                       {isSaving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />} PAGADO
                    </button>
                    <button onClick={() => { setShowPagadoModal(false); setFormData({...formData, estado: initialData?.estado || 'A Pagar'}); }} className="flex-1 py-5 bg-slate-100 text-slate-500 font-black rounded-2xl text-[10px] uppercase active:scale-95">CANCELAR</button>
                 </div>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default SupplierOrderForm;