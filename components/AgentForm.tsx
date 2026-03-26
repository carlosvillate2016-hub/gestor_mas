import React, { useState, useEffect, useCallback } from 'react';
import { Save, X, User, MapPin, Percent, Phone, Briefcase, Loader2 } from 'lucide-react';

interface AgentFormProps {
  onCancel: () => void;
  onSave: (data: any) => Promise<void>;
  initialData?: any;
  addToast?: (msg: string, type?: 'success' | 'error') => void;
}

const AgentForm: React.FC<AgentFormProps> = ({ onCancel, onSave, initialData, addToast }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isPending, setIsPending] = useState(false);

  const [formData, setFormData] = useState({
    id: null as number | null,
    nombre: '',
    zona: '',
    comision: '',
    telefono: '',
    localidad: ''
  });

  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button') || (e.target as HTMLElement).closest('input')) return;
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
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  useEffect(() => {
    const centerX = (window.innerWidth - 800) / 2;
    const centerY = (window.innerHeight - 600) / 2;
    setPosition({ x: Math.max(0, centerX), y: Math.max(0, centerY) });
  }, []);

  useEffect(() => {
    if (initialData) {
      const commissionVal = initialData.comision 
        ? initialData.comision.toString().replace('%', '') 
        : '';
      setFormData({
        id: initialData.id || null,
        nombre: initialData.nombre || '',
        zona: initialData.zona || '',
        comision: commissionVal,
        telefono: initialData.telefono || '',
        localidad: initialData.localidad || ''
      });
    }
  }, [initialData]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nombre.trim()) {
      if (addToast) addToast("El nombre es obligatorio", "error");
      return;
    }

    setIsPending(true);
    try {
      await onSave(formData);
      // App.tsx se encarga de cerrar el modal y refrescar si onSave termina OK
    } catch (err: any) {
      if (addToast) addToast(err.message || "Error al guardar", "error");
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-md">
      <div 
        className="w-full max-w-3xl bg-[#FAF3E1] rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col border border-white/20 animate-m3-sheet"
        style={{
          position: 'absolute',
          left: position.x,
          top: position.y,
          cursor: isDragging ? 'grabbing' : 'default'
        }}
      >
        <header 
          className="h-16 px-6 bg-emerald-700 text-white flex justify-between items-center shrink-0 shadow-lg cursor-move"
          onMouseDown={handleMouseDown}
        >
          <div className="flex items-center gap-3">
            <Briefcase size={22} />
            <h2 className="text-sm font-black uppercase tracking-widest">
              {initialData ? 'Editar Agente' : 'Nuevo Agente'}
            </h2>
          </div>
          <button onClick={onCancel} disabled={isPending} className="p-2 hover:bg-emerald-800 rounded-full transition-colors"><X size={24}/></button>
        </header>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 lg:p-8 space-y-6 scrollbar-hide bg-[#FAF3E1]/50">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-6">
                <h3 className="text-[10px] font-black text-emerald-700 uppercase tracking-[0.2em] border-b border-black/10 pb-2">Perfil del Agente</h3>
                <div className="space-y-2">
                  <label className="text-[9px] font-black text-slate-700 bg-[#CCE5CF] px-2 py-0.5 rounded-t-lg uppercase tracking-widest ml-1 inline-block">Nombre Completo</label>
                  <input name="nombre" value={formData.nombre} onChange={handleChange} disabled={isPending} className="w-full px-4 py-4 bg-[#CCE5CF] border-2 border-transparent focus:border-emerald-500 rounded-2xl font-bold text-sm outline-none shadow-sm" required />
                </div>
                <div className="bg-[#CCE5CF] p-5 rounded-[2rem] space-y-5 shadow-inner">
                    <div className="space-y-1">
                        <label className="text-[9px] font-black text-slate-700 uppercase tracking-widest ml-1">Zona de Influencia</label>
                        <input type="text" name="zona" value={formData.zona} onChange={handleChange} disabled={isPending} className="w-full px-5 py-4 bg-white/80 border-2 border-transparent focus:border-emerald-500 rounded-2xl font-black text-sm outline-none" placeholder="Ej: Zona Norte, Centro..." />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[9px] font-black text-slate-700 uppercase tracking-widest ml-1">Comisión Pactada (%)</label>
                        <div className="relative">
                          <input type="number" step="0.01" name="comision" value={formData.comision} onChange={handleChange} disabled={isPending} className="w-full px-5 py-4 bg-white/80 border-2 border-transparent focus:border-emerald-500 rounded-2xl font-black text-sm outline-none" placeholder="0.00" />
                          <Percent size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" />
                        </div>
                    </div>
                </div>
              </div>
              <div className="space-y-6">
                <h3 className="text-[10px] font-black text-emerald-700 uppercase tracking-[0.2em] border-b border-black/10 pb-2">Datos de Contacto</h3>
                <div className="space-y-2">
                  <label className="text-[9px] font-black text-slate-700 bg-[#CCE5CF] px-2 py-0.5 rounded-t-lg uppercase tracking-widest ml-1 inline-block">Teléfono / WhatsApp</label>
                  <div className="relative">
                    <Phone size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-600" />
                    <input type="tel" name="telefono" value={formData.telefono} onChange={handleChange} disabled={isPending} className="w-full pl-12 pr-4 py-4 bg-[#CCE5CF] border-2 border-transparent focus:border-emerald-500 rounded-2xl font-bold text-sm outline-none shadow-sm" placeholder="11 0000-0000" />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[9px] font-black text-slate-700 bg-[#CCE5CF] px-2 py-0.5 rounded-t-lg uppercase tracking-widest ml-1 inline-block">Localidad</label>
                  <div className="relative">
                    <MapPin size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-600" />
                    <input type="text" name="localidad" value={formData.localidad} onChange={handleChange} disabled={isPending} className="w-full pl-12 pr-4 py-4 bg-[#CCE5CF] border-2 border-transparent focus:border-emerald-500 rounded-2xl font-bold text-sm outline-none shadow-sm" placeholder="Ciudad / Provincia" />
                  </div>
                </div>
              </div>
          </div>
        </form>

        <footer className="p-4 lg:p-6 bg-white border-t flex justify-end gap-3 shrink-0 shadow-[0_-10px_40px_rgba(0,0,0,0.05)]">
          <button type="button" onClick={onCancel} disabled={isPending} className="px-6 py-3 bg-gray-100 text-gray-500 rounded-xl text-[10px] font-black uppercase tracking-widest active:scale-95 transition-all">Cancelar</button>
          <button 
            type="submit" 
            onClick={handleSubmit}
            disabled={isPending} 
            className="px-10 py-3 bg-emerald-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-emerald-100 active:scale-95 transition-all flex items-center gap-2"
          >
            {isPending ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
            {isPending ? 'Sincronizando...' : 'Guardar Agente'}
          </button>
        </footer>
      </div>
    </div>
  );
};

export default AgentForm;