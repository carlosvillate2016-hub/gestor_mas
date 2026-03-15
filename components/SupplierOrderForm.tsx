import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { 
  X, Trash2, CheckCircle2, ShoppingCart, 
  Plus, ChevronDown, Save, Box, Loader2, AlertCircle,
  ChevronUp, ChevronDown as ChevronDownIcon, Edit2, Search, RefreshCw, Layers, Lock, Copy, AlertTriangle, MapPin, GripVertical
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
  const [showPagadoModal, setShowPagadoModal] = useState(false);
  
  const [providerSearch, setProviderSearch] = useState('');
  const [showProviderResults, setShowProviderResults] = useState(false);
  const providerSearchRef = useRef<HTMLDivElement>(null);

  const isLocked = useMemo(() => ['Pagado'].includes(formData.estado), [formData.estado]);

  const artMap = useMemo(() => new Map<string, any>(articles.map((a: any) => [String(a.id), a])), [articles]);

  const filteredProviders = useMemo(() => {
    let result = [...providers];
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
    let list = [...articles];
    if (formData.proveedor) {
      const provNorm = formData.proveedor.trim().toUpperCase();
      list = articles.filter((a: any) => 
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
      if (field === 'cantidad') it.bultos = (numVal % ub === 0) ? numVal / ub : (numVal / ub).toFixed(1);
      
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

  const handleLocalSave = async (forcePagado = false) => {
    if (!formData.proveedor || isSaving || isLocked) return;
    if (items.length === 0) { alert("Añada productos."); return; }
    
    setIsSaving(true);
    try {
      const updatedFormData = { ...formData, estado: forcePagado ? 'Pagado' : formData.estado };
      await onSave({ ...updatedFormData, items, total: formData.total });
      onCancel();
    } catch (e) { console.error(e); } finally { setIsSaving(false); }
  };

  const formatCurrency = (val: number) => {
    return val.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm flex items-center justify-center p-0 lg:p-4 animate-m3-sheet">
      <div className="w-full h-full lg:max-w-7xl lg:max-h-[92vh] bg-[#FAF3E1] lg:rounded-[3rem] shadow-2xl overflow-hidden flex flex-col relative border border-white/20">
        <header className="px-6 py-4 lg:px-8 lg:py-5 flex justify-between items-center bg-slate-800 text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-600 rounded-xl"><ShoppingCart size={18} /></div>
            <h2 className="text-[11px] lg:text-sm font-black uppercase tracking-widest leading-none">Abastecimiento</h2>
          </div>
          <button onClick={onCancel} className="p-2 hover:bg-white/10 rounded-full transition-colors"><X size={24}/></button>
        </header>

        <div className="flex-1 overflow-y-auto p-3 lg:p-8 space-y-3 lg:space-y-6 bg-[#FAF3E1]/50 scrollbar-hide">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 bg-white/40 p-4 rounded-2xl border border-black/5">
            <div className="relative" ref={providerSearchRef}>
              <label className="text-[7px] lg:text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1 block">Proveedor</label>
              <input 
                type="text" 
                value={providerSearch}
                disabled={isLocked || !!initialData}
                onChange={(e) => { setProviderSearch(e.target.value); setShowProviderResults(true); }}
                onFocus={() => setShowProviderResults(true)}
                className="w-full px-4 py-2.5 bg-white border-2 border-transparent focus:border-emerald-500 rounded-xl font-black text-xs outline-none disabled:bg-slate-100 disabled:text-slate-500"
              />
              {showProviderResults && !isLocked && !initialData && (
                <div className="absolute left-0 right-0 top-full mt-2 z-[150] bg-white rounded-xl shadow-2xl border border-black/5 max-h-[200px] overflow-y-auto">
                  {filteredProviders.map((p: any) => (
                    <button key={p.id} onClick={() => selectProvider(p)} className="w-full text-left p-3 hover:bg-emerald-50 border-b border-slate-50 text-xs font-black uppercase">
                      {p.razon_social}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div>
              <label className="text-[7px] lg:text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1 block">Fecha</label>
              <input type="date" value={formData.fecha} disabled className="w-full px-4 py-2.5 bg-slate-100 rounded-xl font-black text-xs" />
            </div>
            <div>
              <label className="text-[7px] lg:text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1 block">Estado</label>
              <select 
                value={formData.estado} 
                onChange={e => {
                  if (e.target.value === 'Pagado') { setShowPagadoModal(true); }
                  else { setFormData({...formData, estado: e.target.value}); }
                }} 
                disabled={isLocked} 
                className="w-full px-4 py-2.5 bg-white border-2 border-emerald-100 rounded-xl font-black text-xs"
              >
                <option value="A Pagar">A Pagar</option>
                <option value="Pago Parcial">Pago Parcial</option>
                <option value="Pagado">Pagado</option>
              </select>
            </div>
          </div>

          <div className="bg-[#417646] p-4 rounded-2xl shadow-lg space-y-4">
            <select value={selectedArtId} onChange={e => setSelectedArtId(e.target.value)} className="w-full px-4 py-3 bg-white rounded-xl font-black text-xs outline-none appearance-none">
              <option value="">AGREGAR PRODUCTO...</option>
              <option value="manual_blank">+ CARGA MANUAL</option>
              {availableArticles.map((a: any) => <option key={a.id} value={a.id}>{a.descripcion}</option>)}
            </select>
            <button onClick={handleAddItem} disabled={!selectedArtId} className="w-full py-3 bg-slate-900 text-emerald-400 rounded-xl font-black text-xs uppercase tracking-widest">AÑADIR A LISTA</button>
          </div>

          <div className="space-y-2 pb-20">
            {items.map((it, idx) => (
              <div 
                key={idx} 
                draggable={!isLocked}
                onDragStart={(e) => e.dataTransfer.setData("idx", idx.toString())}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  const fromIdx = parseInt(e.dataTransfer.getData("idx"));
                  const newItems = [...items];
                  const item = newItems.splice(fromIdx, 1)[0];
                  newItems.splice(idx, 0, item);
                  setItems(newItems);
                }}
                className="bg-white p-4 rounded-2xl shadow-sm border border-black/5 flex flex-col lg:flex-row items-center gap-4 group cursor-grab active:cursor-grabbing"
              >
                <div className="flex items-center gap-3 w-full lg:w-auto">
                    <GripVertical size={18} className="text-slate-200" />
                    <input 
                      value={it.descripcion} 
                      onChange={e => updateItem(idx, 'descripcion', e.target.value)} 
                      disabled={isLocked} 
                      className="flex-1 font-black text-xs uppercase outline-none bg-transparent" 
                      placeholder="DESCRIPCIÓN"
                    />
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 w-full flex-1">
                  <div className="bg-slate-50 p-2 rounded-xl text-center">
                    <p className="text-[7px] font-black uppercase text-slate-400">Bultos</p>
                    <input type="number" value={it.bultos} onChange={e => updateItem(idx, 'bultos', e.target.value)} disabled={isLocked} className="w-full text-center font-black text-xs bg-transparent outline-none" />
                  </div>
                  <div className="bg-slate-50 p-2 rounded-xl text-center">
                    <p className="text-[7px] font-black uppercase text-slate-400">Unidades</p>
                    <input type="number" value={it.cantidad} onChange={e => updateItem(idx, 'cantidad', e.target.value)} disabled={isLocked} className="w-full text-center font-black text-xs bg-transparent outline-none" />
                  </div>
                  <div className="bg-slate-50 p-2 rounded-xl text-center">
                    <p className="text-[7px] font-black uppercase text-slate-400">Costo Unit.</p>
                    <input type="number" value={it.costo_unitario} onChange={e => updateItem(idx, 'costo_unitario', e.target.value)} disabled={isLocked} className="w-full text-center font-black text-xs bg-transparent outline-none" />
                  </div>
                  <div className="bg-emerald-50 p-2 rounded-xl text-center flex flex-col justify-center">
                    <p className="text-[7px] font-black uppercase text-emerald-400">Total</p>
                    <p className="font-black text-xs text-emerald-700">$ {formatCurrency(it.total_costo)}</p>
                  </div>
                </div>

                <button onClick={() => setItems(items.filter((_, i) => i !== idx))} disabled={isLocked} className="p-2 text-rose-300 hover:text-rose-500 transition-colors">
                    <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>
        </div>

        <footer className="shrink-0 px-6 py-4 bg-white border-t flex flex-col lg:flex-row items-center justify-between gap-4 shadow-2xl z-[110]">
            <div>
                <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Monto Total de Operación</span>
                <h3 className="text-2xl font-black tracking-tighter text-slate-900">$ {formatCurrency(formData.total)}</h3>
            </div>
            <div className="flex gap-2 w-full lg:w-auto">
               <button onClick={onCancel} className="flex-1 py-4 bg-slate-100 text-slate-500 rounded-xl font-black text-xs uppercase tracking-widest">Cerrar</button>
               {!isLocked && (
                 <button onClick={() => handleLocalSave()} disabled={isSaving} className="flex-[2] py-4 bg-slate-900 text-emerald-400 rounded-xl font-black text-xs uppercase tracking-widest shadow-xl flex items-center justify-center gap-2">
                     {isSaving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />} 
                     Guardar Pedido
                 </button>
               )}
            </div>
        </footer>
      </div>

      {/* MODAL DE CONFIRMACIÓN DE PAGO */}
      {showPagadoModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-md px-4">
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden animate-m3-sheet border border-rose-100">
            <div className="p-10 flex flex-col items-center text-center">
              <div className="w-20 h-20 bg-rose-50 text-rose-600 rounded-[2rem] flex items-center justify-center mb-6 shadow-xl">
                <Trash2 size={40} />
              </div>
              <h3 className="text-xl font-black text-rose-600 uppercase tracking-tighter mb-4">Confirmar Pago</h3>
              <p className="text-slate-600 font-bold mb-10 leading-relaxed text-sm uppercase">
                ¿Desea cancelar la orden Nº <span className="text-rose-600">{formData.id || 'N/A'}</span> del proveedor <span className="text-rose-600">{formData.proveedor}</span>? 
                El importe a pagar es <span className="text-rose-600">$ {formatCurrency(formData.total)}</span>. Si acepta, quedará cancelada.
              </p>
              
              <div className="flex gap-4 w-full">
                <button
                  onClick={() => handleLocalSave(true)}
                  className="flex-1 px-4 py-4 bg-rose-600 text-white font-black rounded-2xl hover:bg-rose-700 transition-all shadow-xl active:scale-95 uppercase text-xs tracking-widest"
                >
                  PAGAR
                </button>
                <button
                  onClick={() => setShowPagadoModal(false)}
                  className="flex-1 px-4 py-4 bg-slate-100 text-slate-500 font-black rounded-2xl hover:bg-white transition-all active:scale-95 uppercase text-xs tracking-widest"
                >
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