
import React, { useState, useMemo, useEffect } from 'react';
import { 
  X, DollarSign, Percent, TrendingUp, Filter, 
  Package, Truck, Tag, CheckCircle2, AlertTriangle, Loader2, Settings2,
  CheckSquare, Square, Search as SearchIcon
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
    target: 'costo', // 'costo', 'precio_venta' o 'ambos'
    method: 'porcentaje', // 'porcentaje' o 'fijo'
    value: '',
    type: 'aumento' // 'aumento' o 'descuento'
  });

  const [selectedArticleIds, setSelectedArticleIds] = useState<Set<string>>(new Set());
  const [isProcessing, setIsProcessing] = useState(false);

  // 1. Filtrado de Categorías dependiente del Proveedor seleccionado
  const categories = useMemo(() => {
    const filteredByProvider = filters.proveedor 
      ? articles.filter(a => a.proveedor === filters.proveedor)
      : articles;
    const cats = filteredByProvider.map(a => a.categoria).filter(Boolean);
    return Array.from(new Set(cats)).sort();
  }, [articles, filters.proveedor]);

  // 2. Artículos candidatos basados en filtros de Proveedor, Categoría y Búsqueda
  const candidateArticles = useMemo(() => {
    return articles.filter(a => {
      const matchProv = !filters.proveedor || a.proveedor === filters.proveedor;
      const matchCat = !filters.categoria || a.categoria === filters.categoria;
      const matchSearch = !filters.search || a.descripcion.toLowerCase().includes(filters.search.toLowerCase());
      return matchProv && matchCat && matchSearch;
    });
  }, [articles, filters]);

  // 3. Sincronizar selección manual cuando cambian los filtros
  useEffect(() => {
    // Por defecto, al filtrar, seleccionamos todos los candidatos
    setSelectedArticleIds(new Set(candidateArticles.map(a => String(a.id))));
  }, [candidateArticles]);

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

  const handleApply = async () => {
    if (!operation.value || Number(operation.value) === 0) {
      alert("Ingrese un valor válido para la actualización.");
      return;
    }
    
    if (selectedArticleIds.size === 0) {
      alert("Debe seleccionar al menos un artículo para modificar.");
      return;
    }

    const confirmMsg = `¿Está seguro de actualizar el ${operation.target.replace('_', ' ')} de ${selectedArticleIds.size} artículos seleccionados? Esta acción no se puede deshacer.`;
    if (!confirm(confirmMsg)) return;

    setIsProcessing(true);
    try {
      await onApply({
        articleIds: Array.from(selectedArticleIds),
        ...operation,
        value: Number(operation.value)
      });
      onCancel();
    } catch (e) {
      console.error(e);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[110] bg-black/60 backdrop-blur-md flex items-center justify-center p-0 lg:p-6 animate-m3-sheet">
      {/* Contenedor principal adaptable */}
      <div className="w-full h-full lg:max-w-6xl lg:h-auto lg:max-h-[92vh] bg-[#FAF3E1] lg:rounded-[3rem] shadow-2xl overflow-hidden flex flex-col border border-white/20">
        
        <header className="px-5 py-4 lg:px-8 lg:py-6 bg-slate-900 text-white flex justify-between items-center shrink-0 shadow-lg">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-600 rounded-xl shadow-lg">
              <TrendingUp size={22} className="lg:size-6" />
            </div>
            <div>
              <h2 className="text-xs lg:text-lg font-black uppercase tracking-widest leading-none">Actualización de Precios</h2>
              <p className="text-[8px] lg:text-[10px] font-bold text-emerald-400 uppercase tracking-widest mt-1">Carga Masiva / Gestión de Inflación</p>
            </div>
          </div>
          <button 
            onClick={onCancel} 
            className="p-3 bg-white/10 hover:bg-rose-500 rounded-2xl transition-all active:scale-90 group"
            title="Cerrar ventana"
          >
            <X size={24} className="group-hover:rotate-90 transition-transform duration-300" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 lg:p-10 space-y-6 lg:space-y-10 scrollbar-hide bg-[#FAF3E1]/30">
          
          {/* SECCIÓN 1: FILTROS */}
          <section className="space-y-3 lg:space-y-4">
            <h3 className="text-[9px] lg:text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2 ml-1 lg:ml-2">
              <Filter size={14} /> 1. Segmentar el Catálogo
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 lg:gap-4 bg-white/50 p-4 lg:p-6 rounded-[1.5rem] lg:rounded-[2.5rem] border border-black/5 shadow-inner">
              <div className="space-y-1">
                <label className="text-[8px] lg:text-[9px] font-black text-slate-500 uppercase ml-2">Proveedor</label>
                <div className="relative">
                  <Truck className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-600" size={16} />
                  <select 
                    value={filters.proveedor} 
                    onChange={e => setFilters({...filters, proveedor: e.target.value, categoria: ''})}
                    className="w-full pl-11 pr-4 py-3 lg:py-3.5 bg-white border-2 border-transparent focus:border-emerald-500 rounded-xl lg:rounded-2xl font-black text-[10px] lg:text-xs outline-none shadow-sm appearance-none"
                  >
                    <option value="">TODOS LOS PROVEEDORES</option>
                    {providers.map(p => <option key={p.id} value={p.razon_social}>{p.razon_social}</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[8px] lg:text-[9px] font-black text-slate-500 uppercase ml-2">Categoría</label>
                <div className="relative">
                  <Tag className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-600" size={16} />
                  <select 
                    value={filters.categoria} 
                    onChange={e => setFilters({...filters, categoria: e.target.value})}
                    className="w-full pl-11 pr-4 py-3 lg:py-3.5 bg-white border-2 border-transparent focus:border-emerald-500 rounded-xl lg:rounded-2xl font-black text-[10px] lg:text-xs outline-none shadow-sm appearance-none"
                  >
                    <option value="">TODAS LAS CATEGORÍAS</option>
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[8px] lg:text-[9px] font-black text-slate-500 uppercase ml-2">Buscar</label>
                <div className="relative">
                  <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                  <input 
                    type="text" 
                    placeholder="Descripción del artículo..."
                    value={filters.search}
                    onChange={e => setFilters({...filters, search: e.target.value})}
                    className="w-full pl-11 pr-4 py-3 lg:py-3.5 bg-white border-2 border-transparent focus:border-emerald-500 rounded-xl lg:rounded-2xl font-black text-[10px] lg:text-xs outline-none shadow-sm"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* LISTA DE ARTÍCULOS - Responsiva */}
          {(filters.categoria || filters.proveedor || filters.search) && (
            <section className="space-y-3 lg:space-y-4 animate-m3-fade-in">
              <div className="flex justify-between items-center px-1 lg:px-2">
                <h3 className="text-[9px] lg:text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                  <Package size={14} /> {candidateArticles.length} Encontrados
                </h3>
                <button 
                  onClick={toggleAllVisible}
                  className="text-[9px] font-black text-emerald-600 uppercase bg-emerald-50 px-3 py-1.5 rounded-full hover:bg-emerald-100 transition-colors"
                >
                  {selectedArticleIds.size === candidateArticles.length ? 'Deseleccionar todos' : 'Seleccionar todos'}
                </button>
              </div>
              <div className="bg-white/40 rounded-[1.5rem] lg:rounded-[2.5rem] border border-black/5 overflow-hidden max-h-[30vh] lg:max-h-[250px] overflow-y-auto scrollbar-hide shadow-inner">
                {candidateArticles.length > 0 ? (
                  <div className="divide-y divide-black/5">
                    {candidateArticles.map(art => {
                      const isSelected = selectedArticleIds.has(String(art.id));
                      return (
                        <div 
                          key={art.id} 
                          onClick={() => toggleArticleSelection(String(art.id))}
                          className={`flex items-center gap-3 lg:gap-4 p-3 lg:p-4 transition-colors cursor-pointer ${isSelected ? 'bg-emerald-50' : 'hover:bg-white/60'}`}
                        >
                          <div className="text-emerald-600 shrink-0">
                            {isSelected ? <CheckSquare size={22} /> : <Square size={22} className="opacity-30" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-[10px] lg:text-[11px] font-black text-slate-800 uppercase truncate">{art.descripcion}</p>
                            <div className="flex items-center gap-3 mt-0.5">
                              <span className="text-[7px] lg:text-[8px] font-bold text-slate-400 uppercase tracking-widest bg-slate-100 px-2 py-0.5 rounded-lg">{art.categoria || 'S/C'}</span>
                              <span className="text-[9px] font-black text-emerald-700">V: ${art.precio_venta}</span>
                              <span className="text-[9px] font-black text-slate-400">C: ${art.costo}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-10 text-center flex flex-col items-center gap-2 opacity-30">
                    <SearchIcon size={32} />
                    <p className="text-[10px] font-black uppercase tracking-widest">Sin resultados</p>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* SECCIÓN 2: OPERACIÓN */}
          <section className="space-y-3 lg:space-y-4">
            <h3 className="text-[9px] lg:text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2 ml-1 lg:ml-2">
              <Settings2 size={14} /> 2. Aplicar Ajuste
            </h3>
            <div className="bg-emerald-700 p-5 lg:p-8 rounded-[1.5rem] lg:rounded-[2.5rem] text-white shadow-xl space-y-5 lg:space-y-8">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6">
                <div className="space-y-2.5">
                  <label className="text-[8px] lg:text-[9px] font-black uppercase tracking-widest text-emerald-200 ml-1">Precio a modificar</label>
                  <div className="grid grid-cols-3 gap-1.5 lg:gap-2">
                    {[
                      {id: 'costo', label: 'Costo'},
                      {id: 'precio_venta', label: 'Venta'},
                      {id: 'ambos', label: 'Ambos'}
                    ].map(t => (
                      <button 
                        key={t.id}
                        onClick={() => setOperation({...operation, target: t.id})}
                        className={`py-2.5 lg:py-3 rounded-xl text-[9px] lg:text-[10px] font-black uppercase transition-all border-2 ${operation.target === t.id ? 'bg-white text-emerald-700 border-white shadow-lg scale-105' : 'bg-emerald-800/50 text-emerald-100 border-emerald-600/30'}`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <label className="text-[8px] lg:text-[9px] font-black uppercase tracking-widest text-emerald-200 ml-1">Modalidad</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button 
                      onClick={() => setOperation({...operation, method: 'porcentaje'})}
                      className={`py-2.5 lg:py-3 rounded-xl text-[9px] lg:text-[10px] font-black uppercase flex items-center justify-center gap-2 transition-all border-2 ${operation.method === 'porcentaje' ? 'bg-white text-emerald-700 border-white shadow-lg scale-105' : 'bg-emerald-800/50 text-emerald-100 border-emerald-600/30'}`}
                    >
                      <Percent size={14} /> Porcentaje
                    </button>
                    <button 
                      onClick={() => setOperation({...operation, method: 'fijo'})}
                      className={`py-2.5 lg:py-3 rounded-xl text-[9px] lg:text-[10px] font-black uppercase flex items-center justify-center gap-2 transition-all border-2 ${operation.method === 'fijo' ? 'bg-white text-emerald-700 border-white shadow-lg scale-105' : 'bg-emerald-800/50 text-emerald-100 border-emerald-600/30'}`}
                    >
                      <DollarSign size={14} /> Valor Fijo
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-col md:flex-row gap-4 lg:gap-6 items-center bg-black/10 p-4 lg:p-6 rounded-[1.5rem] lg:rounded-[2rem] border border-white/5">
                <div className="flex bg-emerald-900/50 p-1 rounded-2xl shrink-0 w-full md:w-auto">
                  <button 
                    onClick={() => setOperation({...operation, type: 'aumento'})}
                    className={`flex-1 md:flex-none px-6 py-3 lg:py-3.5 rounded-xl text-[9px] lg:text-[10px] font-black uppercase transition-all ${operation.type === 'aumento' ? 'bg-emerald-500 text-white shadow-lg' : 'text-emerald-300'}`}
                  >
                    Aumento (+)
                  </button>
                  <button 
                    onClick={() => setOperation({...operation, type: 'descuento'})}
                    className={`flex-1 md:flex-none px-6 py-3 lg:py-3.5 rounded-xl text-[9px] lg:text-[10px] font-black uppercase transition-all ${operation.type === 'descuento' ? 'bg-rose-500 text-white shadow-lg' : 'text-emerald-300'}`}
                  >
                    Baja (-)
                  </button>
                </div>
                
                <div className="relative flex-1 w-full">
                  <input 
                    type="number"
                    value={operation.value}
                    onChange={e => setOperation({...operation, value: e.target.value})}
                    placeholder={operation.method === 'porcentaje' ? "Ej: 15" : "Monto en pesos"}
                    className="w-full pl-6 pr-14 py-4 lg:py-5 bg-white text-slate-900 rounded-2xl font-black text-xl lg:text-2xl outline-none shadow-2xl"
                  />
                  <div className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-200 pointer-events-none">
                    {operation.method === 'porcentaje' ? <Percent size={28} className="lg:size-8" /> : <DollarSign size={28} className="lg:size-8" />}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* IMPACTO */}
          <div className="bg-blue-50 border-2 border-blue-100 p-5 lg:p-7 rounded-[1.5rem] lg:rounded-[2.5rem] flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-3 lg:gap-4">
              <div className="p-3 lg:p-4 bg-blue-500 text-white rounded-2xl lg:rounded-3xl shadow-lg">
                <Package size={22} className="lg:size-7" />
              </div>
              <div>
                <h4 className="text-xs lg:text-sm font-black text-blue-900 tracking-tighter">Resumen de Selección</h4>
                <p className="text-[8px] lg:text-[10px] font-bold text-blue-600 uppercase tracking-widest mt-0.5">
                  {selectedArticleIds.size} productos listos para actualizar
                </p>
              </div>
            </div>
            {selectedArticleIds.size > 0 && (
              <div className="hidden sm:flex flex-col items-end">
                <div className="flex items-center gap-2 text-emerald-600 font-black text-[10px] lg:text-xs uppercase bg-emerald-100 px-4 py-2 rounded-full border border-emerald-200">
                  <CheckCircle2 size={16} /> Procesable
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer responsivo */}
        <footer className="p-4 lg:p-8 bg-white border-t flex flex-col md:flex-row justify-between items-center gap-4 shrink-0 shadow-[0_-10px_40px_rgba(0,0,0,0.05)]">
          <div className="hidden md:block">
            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Vista Previa de Acción</p>
            <p className="text-[11px] font-black text-slate-700 uppercase flex items-center gap-2">
              <TrendingUp size={12} className={operation.type === 'aumento' ? 'text-emerald-500' : 'text-rose-500 rotate-180'} />
              {operation.type === 'aumento' ? 'Aumentar' : 'Disminuir'} {operation.target.replace('_', ' ')} un {operation.value || '0'}{operation.method === 'porcentaje' ? '%' : '$'}
            </p>
          </div>
          
          <div className="flex gap-3 w-full lg:w-auto">
            <button 
              onClick={onCancel}
              disabled={isProcessing}
              className="flex-1 lg:px-10 lg:py-5 py-4 bg-slate-100 text-slate-500 rounded-2xl font-black text-[10px] lg:text-xs uppercase tracking-widest active:scale-95 transition-all hover:bg-slate-200"
            >
              Cancelar
            </button>
            <button 
              onClick={handleApply}
              disabled={isProcessing || selectedArticleIds.size === 0}
              className="flex-[2] lg:px-14 lg:py-5 py-4 bg-emerald-600 text-white rounded-2xl font-black text-[10px] lg:text-xs uppercase tracking-widest shadow-xl active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:grayscale"
            >
              {isProcessing ? <Loader2 className="animate-spin" size={18}/> : <CheckCircle2 size={18}/>}
              <span>{isProcessing ? 'Procesando...' : 'Confirmar Cambios'}</span>
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default PriceUpdatePanel;
