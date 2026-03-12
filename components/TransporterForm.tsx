
import React, { useState, useEffect } from 'react';
import { Save, X, Truck, Phone, FileText, Briefcase } from 'lucide-react';

interface TransporterFormProps {
  onCancel: () => void;
  onSave: (data: any) => void;
  initialData?: any;
}

const TransporterForm: React.FC<TransporterFormProps> = ({ onCancel, onSave, initialData }) => {
  const [formData, setFormData] = useState({
    empresa: '',
    telefono: '',
    patente: ''
  });

  useEffect(() => {
    if (initialData) {
      setFormData({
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log("🚚 Guardando transportista:", formData);
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-md flex items-center justify-center p-4 lg:p-8 animate-m3-sheet">
      <div className="w-full max-w-4xl max-h-[90vh] lg:h-auto bg-[#FAF3E1] lg:rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col relative border border-white/20">
        <header className="h-16 px-6 bg-emerald-700 text-white flex justify-between items-center shrink-0 shadow-lg">
          <div className="flex items-center gap-3">
            <Truck size={22} />
            <h2 className="text-sm font-black uppercase tracking-widest">
              {initialData ? 'Editar Transportista' : 'Nuevo Transportista'}
            </h2>
          </div>
          <button onClick={onCancel} className="p-2 hover:bg-emerald-800 rounded-full transition-colors"><X size={24}/></button>
        </header>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 lg:p-8 space-y-6 scrollbar-hide bg-[#FAF3E1]/50">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-6">
              <h3 className="text-[10px] font-black text-emerald-700 uppercase tracking-[0.2em] border-b border-black/10 pb-2">Datos de Empresa</h3>
              <div className="space-y-2">
                <label className="text-[9px] font-black text-slate-700 bg-[#CCE5CF] px-2 py-0.5 rounded-t-lg uppercase tracking-widest ml-1 inline-block">Empresa</label>
                <div className="relative">
                  <Truck size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" />
                  <input type="text" name="empresa" value={formData.empresa} onChange={handleChange} className="w-full pl-11 pr-4 py-4 bg-[#CCE5CF] border-2 border-transparent focus:border-emerald-500 rounded-2xl font-bold text-sm outline-none" required />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[9px] font-black text-slate-700 bg-[#CCE5CF] px-2 py-0.5 rounded-t-lg uppercase tracking-widest ml-1 inline-block">Teléfono</label>
                <div className="relative">
                  <Phone size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" />
                  <input type="tel" name="telefono" value={formData.telefono} onChange={handleChange} className="w-full pl-11 pr-4 py-4 bg-[#CCE5CF] border-2 border-transparent focus:border-emerald-500 rounded-2xl font-bold text-sm outline-none" />
                </div>
              </div>
            </div>
            
            <div className="space-y-6">
              <h3 className="text-[10px] font-black text-emerald-700 uppercase tracking-[0.2em] border-b border-black/10 pb-2">Datos del Vehículo</h3>
              <div className="space-y-2">
                <label className="text-[9px] font-black text-slate-700 bg-[#CCE5CF] px-2 py-0.5 rounded-t-lg uppercase tracking-widest ml-1 inline-block">Patente</label>
                <div className="relative">
                  <FileText size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" />
                  <input type="text" name="patente" value={formData.patente} onChange={handleChange} className="w-full pl-11 pr-4 py-4 bg-[#CCE5CF] border-2 border-transparent focus:border-emerald-500 rounded-2xl font-bold text-sm outline-none" />
                </div>
              </div>
            </div>
          </div>
        </form>
        <footer className="p-4 lg:p-6 bg-white border-t flex justify-end gap-3 shrink-0 shadow-[0_-10px_40px_rgba(0,0,0,0.05)]">
          <button type="button" onClick={onCancel} className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-xl active:scale-95 transition-all">Cancelar</button>
          <button type="submit" className="px-6 py-3 bg-emerald-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-xl active:scale-95 transition-all">Guardar Transportista</button>
        </footer>
      </div>
    </div>
  );
};

export default TransporterForm;
