import React, { useState, useEffect, useCallback } from 'react';
import { Save, X, User, MapPin, Percent, Phone, Briefcase } from 'lucide-react';

interface AgentFormProps {
  onCancel: () => void;
  onSave: (data: any) => void;
  initialData?: any;
}

const AgentForm: React.FC<AgentFormProps> = ({ onCancel, onSave, initialData }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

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

  const [formData, setFormData] = useState({
    nombre: '',
    zona: '',
    comision: '',
    telefono: '',
    localidad: ''
  });

  useEffect(() => {
    if (initialData) {
      const commissionVal = initialData.comision 
        ? initialData.comision.toString().replace('%', '') 
        : '';
      setFormData({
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-md">
      <div 
        className="w-full max-w-3xl bg-[#FAF3E1] rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col border border-white/20"
        style={{
          position: 'absolute',
          left: position.x,
          top: position.y,
          cursor: isDragging ? 'grabbing' : 'default'
        }}
      >
        <header 
          className="h-16 px-6 py-4 bg-emerald-700 text-white flex justify-between items-center shrink-0 shadow-lg cursor-move"
          onMouseDown={handleMouseDown}
        >
          <div className="flex items-center gap-3">
            <Briefcase size={22} />
            <h2 className="text-sm font-black uppercase tracking-widest">
              {initialData ? 'Editar Agente' : 'Nuevo Agente'}
            </h2>
          </div>
          <button onClick={onCancel} className="p-2 hover:bg-emerald-800 rounded-full transition-colors"><X size={24}/></button>
        </header>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 lg:p-8 space-y-6 scrollbar-hide bg-[#FAF3E1]/50">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-6">
                <h3 className="text-[10px] font-black text-emerald-700 uppercase tracking-[0.2em] border-b border-black/10 pb-2">Perfil</h3>
                <div className="space-y-2">
                  <label className="text-[9px] font-black text-slate-700 bg-[#CCE5CF] px-2 py-0.5 rounded-t-lg uppercase tracking-widest ml-1 inline-block">Nombre</label>
                  <input name="nombre" value={formData.nombre} onChange={handleChange} className="w-full px-4 py-4 bg-[#CCE5CF] border-2 border-transparent focus:border-emerald-500 rounded-2xl font-bold text-sm outline-none" required />
                </div>
                <div className="bg-[#CCE5CF] p-5 rounded-[2rem] space-y-5">
                    <div className="space-y-1">
                        <label className="text-[9px] font-black text-slate-700 uppercase tracking-widest ml-1">Zona</label>
                        <input type="text" name="zona" value={formData.zona} onChange={handleChange} className="w-full px-5 py-4 bg-white/80 border-2 border-transparent rounded-2xl font-black text-sm outline-none" />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[9px] font-black text-slate-700 uppercase tracking-widest ml-1">Comisión (%)</label>
                        <input type="number" name="comision" value={formData.comision} onChange={handleChange} className="w-full px-5 py-4 bg-white/80 border-2 border-transparent rounded-2xl font-black text-sm outline-none" placeholder="0.00" />
                    </div>
                </div>
              </div>
              <div className="space-y-6">
                <h3 className="text-[10px] font-black text-emerald-700 uppercase tracking-[0.2em] border-b border-black/10 pb-2">Contacto</h3>
                <div className="space-y-2">
                  <label className="text-[9px] font-black text-slate-700 bg-[#CCE5CF] px-2 py-0.5 rounded-t-lg uppercase tracking-widest ml-1 inline-block">Teléfono</label>
                  <input type="tel" name="telefono" value={formData.telefono} onChange={handleChange} className="w-full px-4 py-4 bg-[#CCE5CF] border-2 border-transparent focus:border-emerald-500 rounded-2xl font-bold text-sm outline-none" />
                </div>
              </div>
          </div>
        </form>
        <footer className="p-4 lg:p-6 bg-white border-t flex justify-end gap-3 shrink-0 shadow-[0_-10px_40px_rgba(0,0,0,0.05)]">
          <button type="button" onClick={onCancel} className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-xl active:scale-95 transition-all">Cancelar</button>
          <button type="submit" className="px-6 py-3 bg-emerald-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-xl active:scale-95 transition-all">Guardar Agente</button>
        </footer>
      </div>
    </div>
  );
};

export default AgentForm;