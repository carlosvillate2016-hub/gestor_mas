import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { 
  X, Trash2, ShoppingCart, Save, Loader2, ListFilter, GripVertical, Package, Wallet, ArrowRight, CheckCircle2, DollarSign, Search, XCircle, AlertTriangle, Plus
} from 'lucide-react';

const getLocalDate = () => {
  return new Intl.DateTimeFormat('sv-SE', { 
    timeZone: 'America/Argentina/Buenos_Aires' 
  }).format(new Date());
};

const fN = (val: number) => val.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const CATEGORY_HIERARCHY = [
  { keywords: ['CAMISETA'], label: 'CAMISETAS' },
  { keywords: ['CAMISETA CIUDAD'], label: 'CAMISETAS CIUDAD' },
  { keywords: ['BOLSA TELA', 'BOLSA DE TELA'], label: 'BOLSA TELA' },
  { keywords: ['BANDA ELASTICA', 'BANDAS ELASTICAS'], label: 'BANDAS ELASTICAS' },
  { keywords: ['ARRANQUE CHICO'], label: 'ARRANQUES CHICOS' },
  { keywords: ['ARRANQUE GRUESO'], label: 'ARRANQUES GRUESOS' },
  { keywords: ['ARRANQUE FINO', 'ARRANQUE AD'], label: 'ARRANQUES FINOS' },
  { keywords: ['PAPEL'], label: 'PAPELES' },
  { keywords: ['LAMINA', 'FOLEX'], label: 'LAMINAS' },
  { keywords: ['FILM PVC'], label: 'FILM PVC' },
  { keywords: ['ETIQUETA BALANZA'], label: 'ETIQUETA BALANZA' },
  { keywords: ['TICKET'], label: 'TICKET' },
  { keywords: ['RESIDUO'], label: 'RESIDUOS' },
  { keywords: ['CONSORCIO'], label: 'CONSORCIO' },
  { keywords: ['FREEZER', 'HORNO'], label: 'FREEZER Y HORNO' },
  { keywords: ['ROLLO OGAREÑO'], label: 'ROLLOS OGAREÑOS' },
  { keywords: ['EXPANDIDO', 'BANDEJA'], label: 'EXPANDIDO' },
  { keywords: ['MOTEX'], label: 'ETIQUETA DE MOTEX' },
  { keywords: ['CINTA'], label: 'CINTAS' },
  { keywords: ['DESCARTABLE'], label: 'DESCARTABLE' },
  { keywords: ['GUANTE'], label: 'GUANTES' },
  { keywords: ['POLIPROPILENO'], label: 'POLIPROPILENO' },
  { keywords: ['RESMA'], label: 'RESMAS' }
];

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
  const [articleSearch, setArticleSearch] = useState('');
  const [showArticleResults, setShowArticleResults] = useState(false);
  const [preSelection, setPreSelection] = useState({ bultos: '' as string | number, qty: 1, cost: 0 });
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [pendingStatus, setPendingStatus] = useState<string | null>(null);
  
  const [providerSearch, setProviderSearch] = useState('');
  const [showProviderResults, setShowProviderResults] = useState(false);
  const providerSearchRef = useRef<HTMLDivElement>(null);
  const articleSearchRef = useRef<HTMLDivElement>(null);

  const isLocked = useMemo(() => ['Pagado', 'Saldo Pasado'].includes(initialData?.estado || ''), [initialData]);
  const artMap = useMemo(() => new Map<string, any>(articles.map((a: any) => [String(a.id), a])), [articles]);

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
    const term = articleSearch.toLowerCase().trim();
    
    let filtered = articles.filter((a: any) => (a.proveedor || "").trim().toUpperCase() === provNorm || !formData.proveedor);
    
    if (term) {
      filtered = filtered.filter((a: any) => 
        (a.descripcion || "").toLowerCase().includes(term) ||
        (a.categoria || "").toLowerCase().includes(term)
      );
    }

    return filtered.sort((a, b) => (a.descripcion || "").localeCompare(b.descripcion || "")).slice(0, 30);
  }, [articles, formData.proveedor, articleSearch]);

  useEffect(() => {
    if (selectedArtId === 'manual_blank') {
      setPreSelection({ bultos: 1, qty: 1, cost: 0 });
    } else if (selectedArtId) {
      const art = artMap.get(selectedArtId);
      if (art) {
        const ub = Number(art.unidad_bulto) || 0;
        setPreSelection({
          bultos: ub > 0 ? 1 : '',
          qty: ub > 0 ? ub : 1,
          cost: Number(art.costo) || 0
        });
      }
    }
  }, [selectedArtId, articles]);

  const handlePreSelectionChange = (field: string, value: any) => {
    const art = artMap.get(selectedArtId);
    const ub = art ? Number(art.unidad_bulto) : 0;
    
    setPreSelection(prev => {
      const next = { ...prev, [field]: value === '' ? '' : Number(value) };
      if (field === 'bultos' && ub > 0 && value !== '') {
        next.qty = Number(value) * ub;
      } else if (field === 'qty' && ub > 0 && value !== '') {
        next.bultos = (Number(value) % ub === 0) ? Number(value) / ub : '';
      }
      return next;
    });
  };

  const sortItems = useCallback((list: any[]) => {
    const itemsWithOrder = list.map((it, idx) => ({ ...it, originalIdx: idx }));
    return itemsWithOrder.sort((a, b) => {
      const descA = String(a.descripcion || '').toUpperCase().trim();
      const descB = String(b.descripcion || '').toUpperCase().trim();
      const cantA = Number(a.cantidad || 0);
      const cantB = Number(b.cantidad || 0);
      const getBlockAndRank = (desc: string, cant: number) => {
        if (desc.includes('SALDO') || desc.includes('ANTERIOR')) return { block: 0, rank: 0 };
        if (cant < 0) return { block: 4, rank: 0 };
        if (desc.includes('DEVOLUCION')) return { block: 3, rank: 0 };
        if (desc.includes('ENTREGA') || desc.includes('TRANSFERENCIA')) return { block: 2, rank: 0 };
        for (let i = 0; i < CATEGORY_HIERARCHY.length; i++) {
          const category = CATEGORY_HIERARCHY[i];
          if (category.keywords.some(k => desc.startsWith(k))) return { block: 1, rank: i };
        }
        return { block: 1, rank: 999 };
      };
      const posA = getBlockAndRank(descA, cantA);
      const posB = getBlockAndRank(descB, cantB);
      if (posA.block !== posB.block) return posA.block - posB.block;
      if (posA.block === 1 && posA.rank !== posB.rank) return posA.rank - posB.rank;
      return a.originalIdx - b.originalIdx;
    });
  }, []);

  const handleManualSort = () => {
    setItems(prev => sortItems(prev));
    addToast("Lista ordenada por protocolo estricto");
    setIsDirty(true);
  };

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
        const costoCorrecto = (it.costo_unitario !== undefined && it.costo_unitario !== null) ? Number(it.costo_unitario) : Number(art?.costo || 0);
        return { ...it, articleId: it.articleId || it.id || null, costo_unitario: costoCorrecto, total_costo: Math.round(Number(it.cantidad || 0) * costoCorrecto * 100) / 100, cantidad: Number(it.cantidad || 0), bultos: (it.bultos === 0 || it.bultos === '0') ? '0' : (it.bultos || ''), categoria: it.categoria || art?.categoria || 'S/C' };
      });
      setItems(mapped);
      setIsDirty(false);
    }
  }, [initialData, articles]);

  useEffect(() => {
    const newTotal = items.reduce((acc, it) => acc + (Number(it.total_costo) || 0), 0);
    setFormData(prev => ({ ...prev, total: Math.round(newTotal * 100) / 100 }));
  }, [items]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (providerSearchRef.current && !providerSearchRef.current.contains(event.target as Node)) setShowProviderResults(false);
      if (articleSearchRef.current && !articleSearchRef.current.contains(event.target as Node)) setShowArticleResults(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectProvider = (p: any) => {
    setFormData(prev => ({ ...prev, proveedor: p.razon_social, proveedor_id: p.id, proveedor_telefono: p.telefono || '', proveedor_direccion: p.direccion || '', proveedor_localidad: p.localidad || '' }));
    setProviderSearch(p.razon_social);
    setShowProviderResults(false);
    setIsDirty(true);
  };

  const selectArticle = (a: any) => {
    if (a === 'manual') {
      setSelectedArtId('manual_blank');
      setArticleSearch('+ CARGA MANUAL');
    } else {
      setSelectedArtId(String(a.id));
      setArticleSearch(a.descripcion);
    }
    setShowArticleResults(false);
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
    
    const newQty = Number(preSelection.qty) || 0;
    const newBultos = preSelection.bultos === '' ? '' : Number(preSelection.bultos);
    const newCost = Number(preSelection.cost) || 0;

    let existingIdx = -1;
    let newItem: any = null;

    if (selectedArtId === 'manual_blank') {
      newItem = { articleId: null, descripcion: 'NUEVO ÍTEM MANUAL...', cantidad: newQty, bultos: newBultos, costo_unitario: newCost, total_costo: Math.round(newQty * newCost * 100) / 100, categoria: 'MANUAL', isManual: true };
    } else {
      const art = artMap.get(selectedArtId);
      if (!art) return;
      
      if (newQty > 0) {
        existingIdx = items.findIndex(it => (it.articleId && String(it.articleId) === String(selectedArtId)) && Number(it.costo_unitario) === newCost && Number(it.cantidad) > 0);
      }
      
      if (existingIdx === -1) {
        newItem = { articleId: art.id, descripcion: art.descripcion, cantidad: newQty, bultos: newBultos, costo_unitario: newCost, total_costo: Math.round(newQty * newCost * 100) / 100, categoria: (art.categoria || 'S/C').toUpperCase(), isManual: true };
      }
    }

    if (existingIdx > -1) {
      const newItems = [...items];
      const it = { ...newItems[existingIdx] };
      it.cantidad = Number(it.cantidad) + newQty;
      const curB = (it.bultos === '' || it.bultos === '0') ? 0 : Number(it.bultos);
      const addB = newBultos === '' ? 0 : Number(newBultos);
      it.bultos = (curB + addB) || '';
      it.total_costo = Math.round(it.cantidad * Number(it.costo_unitario) * 100) / 100;
      newItems[existingIdx] = it;
      setItems(newItems);
      addToast("Artículo existente: se sumaron cantidades");
    } else if (newItem) { 
      setItems(prev => [...prev, newItem]); 
    }
    
    setSelectedArtId('');
    setArticleSearch('');
    setIsDirty(true);
  };

  const updateItem = (index: number, field: string, value: any) => {
    if (isLocked) return;
    const newItems = [...items];
    const it = { ...newItems[index] };
    it.isManual = true;
    if (field === 'descripcion') it.descripcion = value; 
    else {
      const rawVal = value === '' ? '' : Number(value);
      it[field] = rawVal;
      if (it.articleId) {
        const art = artMap.get(String(it.articleId));
        const ub = Number(art?.unidad_bulto || 0);
        if (field === 'bultos' && ub > 0 && rawVal !== '') it.cantidad = Number(rawVal) * ub;
        else if (field === 'cantidad' && ub > 0 && rawVal !== '') it.bultos = (Number(rawVal) % ub === 0) ? Number(rawVal) / ub : '';
      }
      it.total_costo = Math.round((Number(it.cantidad) || 0) * (Number(it.costo_unitario) || 0) * 100) / 100;
    }
    newItems[index] = it;
    setItems(newItems);
    setIsDirty(true);
  };

  const handleLocalSave = async (finalStatus?: string) => {
    if (!formData.proveedor) { addToast("Seleccione un proveedor", "error"); return; }
    if (items.length === 0) { addToast("Añada productos", "error"); return; }
    const statusToSave = finalStatus || formData.estado;
    setIsSaving(true);
    try { await onSave({ ...formData, items, total: formData.total, estado: statusToSave }); onCancel(); }
    catch (e) { console.error(e); setIsSaving(false); }
  };

  const handleStatusChange = (val: string) => {
    if (isLocked) return;
    if (val === 'Pagado' || val === 'Saldo Pasado') {
      setPendingStatus(val);
    } else {
      setFormData({...formData, estado: val});
      setIsDirty(true);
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
                <input type="text" value={providerSearch} disabled={isLocked} onChange={(e) => { setProviderSearch(e.target.value); setShowProviderResults(true); }} onFocus={() => !isLocked && setShowProviderResults(true)} placeholder="Buscar proveedor..." className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-xl font-black text-xs outline-none" />
              </div>
              {showProviderResults && !isLocked && (
                <div className="absolute left-0 right-0 top-full mt-1 z-[150] bg-white rounded-xl shadow-2xl border border-slate-100 max-h-[200px] overflow-y-auto scrollbar-hide">
                  {filteredProviders.map((p: any) => (<button key={p.id} onClick={() => selectProvider(p)} className="w-full text-left p-4 hover:bg-emerald-50 border-b border-slate-50 flex flex-col gap-1"><span className="text-[11px] font-black uppercase text-slate-700">{p.razon_social}</span><span className="text-[9px] font-bold text-slate-400 uppercase">{p.localidad || 'S/D'}</span></button>))}
                </div>
              )}
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Fecha de Compra</label>
              <input type="date" value={formData.fecha} onChange={e => { setFormData({...formData, fecha: e.target.value}); setIsDirty(true); }} disabled={isLocked} className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl font-black text-xs" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Estado del Pago</label>
              <select value={formData.estado} onChange={e => handleStatusChange(e.target.value)} disabled={isLocked} className="w-full px-4 py-3 bg-white border-2 border-emerald-100 rounded-xl font-black text-xs outline-none">
                <option value="A Pagar">A Pagar</option>
                <option value="Parcial">Parcial</option>
                <option value="Pagado">Pagado</option>
                <option value="Saldo Pasado">Saldo Pasado</option>
              </select>
            </div>
          </div>

          <div className="bg-[#417646] p-6 rounded-[2.5rem] shadow-xl space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-6 relative" ref={articleSearchRef}>
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input 
                    type="text" 
                    value={articleSearch} 
                    disabled={isLocked} 
                    onChange={(e) => { setArticleSearch(e.target.value); setShowArticleResults(true); }} 
                    onFocus={() => !isLocked && setShowArticleResults(true)} 
                    placeholder="ESCRIBA PARA BUSCAR PRODUCTO..." 
                    className="w-full pl-11 pr-4 py-4 bg-white rounded-xl font-black text-xs outline-none shadow-inner" 
                  />
                </div>
                {showArticleResults && !isLocked && (
                  <div className="absolute left-0 right-0 top-full mt-2 z-[160] bg-white rounded-xl shadow-2xl border border-slate-100 max-h-[300px] overflow-y-auto scrollbar-hide">
                    <button onClick={() => selectArticle('manual')} className="w-full text-left p-4 bg-blue-50 hover:bg-blue-100 border-b border-slate-100 flex items-center gap-2">
                      <Plus size={14} className="text-blue-600" />
                      <span className="text-[11px] font-black uppercase text-blue-700">+ AGREGAR ITEM MANUAL</span>
                    </button>
                    {availableArticles.map((a: any) => (
                      <button key={a.id} onClick={() => selectArticle(a)} className="w-full text-left p-4 hover:bg-emerald-50 border-b border-slate-50 flex justify-between items-center group">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-[11px] font-black uppercase text-slate-700 group-hover:text-emerald-700 transition-colors">{a.descripcion}</span>
                          <span className="text-[8px] font-bold text-slate-400 uppercase">{a.categoria || 'S/C'}</span>
                        </div>
                        <span className="text-[10px] font-black text-emerald-600">$ {fN(Number(a.costo))}</span>
                      </button>
                    ))}
                    {availableArticles.length === 0 && articleSearch && (
                      <div className="p-6 text-center">
                        <p className="text-[10px] font-black text-slate-300 uppercase italic">No se encontraron productos</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="md:col-span-6 flex gap-2">
                <button onClick={handleAddItem} disabled={!selectedArtId || isLocked} className="flex-1 py-4 bg-slate-900 text-emerald-400 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-xl active:scale-95 transition-all">Añadir a lista</button>
                <button onClick={handleManualSort} className="px-6 py-4 bg-white text-slate-800 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-xl active:scale-95 transition-all flex items-center gap-2 border-2 border-slate-200"><ListFilter size={16} />Ordenar</button>
              </div>
            </div>

            {selectedArtId && (
              <div className="grid grid-cols-3 gap-3 pt-4 border-t border-white/10 animate-m3-sheet">
                 <div className="space-y-1.5">
                    <label className="text-[8px] font-black text-white/50 uppercase tracking-widest block text-center">Bultos</label>
                    <input type="text" value={preSelection.bultos} onChange={e => handlePreSelectionChange('bultos', e.target.value)} className="w-full py-3 bg-white/10 border border-white/20 rounded-xl font-black text-center text-white text-xs outline-none focus:bg-white focus:text-slate-900 transition-all" />
                 </div>
                 <div className="space-y-1.5">
                    <label className="text-[8px] font-black text-white/50 uppercase tracking-widest block text-center">Unidades</label>
                    <input type="number" value={preSelection.qty} onChange={e => handlePreSelectionChange('qty', e.target.value)} className="w-full py-3 bg-white/10 border border-white/20 rounded-xl font-black text-center text-white text-xs outline-none focus:bg-white focus:text-slate-900 transition-all" />
                 </div>
                 <div className="space-y-1.5">
                    <label className="text-[8px] font-black text-white/50 uppercase tracking-widest block text-center">Costo Unit.</label>
                    <input type="number" step="0.01" value={preSelection.cost} onChange={e => handlePreSelectionChange('cost', e.target.value)} className="w-full py-3 bg-white/10 border border-white/20 rounded-xl font-black text-center text-white text-xs outline-none focus:bg-white focus:text-slate-900 transition-all" />
                 </div>
              </div>
            )}
          </div>

          <div className="space-y-2 pb-32">
            {items.map((it, idx) => (
              <div key={it.articleId || idx} draggable={!isLocked} onDragStart={() => handleDragStart(idx)} onDragOver={(e) => handleDragOver(e, idx)} onDragEnd={handleDragEnd} className={`bg-white p-3 lg:px-6 lg:py-2 rounded-2xl shadow-sm border flex flex-col lg:flex-row items-center gap-3 transition-all ${draggedIndex === idx ? 'opacity-30 scale-95 border-emerald-500' : 'border-black/5 hover:border-emerald-200'} ${Number(it.cantidad) < 0 ? 'bg-rose-50 border-rose-100' : ''}`}>
                <div className="flex flex-1 items-center gap-3 min-w-0 w-full">
                    <GripVertical size={20} className="text-slate-300 cursor-grab shrink-0" />
                    <div className="flex items-center gap-2 flex-1">
                      {Number(it.cantidad) < 0 && <AlertTriangle size={14} className="text-rose-500 shrink-0" />}
                      <textarea value={it.descripcion} onChange={e => updateItem(idx, 'descripcion', e.target.value)} disabled={isLocked} rows={1} className="w-full font-black text-xs lg:text-sm uppercase bg-transparent outline-none text-slate-800 resize-none py-1" />
                    </div>
                </div>
                <div className="flex flex-wrap lg:flex-nowrap items-center justify-between lg:justify-end gap-2 lg:gap-4 w-full lg:w-auto shrink-0">
                    <div className="flex items-center gap-1 w-[48%] lg:w-16"><span className="lg:hidden text-[8px] font-black text-slate-400 uppercase">Bult:</span><input type="text" value={it.bultos} onChange={e => updateItem(idx, 'bultos', e.target.value)} disabled={isLocked} className={`w-full text-center font-black text-xs bg-slate-50 lg:bg-transparent p-1.5 lg:p-0 rounded-md outline-none ${Number(it.bultos) < 0 ? 'text-rose-600' : ''}`} /></div>
                    <div className="flex items-center gap-1 w-[48%] lg:w-16"><span className="lg:hidden text-[8px] font-black text-slate-400 uppercase">Unid:</span><input type="text" value={it.cantidad} onChange={e => updateItem(idx, 'cantidad', e.target.value)} disabled={isLocked} className={`w-full text-center font-black text-xs bg-slate-50 lg:bg-transparent p-1.5 lg:p-0 rounded-md outline-none ${Number(it.cantidad) < 0 ? 'text-rose-600' : ''}`} /></div>
                    <div className="flex items-center gap-1 w-[48%] lg:w-24"><span className="lg:hidden text-[8px] font-black text-slate-400 uppercase">Costo:</span><input type="number" value={it.costo_unitario} onChange={e => updateItem(idx, 'costo_unitario', e.target.value)} disabled={isLocked} className="w-full text-center font-black text-xs bg-slate-50 lg:bg-transparent p-1.5 lg:p-0 rounded-md outline-none" /></div>
                    <div className="w-[48%] lg:w-28 text-right pr-2"><p className={`font-black text-xs lg:text-sm ${Number(it.total_costo) < 0 ? 'text-rose-700' : 'text-emerald-700'}`}>$ {fN(Number(it.total_costo))}</p></div>
                    <button onClick={() => { setItems(items.filter((_, i) => i !== idx)); setIsDirty(true); }} disabled={isLocked} className="p-2 text-rose-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all shrink-0"><Trash2 size={16} /></button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <footer className="shrink-0 px-6 py-6 bg-white border-t flex flex-col md:flex-row items-center justify-between gap-6 shadow-2xl z-[110]">
            <div className={`px-8 py-4 rounded-[2rem] border w-full md:w-auto text-center flex flex-col items-center ${formData.total < 0 ? 'bg-rose-50 border-rose-100' : 'bg-emerald-50 border-emerald-100'}`}>
              <span className={`text-[10px] font-black uppercase tracking-widest mb-1 ${formData.total < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>Monto Total de Operación</span>
              <h3 className={`text-2xl font-black tracking-tighter ${formData.total < 0 ? 'text-rose-700' : 'text-slate-900'}`}>$ {fN(formData.total)}</h3>
            </div>
            {!isLocked && (
              <button onClick={() => handleLocalSave()} disabled={isSaving || items.length === 0 || (!isDirty && !isLocked)} className="w-full md:w-auto px-16 py-6 bg-slate-900 text-emerald-400 rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-4 shadow-2xl active:scale-95 transition-all">
                {isSaving ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />} Guardar Pedido
              </button>
            )}
        </footer>
      </div>

      {pendingStatus && (
        <div className="fixed inset-0 z-[10000] bg-black/60 backdrop-blur-md flex items-center justify-center p-4 animate-m3-sheet">
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-lg overflow-hidden border-4 border-emerald-600">
            <div className="p-10 flex flex-col items-center text-center">
              <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-[2rem] flex items-center justify-center mb-6 shadow-xl border-2 border-emerald-100">
                {pendingStatus === 'Pagado' ? <DollarSign size={40} /> : <AlertTriangle size={40} />}
              </div>
              <h3 className="text-xl font-black text-emerald-700 uppercase tracking-tighter mb-4">¿Confirmar Estado {pendingStatus}?</h3>
              <p className="text-slate-600 font-bold mb-10 leading-relaxed text-sm uppercase">
                DESEA CAMBIAR EL ESTADO DE ESTE PEDIDO A {pendingStatus.toUpperCase()} POR UN VALOR DE $ {fN(formData.total)}. AL CONFIRMAR, SE GUARDARÁ COMO FINALIZADA.
              </p>
              <div className="flex gap-4 w-full">
                <button 
                  onClick={() => { const status = pendingStatus; setPendingStatus(null); handleLocalSave(status); }} 
                  className="flex-1 py-4 bg-emerald-600 text-white font-black rounded-2xl hover:bg-emerald-700 transition-all shadow-xl active:scale-95 uppercase text-xs tracking-widest flex items-center justify-center gap-2"
                >
                  <CheckCircle2 size={16} />
                  ACEPTAR
                </button>
                <button 
                  onClick={() => setPendingStatus(null)} 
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

export default SupplierOrderForm;