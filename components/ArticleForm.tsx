import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Save, X, Camera, Package, DollarSign, Tag, TrendingUp, BarChart3, User, Loader2, AlertTriangle, Hash, Truck } from 'lucide-react';
import BarcodeScanner from './BarcodeScanner';

interface ArticleFormProps {
  onCancel: () => void;
  onSave: (data: any) => void;
  initialData?: any;
  providers?: any[];
  articles?: any[];
}

const ArticleForm: React.FC<ArticleFormProps> = ({ onCancel, onSave, initialData, providers = [], articles = [] }) => {
  const [formData, setFormData] = useState({
    id: '',
    codigo_barras: '',
    descripcion: '',
    categoria: '',
    proveedor: '',
    costo: '',
    porcentaje: '',
    precio_venta: '',
    unidades: '',
    unidad_bulto: '1',
    cantidad_minima: '5'
  });

  const [isScanning, setIsScanning] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  // Lógica de Arrastre (Draggable) - VOLVIENDO A POSICIÓN ABSOLUTA
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const width = Math.min(window.innerWidth * 0.9, 896); // max-w-4xl
    const height = Math.min(window.innerHeight * 0.9, 700);
    const centerX = (window.innerWidth - width) / 2;
    const centerY = (window.innerHeight - height) / 2;
    setPosition({ x: Math.max(0, centerX), y: Math.max(0, centerY) });
  }, []);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({
      x: e.clientX - position.x,
      y: e.clientY - position.y
    });
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isDragging) {
      setPosition({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    }
  }, [isDragging, dragStart]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    } else {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    }
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, handleMouseMove, handleMouseUp]);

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
        unidad_bulto: initialData.unidad_bulto?.toString() || '1',
        cantidad_minima: initialData.cantidad_minima?.toString() || '5'
      });
    }
  }, [initialData]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setLocalError(null);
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
    if (!formData.descripcion.trim()) {
      setLocalError("La descripción es obligatoria.");
      return;
    }
    setIsPending(true);
    setLocalError(null);
    try {
      const payload: any = {
        descripcion: formData.descripcion.trim(),
        codigo_barras: formData.codigo_barras.trim(),
        categoria: formData.categoria.trim(),
        proveedor: formData.proveedor,
        costo: parseFloat(formData.costo) || 0,
        porcentaje: parseFloat(formData.porcentaje) || 0,
        precio_venta: parseFloat(formData.precio_venta) || 0,
        unidades: parseInt(formData.unidades) || 0,
        unidad_bulto: parseInt(formData.unidad_bulto) || 1,
        cantidad_minima: parseInt(formData.cantidad_minima) || 5,
        fecha_creacion: new Date().toISOString().split('T')[0]
      };
      if (formData.id) payload.id = formData.id;
      await onSave(payload);
    } catch (err: any) {
      setLocalError(`Error: ${err.message || 'Desconocido'}`);
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/40 backdrop-blur-sm">
      <div 
        className="w-full max-w-4xl max-h-[95vh] bg-[#FAF3E1] rounded-[1.5rem] shadow-2xl border border-white/20 overflow-hidden flex flex-col"
        style={{
          position: 'absolute',
          left: `${position.x}px`,
          top: `${position.y}px`,
          cursor: isDragging ? 'grabbing' : 'default'
        }}
      >
        
        <header 
          className="px-6 py-6 flex justify-between items-center bg-[#2D3132] text-white cursor-move"
          onMouseDown={handleMouseDown}
        >
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-[#417646] rounded-md shadow-sm">
                <Package size={16} />
            </div>
            <h2 className="text-[10px] font-black uppercase tracking-[0.2em] leading-none">Ficha de Artículo</h2>
          </div>
          <button onClick={onCancel} className="p-1 hover:bg-white/10 rounded-full transition-colors"><X size={20}/></button>
        </header>

        <div className="p-6 space-y-6 overflow-y-auto scrollbar-hide">
          {localError && (
            <div className="bg-rose-50 border-2 border-rose-200 p-4 rounded-2xl flex items-center gap-3 shadow-sm">
               <AlertTriangle size={24} className="text-rose-600 shrink-0" />
               <p className="text-[10px] font-black text-rose-800 uppercase leading-tight">{localError}</p>
            </div>
          )}

          <div className="space-y-6">
            <section className="space-y-4">
              <h3 className="text-[10px] font-black text-emerald-700 uppercase tracking-[0.2em] border-b border-emerald-200 pb-1.5 flex items-center gap-2">
                <Package size={14}/> Información General
              </h3>
              <div className="bg-emerald-600/5 p-4 lg:p-6 rounded-[2rem] border border-emerald-600/10 space-y-4">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[8px] font-black text-emerald-800 uppercase ml-1">Código de Barras</label>
                    <div className="flex gap-2">
                      <input type="text" name="codigo_barras" value={formData.codigo_barras} onChange={handleChange} className="flex-1 px-4 py-3 bg-white border-none rounded-xl font-black text-xs outline-none shadow-sm" placeholder="Escanear o escribir..." />
                      <button type="button" onClick={() => setIsScanning(true)} className="p-3 bg-emerald-600 text-white rounded-xl active:scale-95 transition-all"><Camera size={18}/></button>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[8px] font-black text-emerald-800 uppercase ml-1">Descripción del Producto *</label>
                    <input type="text" name="descripcion" value={formData.descripcion} onChange={handleChange} className="w-full px-4 py-3 bg-white border-none rounded-xl font-black text-xs outline-none shadow-sm" placeholder="Nombre del artículo" required />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[8px] font-black text-emerald-800 uppercase ml-1">Categoría</label>
                    <input type="text" name="categoria" value={formData.categoria} onChange={handleChange} className="w-full px-4 py-3 bg-white border-none rounded-xl font-black text-xs outline-none shadow-sm" placeholder="Ej: Bebidas, Limpieza..." />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[8px] font-black text-emerald-800 uppercase ml-1">Proveedor</label>
                    <div className="relative">
                      <Truck className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-600" size={16} />
                      <select name="proveedor" value={formData.proveedor} onChange={handleChange} className="w-full pl-10 pr-4 py-3 bg-white border-none rounded-xl font-black text-xs outline-none shadow-sm appearance-none">
                        <option value="">Seleccionar Proveedor...</option>
                        {providers.map(p => (
                          <option key={p.id} value={p.razon_social}>{p.razon_social}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section className="space-y-4">
              <h3 className="text-[10px] font-black text-emerald-700 uppercase tracking-[0.2em] border-b border-emerald-200 pb-1.5 flex items-center gap-2">
                <DollarSign size={14}/> Costos y Rentabilidad
              </h3>
              <div className="bg-emerald-600/5 p-4 lg:p-6 rounded-[2rem] border border-emerald-600/10 space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-[8px] font-black text-emerald-800 uppercase ml-1">Costo Neto ($)</label>
                    <input type="number" name="costo" value={formData.costo} onChange={handleChange} className="w-full px-4 py-3 bg-white border-none rounded-xl font-black text-xs outline-none shadow-sm" placeholder="0.00" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[8px] font-black text-emerald-800 uppercase ml-1">Margen (%)</label>
                    <input type="number" name="porcentaje" value={formData.porcentaje} onChange={handleChange} className="w-full px-4 py-3 bg-white border-none rounded-xl font-black text-xs outline-none shadow-sm" placeholder="0" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[8px] font-black text-emerald-800 uppercase ml-1">Precio Venta ($)</label>
                    <input type="number" name="precio_venta" value={formData.precio_venta} onChange={handleChange} className="w-full px-4 py-3 bg-white border-none rounded-xl font-black text-xs outline-none shadow-sm" placeholder="0.00" />
                  </div>
                </div>
              </div>
            </section>

            <section className="space-y-4">
              <h3 className="text-[10px] font-black text-emerald-700 uppercase tracking-[0.2em] border-b border-emerald-200 pb-1.5 flex items-center gap-2">
                <Hash size={14}/> Stock e Inventario
              </h3>
              <div className="bg-emerald-600/5 p-4 lg:p-6 rounded-[2rem] border border-emerald-600/10 space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-[8px] font-black text-emerald-800 uppercase ml-1">Stock Actual</label>
                    <input type="number" name="unidades" value={formData.unidades} onChange={handleChange} className="w-full px-4 py-3 bg-white border-none rounded-xl font-black text-xs outline-none shadow-sm" placeholder="0" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[8px] font-black text-emerald-800 uppercase ml-1">Unid. por Bulto</label>
                    <input type="number" name="unidad_bulto" value={formData.unidad_bulto} onChange={handleChange} className="w-full px-4 py-3 bg-white border-none rounded-xl font-black text-xs outline-none shadow-sm" placeholder="1" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[8px] font-black text-emerald-800 uppercase ml-1">Stock Mínimo</label>
                    <input type="number" name="cantidad_minima" value={formData.cantidad_minima} onChange={handleChange} className="w-full px-4 py-3 bg-white border-none rounded-xl font-black text-xs outline-none shadow-sm" placeholder="5" />
                  </div>
                </div>
              </div>
            </section>
          </div>

          <div className="flex justify-center pt-4">
            <button 
              onClick={handleLocalSubmit}
              disabled={isPending}
              className="px-12 py-4 bg-[#417646] text-white rounded-2xl font-black text-[12px] uppercase tracking-[0.2em] hover:bg-[#417646]/80 transition-all shadow-xl active:scale-95 disabled:opacity-50"
            >
              {isPending ? <Loader2 className="animate-spin" size={18} /> : 'Guardar Artículo'}
            </button>
          </div>

          {isScanning && (
            <BarcodeScanner 
              onScan={(code) => { setFormData(p => ({ ...p, codigo_barras: code })); setIsScanning(false); }} 
              onClose={() => setIsScanning(false)} 
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default ArticleForm;