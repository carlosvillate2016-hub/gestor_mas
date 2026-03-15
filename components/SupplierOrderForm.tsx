import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { 
  X, Trash2, CheckCircle2, ShoppingCart, 
  Plus, ChevronDown, Save, Box, Loader2, AlertCircle,
  Search, RefreshCw, MapPin, Calendar, ChevronRight, Package, DollarSign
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
  const artMap = useMemo(() => new Map<string, any>((articles || []).map((a: any) => [String(a.id), a])), [articles]);

  const filteredProviders = useMemo(() => {
    let result = Array.isArray(providers) ? [...providers] : [];
    if (providerSearch) {
      const term = providerSearch.toLowerCase();
      result = result.filter((p: any) => 
        (p.razon_social || "").toLowerCase().includes(term) || 
        (p.direccion || "").toLowerCase().includes(term)
      );
    }
    return result.sort((a, b) => (a.razon_social || "").localeCompare(b.razon_social || "", 'es')).slice(0, 30);
  }, [providers, providerSearch]);

  const availableArticles = useMemo(() => {
    let list = Array.isArray(articles) ? [...articles] : [];
    if (formData.proveedor) {
      const provNorm = formData.proveedor.trim().toUpperCase();
      list = list.filter((a: any) => (a.proveedor || "").trim().toUpperCase() === provNorm);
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
      newItem = { articleId: null, descripcion: 'NUEVO ÍTEM MANUAL...', cantidad: 1, bultos: 0, costo_unitario: 0, total_costo: 0, categoria: 'MANUAL' };
    } else {
      const art = artMap.get(selectedArtId);
      if (!art) return;
      const ub = Number(art.unidad_bulto || 1);
      newItem = { articleId: art.id, descripcion: art.descripcion, cantidad: ub, bultos: 1, costo_unitario: Number(art.costo || 0), total_costo: Math.round(ub * Number(art.costo || 0) * 100) / 100, categoria: art.categoria || 'S/C' };
    }
    setItems(prev => [...prev, newItem]);
    setSelectedArtId('');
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
    <div className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-md flex items-center justify-center p-0 lg:p-4 animate-m3-sheet">
      <div className="w-full h-full lg:max-w-6xl lg:max-h-[92vh] bg-[#FAF3E1] lg:rounded-[3rem] shadow-2xl overflow-hidden flex flex-col relative border border-white/20">
        
        <header className="px-6 py-4 flex justify-between items-center bg-slate-900 text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-600 rounded-xl"><ShoppingCart size={18} /></div>
            <h2 className="text-[10px] font-black uppercase tracking-widest leading-none">Abastecimiento</h2>
          </div>
          <button onClick={onCancel} className="p-2 hover:bg-white/10 rounded-full transition-colors"><X size={24}/></button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 lg:p-10 space-y-6 scrollbar-hide bg-[#FAF3E1]/30">
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 bg-white/60 p-6 rounded-[2.5rem] border border-black/5">
            <div className="relative" ref={providerSearchRef}>
              <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Proveedor</label>
              <input type="text" value={providerSearch} disabled={isLocked} onChange={(e) => { setProviderSearch(e.target.value); setShowProviderResults(true); }} onFocus={() => setShowProviderResults(true)} className="w-full px-4 py-3 bg-white border-2 border-transparent focus:border-emerald-500 rounded-xl font-black text-xs outline-none shadow-sm" />
              {showProviderResults && !isLocked && (
                <div className="absolute left-0 right-0 top-full mt-1 z-[150] bg-white rounded-xl shadow-2xl border border-black/5 max-h-[200px] overflow-y-auto">
                  {filteredProviders.map((p: any) => (
                    <button key={p.id} onClick={() => selectProvider(p)} className="w-full text-left p-3 hover:bg-emerald-50 border-b border-slate-50 text-[10px] font-black uppercase">{p.razon_social}</button>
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
              <select value={formData.estado} onChange={e => setFormData({...formData, estado: e.target.value})} disabled={isLocked} className="w-full px-4 py-3 bg-white border-2 border-emerald-100 rounded-xl font-black text-xs outline-none">
                <option value="A Pagar">A Pagar</option>
                <option value="Parcial">Parcial</option>
                <option value="Pagado">Pagado</option>
              </select>
            </div>
          </div>

          <div className="bg-[#417646] p-6 rounded-[2.5rem] shadow-xl space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-3">
                <select value={selectedArtId} onChange={e => setSelectedArtId(e.target.value)} className="w-full px-4 py-4 bg-white rounded-xl font-black text-xs outline-none appearance-none">
                  <option value="">-- SELECCIONAR PRODUCTO --</option>
                  <option value="manual_blank">+ AGREGAR ITEM MANUAL</option>
                  {availableArticles.map((a: any) => <option key={a.id} value={a.id}>{a.descripcion}</option>)}
                </select>
              </div>
              <button onClick={handleAddItem} disabled={!selectedArtId} className="w-full py-4 bg-slate-900 text-emerald-400 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-xl active:scale-95 transition-all">Añadir</button>
            </div>
          </div>

          <div className="space-y-3 pb-32">
            {items.map((it, idx) => (
              <div key={idx} className="bg-white p-5 rounded-[2rem] shadow-sm border border-black/5 group hover:border-emerald-200 transition-all">
                <div className="flex flex-col lg:flex-row justify-between items-center gap-6">
                  <div className="flex-1 w-full lg:w-auto">
                    <span className="text-[7px] font-black uppercase text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded mb-1 inline-block">{it.categoria || 'S/C'}</span>
                    <input value={it.descripcion} onChange={e => updateItem(idx, 'descripcion', e.target.value)} disabled={isLocked} className="w-full font-black text-xs uppercase outline-none bg-transparent text-slate-800" />
                  </div>
                  <div className="grid grid-cols-4 gap-3 w-full lg:w-[450px]">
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
                      <p className="text-[6px] font-black uppercase text-emerald-600">Total</p>
                      <p className="font-black text-[10px] text-emerald-700 tracking-tighter">$ {Number(it.total_costo).toLocaleString()}</p>
                    </div>
                  </div>
                  <button onClick={() => setItems(items.filter((_, i) => i !== idx))} disabled={isLocked} className="p-2 text-rose-300 hover:text-rose-500 transition-all lg:opacity-0 group-hover:opacity-100"><Trash2 size={18} /></button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <footer className="shrink-0 px-6 py-6 bg-white border-t flex items-center justify-between shadow-2xl">
            <div className="bg-emerald-50 px-6 py-3 rounded-2xl border border-emerald-100">
                <span className="text-[7px] font-black text-emerald-600 uppercase tracking-widest mb-0.5 block">Total Operación</span>
                <h3 className="text-xl font-black text-slate-900 tracking-tighter">$ {Number(formData.total).toLocaleString()}</h3>
            </div>
            <div className="flex gap-2">
               <button onClick={onCancel} className="px-6 py-4 bg-slate-100 text-slate-500 rounded-xl font-black text-[10px] uppercase tracking-widest">Cerrar</button>
               {!isLocked && (
                 <button onClick={handleLocalSave} disabled={isSaving} className="px-8 py-4 bg-slate-900 text-emerald-400 rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center gap-2">
                     {isSaving ? <Loader2 className="animate-spin" size={14} /> : <Save size={14} />} Guardar Pedido
                 </button>
               )}
            </div>
        </footer>
      </div>
    </div>
  );
};

export default SupplierOrderForm;