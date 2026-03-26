import React, { useState, useEffect } from 'react';
import { Save, X, User, MapPin, Building, Briefcase, Truck, Loader2 } from 'lucide-react';

const ClientForm: React.FC<any> = ({ onCancel, onSave, initialData, agents = [], transporters = [] }) => {
  const [formData, setFormData] = useState({ 
    cuit: '', razon_social: '', nombre_comercial: '', direccion: '', 
    telefono: '', localidad: '', horario: '', agente: '', transportista: '' 
  });
  const [isPending, setIsPending] = useState(false);

  useEffect(() => {
    if (initialData) setFormData({
      cuit: initialData.cuit || '', razon_social: initialData.razon_social || '', 
      nombre_comercial: initialData.nombre_comercial || '', direccion: initialData.direccion || '',
      telefono: initialData.telefono || '', localidad: initialData.localidad || '',
      horario: initialData.horario || '', agente: initialData.agente || '', transportista: initialData.transportista || ''
    });
  }, [initialData]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleLocalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPending(true);
    try {
      await onSave({ ...formData, id: initialData?.id });
      onCancel();
    } catch (err) { console.error(err); } finally { setIsPending(false); }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-0 lg:p-4">
      <div className="w-full h-full lg:h-auto lg:max-h-[90vh] lg:max-w-4xl bg-[#FAF3E1] lg:rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col border border-white/20 animate-m3-sheet">
        <header className="px-6 py-5 bg-emerald-700 text-white flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-white/10 rounded-xl"><Building size={20} /></div>
            <h2 className="text-sm font-black uppercase tracking-widest">Ficha de Cliente</h2>
          </div>
          <button onClick={onCancel} className="p-2 hover:bg-emerald-800 rounded-full"><X size={24}/></button>
        </header>

        <form onSubmit={handleLocalSubmit} className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <section className="space-y-4">
              <h3 className="text-[10px] font-black text-emerald-700 uppercase border-b border-emerald-100 pb-2">Fiscal</h3>
              <div className="space-y-3">
                <input name="razon_social" value={formData.razon_social} onChange={handleChange} placeholder="Razón Social *" required className="w-full px-4 py-3 rounded-xl font-bold text-sm bg-white" />
                <input name="nombre_comercial" value={formData.nombre_comercial} onChange={handleChange} placeholder="Nombre Comercial" className="w-full px-4 py-3 rounded-xl font-bold text-sm bg-white" />
                <input name="cuit" value={formData.cuit} onChange={handleChange} placeholder="CUIT" className="w-full px-4 py-3 rounded-xl font-bold text-sm bg-white" />
              </div>
            </section>

            <section className="space-y-4">
              <h3 className="text-[10px] font-black text-emerald-700 uppercase border-b border-emerald-100 pb-2">Ubicación</h3>
              <div className="space-y-3">
                <input name="direccion" value={formData.direccion} onChange={handleChange} placeholder="Dirección" className="w-full px-4 py-3 rounded-xl font-bold text-sm bg-white" />
                <input name="localidad" value={formData.localidad} onChange={handleChange} placeholder="Localidad" className="w-full px-4 py-3 rounded-xl font-bold text-sm bg-white" />
                <input name="telefono" value={formData.telefono} onChange={handleChange} placeholder="Teléfono" className="w-full px-4 py-3 rounded-xl font-bold text-sm bg-white" />
                <input name="horario" value={formData.horario} onChange={handleChange} placeholder="Horario" className="w-full px-4 py-3 rounded-xl font-bold text-sm bg-white" />
              </div>
            </section>
          </div>

          <div className="bg-white/40 p-6 rounded-3xl grid grid-cols-1 md:grid-cols-2 gap-4">
            <select name="agente" value={formData.agente} onChange={handleChange} className="w-full px-4 py-3 rounded-xl font-black text-xs bg-white outline-none">
              <option value="">Sin Agente</option>
              {agents.map((a:any) => <option key={a.id} value={a.nombre}>{a.nombre}</option>)}
            </select>
            <select name="transportista" value={formData.transportista} onChange={handleChange} className="w-full px-4 py-3 rounded-xl font-black text-xs bg-white outline-none">
              <option value="">Reparto Propio</option>
              {transporters.map((t:any) => <option key={t.id} value={t.empresa}>{t.empresa}</option>)}
            </select>
          </div>

          <div className="pt-6 pb-10">
            <button type="submit" disabled={isPending} className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2">
              {isPending ? <Loader2 className="animate-spin" /> : <Save size={18}/>} Guardar Cliente
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ClientForm;