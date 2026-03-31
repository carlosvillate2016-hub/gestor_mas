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

// JERARQUÍA DE CATEGORÍAS SOLICITADA
const CATEGORY_ORDER = [
  'CAMISETAS', 'CAMISETAS CIUDAD', 'BOLSA TELA', 'BANDAS ELASTICAS', 
  'ARRANQUES CHICOS', 'ARRANQUES GRUESOS', 'ARRANQUES FINOS', 'PAPELES', 
  'LAMINAS', 'FILM PVC', 'ETIQUETA BALANZA', 'TICKET', 'RESIDUOS', 
  'CONSORCIO', 'FREEZER Y HORNO', 'ROLLOS OGAREÑOS', 'EXPANDIDO', 
  'ETIQUETA DE MOTEX', 'CINTAS', 'DESCARTABLE', 'GUANTES', 
  'POLIPROPILENO', 'RESMAS'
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

  const sortItems = useCallback((list: any[]) => {
    return [...list].sort((a, b) => {
      const descA = String(a.descripcion || '').toUpperCase();
      const descB = String(b.descripcion || '').toUpperCase();
      const catA = String(a.categoria || 'S/C').toUpperCase();
      const catB = String(b.categoria || 'S/C').toUpperCase();
      const cantA = Number(a.cantidad || 0);
      const cantB = Number(b.cantidad || 0);

      // Función para determinar el grupo de prioridad
      const getGroup = (desc: string, cat: string, cant: number) => {
        // 1. Cabecera: SALDO, ANTERIOR
        if (desc.includes('SALDO') || desc.includes('ANTERIOR')) return 0;
        
        // 5. Final: Negativos (Solo si no es saldo/anterior/entrega/etc)
        // Pero el usuario pidió: Entrega/Transf -> Devolución -> Negativos.
        // Así que primero revisamos las palabras clave del final.
        
        if (desc.includes('ENTREGA') || desc.includes('TRANSFERENCIA')) return 2;
        if (desc.includes('DEVOLUCION')) return 3;
        if (cant < 0) return 4;

        // 2. Grupo Principal: Jerarquía de categorías
        return 1;
      };

      const groupA = getGroup(descA, catA, cantA);
      const groupB = getGroup(descB, catB, cantB);

      if (groupA !== groupB) return groupA - groupB;

      // Si están en el mismo grupo, aplicamos lógica interna
      if (groupA === 1) {
        // Orden por jerarquía de CATEGORY_ORDER
        const idxA = CATEGORY_ORDER.indexOf(catA);
        const idxB = CATEGORY_ORDER.indexOf(catB);
        
        const sortValA = idxA === -1 ? 999 : idxA;
        const sortValB = idxB === -1 ? 999 : idxB;

        if (sortValA !== sortValB) return sortValA - sortValB;
        return descA.localeCompare(descB);
      }

      // Para los demás grupos (0, 2, 3, 4), orden alfabético por descripción
      return descA.localeCompare(descB);
    });
  }, []);

  const handleManualSort = () => {
    setItems(prev => sortItems(prev));
    addToast("Lista organizada según jerarquía");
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
        const cantidadCorrecta = Number(it.cantidad || 0);

        return {
          ...it,
          articleId: it.articleId || it.id || null,
          costo_unitario: costoCorrecto,
          total_costo: Math.round(cantidadCorrecta * costoCorrecto * 100) / 100,
          cantidad: cantidadCorrecta,
          bultos: (it.bultos === 0 || it.bultos === '0') ? '0' : (it.bultos || ''),
          categoria: it.categoria || art?.categoria || 'S/C',
          isManual: it.isManual || false
        };
      });
      
      setItems(sortItems(mapped));
      setIsDirty(false);
    }
  }, [initialData, articles, sortItems]);

  useEffect(() => {
    const newTotal = items.reduce((acc, it) => acc + (Number(it.total_costo) || 0), 0);
    setFormData(prev => ({ ...prev, total: Math.round(newTotal * 100) / 100 }));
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
    
    let existingIdx = -1;
    let newItem: any = null;

    if (selectedArtId === 'manual_blank') {
      newItem = { articleId: null, descripcion: 'NUEVO ÍTEM MANUAL...', cantidad: 1, bultos: 1, costo_unitario: 0, total_costo: 0, categoria: 'MANUAL', isManual: true };
    } else {
      const art = artMap.get(selectedArtId);
      if (!art) return;
      
      existingIdx = items.findIndex(it => String(it.articleId) === String(selectedArtId));

      if (existingIdx === -1) {
        const ub = Number(art.unidad_bulto || 1);
        const cost = Number(art.costo || 0);
        newItem = { 
          articleId: art.id, 
          descripcion: art.descripcion, 
          cantidad: ub, 
          bultos: 1, 
          costo_unitario: cost, 
          total_costo: Math.round(ub * cost * 100) / 100, 
          categoria: (art.categoria || 'S/C').toUpperCase(), 
          isManual: true 
        };
      }
    }

    if (existingIdx > -1) {
      const newItems = [...items];
      const it = { ...newItems[existingIdx] };
      const art = it.articleId ? artMap.get(String(it.articleId)) : null;
      const ub = Number(art?.unidad_bulto || 1);
      
      it.cantidad = Number(it.cantidad) + ub;
      const curB = (it.bultos === '' || it.bultos === '0') ? 0 : Number(it.bultos);
      it.bultos = curB + 1;
      it.total_costo = Math.round(it.cantidad * Number(it.costo_unitario) * 100) / 100;
      
      newItems[existingIdx] = it;
      setItems(sortItems(newItems));
      addToast("Cantidad sumada a ítem existente");
    } else if (newItem) {
      setItems(prev => sortItems([...prev, newItem]));
    }
    
    setSelectedArtId('');
    setIsDirty(true);
  };

  const updateItem = (index: number, field: string, value: any) => {
    if (isLocked) return;
    const newItems = [...items];
    const it = { ...newItems[index] };
    
    it.isManual = true;

    if (field === 'descripcion') { 
      it.descripcion = value; 
    } else {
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

  const handleStatusChange = (val: string) => {
    if (val === 'Saldo Acumulado') setShowSaldoModal(true);
    else if (val === 'Pagado') setShowPagadoModal(true);
    else {
        setFormData({...formData, estado: val});
        setIsDirty(true);
    }
  };

  const handleLocalSave = async () => {
    if (!formData.proveedor) { addToast("Debe seleccionar un proveedor", "error"); return; }
    if (items.length === 0) { addToast("Añada productos a la lista", "error"); return; }
    setIsSaving(true);
    try {
        await onSave({ ...formData, items, total: formData.total });
        onCancel();
    } catch (e) { console.error(e); setIsSaving(false); }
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
                <div className="absolute left-0 right-0 top-full mt-1 z-[150] bg-white rounded-xl shadow-2xl border border-slate-100 max-h-[200px] overflow-y-auto scrollbar-hide">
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
              <div className="md:col-span-6">
                <select value={selectedArtId} onChange={e => setSelectedArtId(e.target.value)} disabled={isLocked} className="w-full px-4 py-4 bg-white rounded-xl font-black text-xs outline-none appearance-none shadow-inner">
                  <option value="">-- SELECCIONAR PRODUCTO --</option>
                  <option value="manual_blank">+ AGREGAR ITEM MANUAL</option>
                  {availableArticles.map((a: any) => <option key={a.id} value={a.id}>{a.descripcion}</option>)}
                </select>
              </div>
              <div className="md:col-span-6 flex gap-2">
                <button onClick={handleAddItem} disabled={!selectedArtId || isLocked} className="flex-1 py-4 bg-slate-900 text-emerald-400 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-xl active:scale-95 transition-all">Añadir a lista</button>
                <button onClick={handleManualSort} className="px-6 py-4 bg-white text-slate-800 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-xl active:scale-95 transition-all flex items-center gap-2 border-2 border-slate-200">
                  <ListFilter size={16} />
                  Ordenar
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-2 pb-32">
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
                          className="w-full font-black text-xs lg:text-sm uppercase bg-transparent outline-none text-slate-800 resize-none py-1 block" 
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
            <div className="bg-emerald-50 px-8 py-4 rounded-[2rem] border border-emerald-100 w-full md:w-auto text-center flex flex-col items-center">
              <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-1 block">Monto Total de Operación</span>
              <h3 className="text-2xl font-black text-slate-900 tracking-tighter">$ {fN(formData.total)}</h3>
            </div>
            {!isLocked && (
              <button onClick={handleLocalSave} disabled={isSaving || items.length === 0 || !isDirty} className="w-full md:w-auto px-16 py-6 bg-slate-900 text-emerald-400 rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-4 shadow-2xl active:scale-95 transition-all disabled:opacity-30">
                {isSaving ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />} Guardar Pedido
              </button>
            )}
        </footer>
      </div>
    </div>
  );
};

export default SupplierOrderForm;