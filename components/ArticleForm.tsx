import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Save, X, Camera, Package, DollarSign, Tag, Loader2, AlertTriangle, Truck, Hash, Search } from 'lucide-react';
import BarcodeScanner from './BarcodeScanner';

const ArticleForm: React.FC<any> = ({ onCancel, onSave, initialData, providers = [], articles = [] }) => {
  const [formData, setFormData] = useState({
    id: '', codigo_barras: '', descripcion: '', categoria: '', proveedor: '',
    costo: '', porcentaje: '', precio_venta: '', unidades: '', unidad_bulto: '1', cantidad_minima: '5'
  });
  const [isScanning, setIsScanning] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [showCatSuggestions, setShowCatSuggestions] = useState(false);
  const catRef = useRef<HTMLDivElement>(null);

  // Extraer categorías únicas existentes para sugerencias
  const existingCategories = useMemo(() => {
    const cats = articles
      .map((a: any) => String(a.categoria || '').trim().toUpperCase())
      .filter((c: string) => c !== '');
    return Array.from(new Set(cats)).sort();
  }, [articles]);

  const filteredCategories = useMemo(() => {
    const term = formData.categoria.trim().toUpperCase();
    if (!term) return existingCategories.slice(0, 10);
    return existingCategories.filter(c => c.includes(term)).slice(0, 10);
  }, [existingCategories, formData.categoria]);

  useEffect(() => {
    if (initialData) {
      setFormData({
        id: initialData.id || '',
        codigo_barras: initialData.codigo_barras || '',
        descripcion: initialData.descripcion || '',
        categoria: initialData.categoria || '',
        proveedor: initialData.proveedor || '',
        costo: initialData.costo?.toString() || '',
        porcentaje: initialData.porcentaje?.toString() || '',
        precio_venta: initialData.precio_venta?.toString() || '',
        unidades: initialData.unidades?.toString() || '',
        unidad_bulto: initialData.unidad_bulto?.toString() || '0',
        cantidad_minima: initialData.cantidad_minima?.toString() || '5'
      });
    }
  }, [initialData]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (catRef.current && !catRef.current.contains(e.target as Node)) setShowCatSuggestions(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => {
      const next = { ...prev, [name]: value };
      if (name === 'costo' || name === 'porcentaje') {
        const costo = parseFloat(name === 'costo' ? value : prev.costo) || 0;
        const porcentaje = parseFloat(name === 'porcentaje' ? value : prev.porcentaje) || 0;
        if (costo > 0) next.precio_venta = (costo * (1 + porcentaje / 100)).toFixed(2);
      }
      if (name === 'precio_venta') {
        const costo = parseFloat(prev.costo) || 0;
        const venta = parseFloat(value) || 0;
        if (costo > 0 && venta > 0) next.porcentaje = (((venta / costo) - 1) * 100).toFixed(2);
      }
      return next;
    });
  };

  const handleLocalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPending(true);
    try {
      await onSave({
        ...formData,
        categoria: formData.categoria.trim().toUpperCase(),
        costo: parseFloat(formData.costo) || 0,
        precio_venta: parseFloat(formData.precio_venta) || 0,
        unidades: parseInt(formData.unidades) || 0,
        unidad_bulto: formData.unidad_bulto === '' ? 0 : parseInt(formData.unidad_bulto),
        cantidad_minima: parseInt(formData.cantidad_minima) || 5
      });
    } catch (err: any) { setLocalError(err.message); } finally { setIsPending(false); }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-0 lg:p-4">
      <div className="w-full h-full lg:h-auto lg:max-h-[90vh] lg:max-w-4xl bg-[#FAF3E1] lg:rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col border border-white/20 animate-m3-sheet">
        <header className="px-6 py-5 flex justify-between items-center bg-[#2D3132] text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-[#417646] rounded-md"><Package size={18} /></div>
            <h2 className="text-[10px] font-black uppercase tracking-widest">Ficha de Artículo</h2>
          </div>
          <button onClick={onCancel} className="p-2 hover:bg-white/10 rounded-full"><X size={24}/></button>
        </header>

        <form onSubmit={handleLocalSubmit} className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide">
          {localError && <div className="p-4 bg-rose-50 text-rose-600 rounded-xl text-xs font-bold border border-rose-100">{localError}</div>}
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h3 className="text-[10px] font-black text-emerald-700 uppercase border-b border-emerald-100 pb-2">General</h3>
              <div className="space-y-3">
                <div className="flex gap-2">
                  <input name="codigo_barras" value={formData.codigo_barras} onChange={handleChange} placeholder="Código de Barras" className="flex-1 px-4 py-3 rounded-xl border-none font-bold text-sm bg-white" />
                  <button type="button" onClick={() => setIsScanning(true)} className="p-3 bg-emerald-600 text-white rounded-xl"><Camera size={20}/></button>
                </div>
                <input name="descripcion" value={formData.descripcion} onChange={handleChange} placeholder="Descripción *" required className="w-full px-4 py-3 rounded-xl font-bold text-sm bg-white" />
                
                <div className="relative" ref={catRef}>
                   <div className="relative">
                      <Tag className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-600" size={16} />
                      <input 
                        name="categoria" 
                        value={formData.categoria} 
                        onChange={handleChange} 
                        onFocus={() => setShowCatSuggestions(true)}
                        placeholder="Categoría" 
                        autoComplete="off"
                        className="w-full pl-11 pr-4 py-3 rounded-xl border-none font-bold text-sm bg-white" 
                      />
                   </div>
                   {showCatSuggestions && filteredCategories.length > 0 && (
                     <div className="absolute left-0 right-0 top-full mt-1 z-50 bg-white rounded-xl shadow-2xl border border-emerald-100 max-h-[180px] overflow-y-auto scrollbar-hide animate-m3-sheet">
                        {filteredCategories.map((cat, i) => (
                          <button 
                            key={i} 
                            type="button"
                            onClick={() => { setFormData({...formData, categoria: cat}); setShowCatSuggestions(false); }}
                            className="w-full text-left px-5 py-3 hover:bg-emerald-50 border-b border-slate-50 text-[10px] font-black uppercase text-slate-700 flex items-center gap-2"
                          >
                             <Search size={12} className="text-emerald-400" />
                             {cat}
                          </button>
                        ))}
                     </div>
                   )}
                </div>

                <select name="proveedor" value={formData.proveedor} onChange={handleChange} className="w-full px-4 py-3 rounded-xl font-bold text-sm bg-white outline-none">
                  <option value="">Seleccionar Proveedor</option>
                  {providers.map((p: any) => <option key={p.id} value={p.razon_social}>{p.razon_social}</option>)}
                </select>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-[10px] font-black text-emerald-700 uppercase border-b border-emerald-100 pb-2">Valores y Stock</h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1"><label className="text-[8px] font-black uppercase text-slate-400 ml-1">Costo ($)</label><input name="costo" type="number" step="0.01" value={formData.costo} onChange={handleChange} className="w-full px-4 py-3 rounded-xl font-bold text-sm bg-white" /></div>
                <div className="space-y-1"><label className="text-[8px] font-black uppercase text-slate-400 ml-1">Margen (%)</label><input name="porcentaje" type="number" step="0.01" value={formData.porcentaje} onChange={handleChange} className="w-full px-4 py-3 rounded-xl font-bold text-sm bg-white" /></div>
                <div className="space-y-1"><label className="text-[8px] font-black uppercase text-slate-400 ml-1">Precio Venta ($)</label><input name="precio_venta" type="number" step="0.01" value={formData.precio_venta} onChange={handleChange} className="w-full px-4 py-3 rounded-xl font-bold text-sm bg-white text-emerald-700" /></div>
                <div className="space-y-1"><label className="text-[8px] font-black uppercase text-slate-400 ml-1">Stock Act.</label><input name="unidades" type="number" value={formData.unidades} onChange={handleChange} className="w-full px-4 py-3 rounded-xl font-bold text-sm bg-white" /></div>
                <div className="space-y-1"><label className="text-[8px] font-black uppercase text-slate-400 ml-1">Unid/Bulto</label><input name="unidad_bulto" type="number" value={formData.unidad_bulto} onChange={handleChange} className="w-full px-4 py-3 rounded-xl font-bold text-sm bg-white" /></div>
                <div className="space-y-1"><label className="text-[8px] font-black uppercase text-slate-400 ml-1">Mínimo</label><input name="cantidad_minima" type="number" value={formData.cantidad_minima} onChange={handleChange} className="w-full px-4 py-3 rounded-xl font-bold text-sm bg-white" /></div>
              </div>
            </div>
          </div>

          <div className="pt-6 pb-10">
            <button type="submit" disabled={isPending} className="w-full py-4 bg-[#417646] text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl flex items-center justify-center gap-2">
              {isPending ? <Loader2 className="animate-spin" /> : <Save size={18}/>} Guardar Artículo
            </button>
          </div>
        </form>
        {isScanning && <BarcodeScanner onScan={(code) => { setFormData(p => ({ ...p, codigo_barras: code })); setIsScanning(false); }} onClose={() => setIsScanning(false)} />}
      </div>
    </div>
  );
};

export default ArticleForm;