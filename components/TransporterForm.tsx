import React, { useState, useEffect } from 'react';
import { Save, X, Truck, Phone, Loader2 } from 'lucide-react';

const TransporterForm: React.FC<any> = ({ onCancel, onSave, initialData }) => {
  const [formData, setFormData] = useState({ id: null, empresa: '', telefono: '', patente: '' });
  const [isPending, setIsPending] = useState(false);

  useEffect(() => {
    if (initialData) setFormData({
      id: initialData.id || null, empresa: initialData.empresa || '',
      telefono: initialData.telefono || '', patente: initialData.patente || ''
    });
  }, [initialData]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.empresa.trim()) return alert("Empresa obligatoria");
    setIsPending(true);
    try { await onSave(formData); } catch (err) { console.error(err); } finally { setIsPending(false); }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-0 lg:p-4">
      <div className="w-full h-full lg:h-auto lg:max-w-2xl bg-[#FAF3E1] lg:rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col border border-white/20 animate-m3-sheet">
        <header className="px-6 py-5 bg-emerald-700 text-white flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
            <Truck size={22} />
            <h2 className="text-sm font-black uppercase tracking-widest">Transportista</h2>
          </div>
          <button onClick={onCancel} className="p-2 hover:bg-emerald-800 rounded-full transition-colors"><X size={24}/></button>
        </header>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide">
          <div className="space-y-4">
            <input name="empresa" value={formData.empresa} onChange={handleChange} placeholder="Nombre de la Empresa *" required className="w-full px-5 py-4 bg-white rounded-2xl font-bold text-sm outline-none shadow-sm" />
            <input name="telefono" value={formData.telefono} onChange={handleChange} placeholder="Teléfono" className="w-full px-5 py-4 bg-white rounded-2xl font-bold text-sm outline-none shadow-sm" />
            <input name="patente" value={formData.patente} onChange={handleChange} placeholder="Patente / Dominio" className="w-full px-5 py-4 bg-white rounded-2xl font-bold text-sm outline-none shadow-sm" />
          </div>

          <div className="pt-10">
            <button type="submit" disabled={isPending} className="w-full py-5 bg-emerald-600 text-white rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-xl flex items-center justify-center gap-2">
              {isPending ? <Loader2 className="animate-spin" /> : <Save size={20} />} Guardar Transportista
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TransporterForm;