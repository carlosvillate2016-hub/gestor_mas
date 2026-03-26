import React, { useState, useEffect, useCallback } from 'react';
import { Save, X, Truck, Phone, FileText, Briefcase, Loader2 } from 'lucide-react';

interface TransporterFormProps {
  onCancel: () => void;
  onSave: (data: any) => Promise<void>;
  initialData?: any;
}

const TransporterForm: React.FC<TransporterFormProps> = ({ onCancel, onSave, initialData }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isPending, setIsPending] = useState(false);

  const [formData, setFormData] = useState({
    id: null as number | null,
    empresa: '',
    telefono: '',
    patente: ''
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
    const centerY = (window.innerHeight - 500) / 2;
    setPosition({ x: Math.max(0, centerX), y: Math.max(0, centerY) });
  }, []);

  useEffect(() => {
    if (initialData) {
      setFormData({
        id: initialData.id || null,
        empresa: initialData.empresa || '',
        telefono: initialData.telefono || '',
        patente: initialData.patente || ''
      });
    }
  }, [initialData]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!formData.empresa.trim()) {
      alert("El nombre de la empresa es obligatorio");
      return;
    }

    setIsPending(true);
    try {
      await onSave(formData);
    } catch (err) {
      console.error(err);
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-md">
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
            <Truck size={22} />
            <h2 className="text-sm font-black uppercase tracking-widest">
              {initialData ? 'Editar Transportista' : 'Nuevo Transportista'}
            </h2>
          </div>
          <button onClick={onCancel} disabled={isPending} className="p-2 hover:bg-emerald-800 rounded-full transition-colors"><X size={24}/></button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 lg:p-8 space-y-6 scrollbar-hide bg-[#FAF3E1]/50">
          <form id="transporter-form" onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-6">
              <h3 className="text-[10px] font-black text-emerald-700 uppercase tracking-[0.2em] border-b border-black/10 pb-2">Datos de Empresa</h3>
              <div className="space-y-2">
                <label className="text-[9px] font-black text-slate-700 bg-[#CCE5CF] px-2 py-0.5 rounded-t-lg uppercase tracking-widest ml-1 inline-block">Empresa</label>
                <input type="text" name="empresa" value={formData.empresa} onChange={handleChange} disabled={isPending} className="w-full px-4 py-4 bg-[#CCE5CF] border-2 border-transparent focus:border-emerald-500 rounded-2xl font-bold text-sm outline-none" required />
              </div>
              <div className="space-y-2">
                <label className="text-[9px] font-black text-slate-700 bg-[#CCE5CF] px-2 py-0.5 rounded-t-lg uppercase tracking-widest ml-1 inline-block">Teléfono</label>
                <input type="tel" name="telefono" value={formData.telefono} onChange={handleChange} disabled={isPending} className="w-full px-4 py-4 bg-[#CCE5CF] border-2 border-transparent focus:border-emerald-500 rounded-2xl font-bold text-sm outline-none" />
              </div>
            </div>
            
            <div className="space-y-6">
              <h3 className="text-[10px] font-black text-emerald-700 uppercase tracking-[0.2em] border-b border-black/10 pb-2">Datos del Vehículo</h3>
              <div className="space-y-2">
                <label className="text-[9px] font-black text-slate-700 bg-[#CCE5CF] px-2 py-0.5 rounded-t-lg uppercase tracking-widest ml-1 inline-block">Patente</label>
                <input type="text" name="patente" value={formData.patente} onChange={handleChange} disabled={isPending} className="w-full px-4 py-4 bg-[#CCE5CF] border-2 border-transparent focus:border-emerald-500 rounded-2xl font-bold text-sm outline-none" />
              </div>
            </div>
          </form>
        </div>
        <footer className="p-4 lg:p-6 bg-white border-t flex justify-end gap-3 shrink-0 shadow-[0_-10px_40px_rgba(0,0,0,0.05)]">
          <button type="button" onClick={onCancel} disabled={isPending} className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-xl active:scale-95 transition-all">Cancelar</button>
          <button 
            type="button" 
            onClick={() => handleSubmit()}
            disabled={isPending}
            className="px-10 py-3 bg-emerald-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-xl active:scale-95 transition-all flex items-center gap-2"
          >
            {isPending ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
            {isPending ? 'Guardando...' : 'Guardar Transportista'}
          </button>
        </footer>
      </div>
    </div>
  );
};

export default TransporterForm;