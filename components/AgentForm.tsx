import React, { useState, useEffect } from 'react';
import { Save, X, Briefcase, Percent, Phone, MapPin, Loader2 } from 'lucide-react';

const AgentForm: React.FC<any> = ({ onCancel, onSave, initialData }) => {
  const [formData, setFormData] = useState({ id: null, nombre: '', zona: '', comision: '', telefono: '', localidad: '' });
  const [isPending, setIsPending] = useState(false);

  useEffect(() => {
    if (initialData) setFormData({
      id: initialData.id || null, nombre: initialData.nombre || '',
      zona: initialData.zona || '', comision: initialData.comision || '',
      telefono: initialData.telefono || '', localidad: initialData.localidad || ''
    });
  }, [initialData]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nombre.trim()) return;
    setIsPending(true);
    try { await onSave(formData); } catch (err) { console.error(err); } finally { setIsPending(false); }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-0 lg:p-4">
      <div className="w-full h-full lg:h-auto lg:max-w-2xl bg-[#FAF3E1] lg:rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col border border-white/20 animate-m3-sheet">
        <header className="px-6 py-5 bg-emerald-700 text-white flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
            <Briefcase size={22} />
            <h2 className="text-sm font-black uppercase tracking-widest">Ficha de Agente</h2>
          </div>
          <button onClick={onCancel} className="p-2 hover:bg-emerald-800 rounded-full"><X size={24}/></button>
        </header>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5 scrollbar-hide">
          <input name="nombre" value={formData.nombre} onChange={handleChange} placeholder="Nombre Completo *" required className="w-full px-5 py-4 bg-white rounded-2xl font-bold text-sm outline-none shadow-sm" />
          <div className="grid grid-cols-2 gap-4">
            <input name="zona" value={formData.zona} onChange={handleChange} placeholder="Zona" className="w-full px-5 py-4 bg-white rounded-2xl font-bold text-sm outline-none shadow-sm" />
            <div className="relative">
              <input name="comision" value={formData.comision} onChange={handleChange} placeholder="Comisión %" className="w-full px-5 py-4 bg-white rounded-2xl font-bold text-sm outline-none shadow-sm" />
              <Percent className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
            </div>
          </div>
          <input name="telefono" value={formData.telefono} onChange={handleChange} placeholder="Teléfono / WhatsApp" className="w-full px-5 py-4 bg-white rounded-2xl font-bold text-sm outline-none shadow-sm" />
          <input name="localidad" value={formData.localidad} onChange={handleChange} placeholder="Localidad" className="w-full px-5 py-4 bg-white rounded-2xl font-bold text-sm outline-none shadow-sm" />

          <div className="pt-10">
            <button type="submit" disabled={isPending} className="w-full py-5 bg-emerald-600 text-white rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-xl flex items-center justify-center gap-2">
              {isPending ? <Loader2 className="animate-spin" /> : <Save size={20} />} Guardar Agente
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AgentForm;