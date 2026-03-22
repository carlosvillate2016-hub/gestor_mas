import React, { useState, useMemo, useEffect } from 'react';
import { 
  X, DollarSign, Percent, TrendingUp, Filter, 
  Package, Truck, Tag, CheckCircle2, AlertTriangle, Loader2, Settings2,
  CheckSquare, Square, Search as SearchIcon, ArrowRight, Save, Eye, MoveRight
} from 'lucide-react';

interface PriceUpdatePanelProps {
  onCancel: () => void;
  onApply: (params: any) => Promise<void>;
  articles: any[];
  providers: any[];
}

const PriceUpdatePanel: React.FC<PriceUpdatePanelProps> = ({ onCancel, onApply, articles, providers }) => {
  const [filters, setFilters] = useState({
    proveedor: '',
    categoria: '',
    search: ''
  });

  const [operation, setOperation] = useState({
    target: 'costo',
    method: 'porcentaje',
    value: '',
    type: 'aumento'
  });

  const [selectedArticleIds, setSelectedArticleIds] = useState<Set<string>>(new Set());
  const [isProcessing, setIsProcessing] = useState(false);

  const isFixedMode = operation.method === 'fijo';

  // Si entra en modo fijo, forzamos el target a costo automáticamente
  useEffect(() => {
    if (isFixedMode) {
      setOperation(prev => ({ ...prev, target: 'costo' }));
    }
  }, [isFixedMode]);

  const hasFiltersActive = useMemo(() => {
    return filters.proveedor !== '' || filters.categoria !== '' || filters.search.trim() !== '';
  }, [filters]);

  const categories = useMemo(() => {
    const filteredByProvider = filters.proveedor 
      ? articles.filter(a => a.proveedor === filters.proveedor)
      : articles;
    const cats = filteredByProvider.map(a => a.categoria).filter(Boolean);
    return Array.from(new Set(cats)).sort();
  }, [articles, filters.proveedor]);

  const candidateArticles = useMemo(() => {
    if (!hasFiltersActive) return [];
    return articles.filter(a => {
      const matchProv = !filters.proveedor || a.proveedor === filters.proveedor;
      const matchCat = !filters.categoria || a.categoria === filters.categoria;
      const matchSearch = !filters.search || a.descripcion.toLowerCase().includes(filters.search.toLowerCase());
      return matchProv && matchCat && matchSearch;
    });
  }, [articles, filters, hasFiltersActive]);

  useEffect(() => {
    if (hasFiltersActive) {
      setSelectedArticleIds(new Set(candidateArticles.map(a => String(a.id))));
    } else {
      setSelectedArticleIds(new Set());
    }
  }, [candidateArticles, hasFiltersActive]);

  const toggleArticleSelection = (id: string) => {
    setSelectedArticleIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAllVisible = () => {
    if (selectedArticleIds.size === candidateArticles.length) {
      setSelectedArticleIds(new Set());
    } else {
      setSelectedArticleIds(new Set(candidateArticles.map(a => String(a.id))));
    }
  };

  const getNewValues = (art: any) => {
    const val = Number(operation.value) || 0;
    let newCosto = Number(art.costo);
    let newVenta = Number(art.precio_venta);
    const margin = Number(art.porcentaje) || 0;

    if (operation.value === '') return { newCosto, newVenta };

    if (operation.method === 'porcentaje') {
      const factor = operation.type === 'aumento' ? (1 + val / 100) : (1 - val / 100);
      
      if (operation.target === 'costo') {
        newCosto = Number(art.costo) * factor;
        newVenta = newCosto * (1 + margin / 100);
      } else if (operation.target === 'precio_venta') {
        newVenta = Number(art.precio_venta) * factor;
      } else {
        newCosto = Number(art.costo) * factor;
        newVenta = Number(art.precio_venta) * factor;
      }
    } else {
      // REEMPLAZO FIJO: Solo Costo (según requerimiento)
      newCosto = val;
      // Recalcular venta con margen actual y REDONDEAR
      newVenta = Math.round(val * (1 + margin / 100));
    }

    return { newCosto, newVenta };
  };

  const handleApply = async () => {
    if (operation.value === '') {
      alert("Ingrese un valor para la actualización.");
      return;
    }
    if (selectedArticleIds.size === 0) {
      alert("Debe seleccionar al menos un artículo para modificar.");
      return;
    }
    const confirmMsg = `¿Confirmar actualización de ${selectedArticleIds.size} artículos?`;
    if (!confirm(confirmMsg)) return;

    setIsProcessing(true);
    try {
      await onApply({
        articleIds: Array.from(selectedArticleIds),
        ...operation,
        value: Number(operation.value)
      });
    } catch (e) {
      console.error(e);
    } finally {
      setIsProcessing(false);
    }
  };

  const fN = (v: number) => v.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const selectedItemsPreview = useMemo(() => {
    return articles.filter(a => selectedArticleIds.has(String(a.id)));
  }, [articles, selectedArticleIds]);

  return (
    <div className="fixed inset-0 z-[110] bg-black/60 backdrop-blur-md flex items-center justify-center p-0 lg:p-6 animate-m3-sheet">
      <div className="w-full h-full lg:max-w-6xl lg:h-[92vh] bg-[#FAF3E1] lg:rounded-[3rem] shadow-2xl overflow-hidden flex flex-col border border-white/20">
        
        <header className="px-6 py-5 bg-slate-900 text-white flex justify-between items-center shrink-0 shadow-lg">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-emerald-600 rounded-2xl shadow-lg shadow-emerald-500/20">
              <TrendingUp size={24} />
            </div>
            <div>
              <h2 className="text-sm lg:text-lg font-black uppercase tracking-widest leading-none">Actualización Masiva</h2>
              <p className="text-[8px] lg:text-[10px] font-bold text-emerald-400 uppercase tracking-widest mt-1">Gestión de Precios e Inflación</p>
            </div>
          </div>
          <button onClick={onCancel} className="p-3 bg-white/10 hover:bg-rose-500 rounded-2xl transition-all active:scale-90 group">
            <X size={24} className="group-hover:rotate-90 transition-transform" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 lg:p-10 space-y-10 scrollbar-hide bg-[#FAF3E1]/30">
          
          <section className="space-y-4">
            <div className="flex items-center gap-2 ml-2">
               <Filter size={14} className="text-slate-400" />
               <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">1. Segmentar Catálogo</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white/60 p-6 rounded-[2.5rem] border border-black/5 shadow-sm">
              <div className="space-y-1">
                <label className="text-[9px] font-black text-slate-500 uppercase ml-2">Proveedor</label>
                <div className="relative">
                  <Truck className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-600" size={16} />
                  <select 
                    value={filters.proveedor} 
                    onChange={e => setFilters({...filters, proveedor: e.target.value, categoria: ''})}
                    className="w-full pl-11 pr-4 py-3.5 bg-white border-2 border-transparent focus:border-emerald-500 rounded-2xl font-black text-xs outline-none shadow-sm appearance-none"
                  >
                    <option value="">TODOS LOS PROVEEDORES</option>
                    {providers.map(p => <option key={p.id} value={p.razon_social}>{p.razon_social}</option>)}
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-black text-slate-500 uppercase ml-2">Categoría</label>
                <div className="relative">
                  <Tag className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-600" size={16} />
                  <select 
                    value={filters.categoria} 
                    onChange={e => setFilters({...filters, categoria: e.target.value})}
                    className="w-full pl-11 pr-4 py-3.5 bg-white border-2 border-transparent focus:border-emerald-500 rounded-2xl font-black text-xs outline-none shadow-sm appearance-none"
                  >
                    <option value="">TODAS LAS CATEGORÍAS</option>
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-black text-slate-500 uppercase ml-2">Buscar</label>
                <div className="relative">
                  <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                  <input 
                    type="text" 
                    placeholder="Descripción..."
                    value={filters.search}
                    onChange={e => setFilters({...filters, search: e.target.value})}
                    className="w-full pl-11 pr-4 py-3.5 bg-white border-2 border-transparent focus:border-emerald-500 rounded-2xl font-black text-xs outline-none shadow-sm"
                  />
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-center justify-between px-2">
               <div className="flex items-center gap-2">
                  <Package size={14} className="text-slate-400" />
                  <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">2. Seleccionar Productos ({candidateArticles.length})</h3>
               </div>
               {hasFiltersActive && (
                 <button onClick={toggleAllVisible} className="text-[9px] font-black text-emerald-600 uppercase bg-emerald-50 px-4 py-2 rounded-full hover:bg-emerald-100 transition-colors">
                   {selectedArticleIds.size === candidateArticles.length ? 'Deseleccionar todos' : 'Seleccionar todos'}
                 </button>
               )}
            </div>
            
            <div className="bg-white rounded-[2.5rem] border border-black/5 overflow-hidden shadow-sm min-h-[150px] flex flex-col">
              {!hasFiltersActive ? (
                <div className="flex-1 flex flex-col items-center justify-center p-10 text-center opacity-30">
                   <Filter size={40} className="mb-3" />
                   <p className="text-[10px] font-black uppercase tracking-widest">Seleccione un filtro para listar productos</p>
                </div>
              ) : (
                <div className="max-h-[300px] overflow-y-auto scrollbar-hide">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 bg-slate-50 z-10">
                      <tr>
                        <th className="p-5 w-12"></th>
                        <th className="p-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Producto</th>
                        <th className="p-5 text-[9px] font-black text-slate-400 uppercase tracking-widest text-right">Costo</th>
                        <th className="p-5 text-[9px] font-black text-slate-400 uppercase tracking-widest text-right">Venta</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {candidateArticles.map(art => {
                        const isSelected = selectedArticleIds.has(String(art.id));
                        return (
                          <tr key={art.id} onClick={() => toggleArticleSelection(String(art.id))} className={`cursor-pointer transition-colors ${isSelected ? 'bg-emerald-50/30' : 'hover:bg-slate-50'}`}>
                            <td className="p-5 text-center">
                               {isSelected ? <CheckSquare size={20} className="text-emerald-600 mx-auto" /> : <Square size={20} className="text-slate-200 mx-auto" />}
                            </td>
                            <td className="p-5">
                               <p className="text-[11px] font-black text-slate-800 uppercase leading-tight">{art.descripcion}</p>
                               <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">{art.categoria || 'S/C'}</span>
                            </td>
                            <td className="p-5 text-right text-[11px] font-bold text-slate-400">$ {fN(Number(art.costo))}</td>
                            <td className="p-5 text-right text-[11px] font-bold text-slate-400">$ {fN(Number(art.precio_venta))}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-center gap-2 ml-2">
               <Settings2 size={14} className="text-slate-400" />
               <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">3. Configurar Ajuste</h3>
            </div>
            <div className="bg-emerald-700 p-6 lg:p-8 rounded-[3rem] text-white shadow-xl space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <label className="text-[9px] font-black uppercase tracking-widest text-emerald-200 ml-1">Valor a modificar</label>
                  <div className="grid grid-cols-3 gap-2">
                    {/* BOTÓN COSTO: Siempre visible */}
                    <button onClick={() => setOperation({...operation, target: 'costo'})} className={`py-3 rounded-xl text-[10px] font-black uppercase transition-all border-2 ${operation.target === 'costo' ? 'bg-white text-emerald-700 border-white shadow-lg scale-105' : 'bg-emerald-800/50 text-emerald-100 border-emerald-600/30'}`}>Costo</button>
                    
                    {/* BOTONES VENTA Y AMBOS: Solo visibles en modo Porcentaje */}
                    {!isFixedMode && (
                      <>
                        <button onClick={() => setOperation({...operation, target: 'precio_venta'})} className={`py-3 rounded-xl text-[10px] font-black uppercase transition-all border-2 ${operation.target === 'precio_venta' ? 'bg-white text-emerald-700 border-white shadow-lg scale-105' : 'bg-emerald-800/50 text-emerald-100 border-emerald-600/30'}`}>Venta</button>
                        <button onClick={() => setOperation({...operation, target: 'ambos'})} className={`py-3 rounded-xl text-[10px] font-black uppercase transition-all border-2 ${operation.target === 'ambos' ? 'bg-white text-emerald-700 border-white shadow-lg scale-105' : 'bg-emerald-800/50 text-emerald-100 border-emerald-600/30'}`}>Ambos</button>
                      </>
                    )}
                  </div>
                </div>
                <div className="space-y-3">
                  <label className="text-[9px] font-black uppercase tracking-widest text-emerald-200 ml-1">Modalidad</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button onClick={() => setOperation({...operation, method: 'porcentaje'})} className={`py-3 rounded-xl text-[10px] font-black uppercase flex items-center justify-center gap-2 transition-all border-2 ${operation.method === 'porcentaje' ? 'bg-white text-emerald-700 border-white shadow-lg scale-105' : 'bg-emerald-800/50 text-emerald-100 border-emerald-600/30'}`}><Percent size={14} /> Porcentaje</button>
                    <button onClick={() => setOperation({...operation, method: 'fijo'})} className={`py-3 rounded-xl text-[10px] font-black uppercase flex items-center justify-center gap-2 transition-all border-2 ${operation.method === 'fijo' ? 'bg-white text-emerald-700 border-white shadow-lg scale-105' : 'bg-emerald-800/50 text-emerald-100 border-emerald-600/30'}`}><DollarSign size={14} /> Reemplazo Fijo</button>
                  </div>
                </div>
              </div>

              <div className="flex flex-col md:flex-row gap-4 items-center bg-black/10 p-4 rounded-[2rem] border border-white/5">
                {!isFixedMode ? (
                  <div className="flex bg-emerald-900/50 p-1 rounded-2xl w-full md:w-auto">
                    <button onClick={() => setOperation({...operation, type: 'aumento'})} className={`flex-1 md:px-8 py-3.5 rounded-xl text-[10px] font-black uppercase transition-all ${operation.type === 'aumento' ? 'bg-emerald-500 text-white shadow-lg' : 'text-emerald-300'}`}>Aumento (+)</button>
                    <button onClick={() => setOperation({...operation, type: 'descuento'})} className={`flex-1 md:px-8 py-3.5 rounded-xl text-[10px] font-black uppercase transition-all ${operation.type === 'descuento' ? 'bg-rose-500 text-white shadow-lg' : 'text-emerald-300'}`}>Baja (-)</button>
                  </div>
                ) : (
                  <div className="px-6 py-3.5 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase shadow-lg">
                     Modificado x Costo Fijo
                  </div>
                )}
                <div className="relative flex-1 w-full">
                  <input type="number" value={operation.value} onChange={e => setOperation({...operation, value: e.target.value})} placeholder={operation.method === 'porcentaje' ? "Ej: 15" : "Nuevo Precio en Pesos"} className="w-full pl-6 pr-14 py-4 bg-white text-slate-900 rounded-2xl font-black text-xl outline-none shadow-2xl" />
                  <div className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-200">{operation.method === 'porcentaje' ? <Percent size={24} /> : <DollarSign size={24} />}</div>
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-center gap-2 ml-2">
               <Eye size={14} className="text-slate-400" />
               <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">4. Vista Previa de Cambios ({selectedArticleIds.size})</h3>
            </div>
            <div className="bg-white rounded-[2.5rem] border border-black/5 overflow-hidden shadow-sm">
              <div className="p-6 max-h-[350px] overflow-y-auto scrollbar-hide grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                 {selectedItemsPreview.length > 0 ? selectedItemsPreview.map(art => {
                   const { newCosto, newVenta } = getNewValues(art);
                   const hasCostoChange = newCosto !== Number(art.costo);
                   const hasVentaChange = newVenta !== Number(art.precio_venta);

                   return (
                     <div key={art.id} className="bg-slate-50 p-5 rounded-[2rem] border border-slate-100 flex flex-col gap-4 shadow-sm">
                        <p className="text-[10px] font-black text-slate-800 uppercase truncate border-b border-slate-200 pb-2">{art.descripcion}</p>
                        
                        <div className="space-y-3">
                           <div className="flex flex-col gap-1">
                              <span className="text-[7px] font-black text-slate-400 uppercase tracking-widest">Costo</span>
                              <div className="flex items-center gap-2">
                                 <span className="text-[10px] font-bold text-slate-400">$ {fN(Number(art.costo))}</span>
                                 {hasCostoChange && (
                                   <>
                                     <MoveRight size={12} className="text-slate-300" />
                                     <span className="text-[11px] font-black text-blue-600">$ {fN(newCosto)}</span>
                                   </>
                                 )}
                              </div>
                           </div>

                           <div className="flex flex-col gap-1">
                              <span className="text-[7px] font-black text-slate-400 uppercase tracking-widest">Precio Venta</span>
                              <div className="flex items-center gap-2">
                                 <span className="text-[10px] font-bold text-slate-400">$ {fN(Number(art.precio_venta))}</span>
                                 {hasVentaChange && (
                                   <>
                                     <MoveRight size={12} className="text-slate-300" />
                                     <span className="text-[11px] font-black text-emerald-600">$ {fN(newVenta)}</span>
                                   </>
                                 )}
                              </div>
                           </div>
                        </div>
                     </div>
                   );
                 }) : (
                   <div className="col-span-full py-10 text-center opacity-20">
                      <p className="text-[10px] font-black uppercase tracking-widest italic">Seleccione productos para previsualizar el impacto</p>
                   </div>
                 )}
              </div>
            </div>
          </section>
        </div>

        <footer className="p-6 lg:p-8 bg-white border-t flex justify-center gap-4 shrink-0 shadow-2xl">
          <button onClick={onCancel} disabled={isProcessing} className="px-10 py-4 bg-slate-100 text-slate-500 rounded-[1.5rem] font-black text-xs uppercase tracking-widest active:scale-95 transition-all">Cancelar</button>
          <button 
            onClick={handleApply}
            disabled={isProcessing || selectedArticleIds.size === 0}
            className="px-14 py-4 bg-emerald-600 text-white rounded-[1.5rem] font-black text-xs uppercase tracking-widest shadow-xl active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
          >
            {isProcessing ? <Loader2 className="animate-spin" size={18}/> : <Save size={18}/>}
            <span>{isProcessing ? 'Procesando...' : 'Confirmar Cambios'}</span>
          </button>
        </footer>
      </div>
    </div>
  );
};

export default PriceUpdatePanel;