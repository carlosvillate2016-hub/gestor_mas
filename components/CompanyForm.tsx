import React, { useState, useEffect } from 'react';
import { 
  Building, Save, Phone, MapPin, 
  CheckCircle2, Loader2, Globe, Briefcase, Edit2, AlertCircle
} from 'lucide-react';

interface CompanyFormProps {
  session: any;
  addToast: (msg: string, type?: 'success' | 'error') => void;
}

const CompanyForm: React.FC<CompanyFormProps> = ({ session, addToast }) => {
  const [formData, setFormData] = useState({ 
    nombre: '', 
    direccion: '', 
    telefono: '', 
    localidad: '', 
    actividad: '' 
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => { 
    if (session?.admin_id) loadCompanyData(); 
  }, [session]);

  const loadCompanyData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`./api.php?action=fetch&table=empresa&admin_id=${session.admin_id}`);
      if (!res.ok) throw new Error('Error al obtener datos');
      const data = await res.json();
      
      if (data.error) throw new Error(data.error);
      
      if (Array.isArray(data) && data.length > 0) {
        const company = data[0];
        setFormData({
          nombre: company.nombre || '',
          direccion: company.direccion || '',
          telefono: company.telefono || '',
          localidad: company.localidad || '',
          actividad: company.actividad || ''
        });
        setIsEditing(false);
      } else {
        setIsEditing(true);
      }
    } catch (e) { 
      console.error('Error cargando empresa:', e);
      addToast('No se pudieron cargar los datos de la empresa', 'error');
    } finally { 
      setIsLoading(false); 
    }
  };

  const handleSave = async () => {
    if (!session?.admin_id) return;
    setIsSaving(true);
    try {
      const res = await fetch(`./api.php?action=save&table=empresa&admin_id=${session.admin_id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const result = await res.json();
      
      if (result.error) throw new Error(result.error);
            setIsEditing(false);
      addToast('Datos de empresa actualizados correctamente.', 'success');
      loadCompanyData(); // Refresh data after save
    } catch (e: any) { 
      console.error('Error al guardar empresa:', e);
      addToast('Error al guardar: ' + e.message, 'error');
    } finally { 
      setIsSaving(false); 
    }
  };

  if (isLoading) return (
    <div className="h-96 flex flex-col items-center justify-center gap-4">
      <Loader2 className="animate-spin text-emerald-600" size={48} />
      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
        Cargando perfil corporativo...
      </p>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-m3-sheet pb-32">
      <header className="bg-emerald-700 p-8 rounded-[2.5rem] text-white shadow-xl flex justify-between items-center relative overflow-hidden">
        <div className="flex items-center gap-5 z-10">
          <div className="p-4 bg-white/20 rounded-3xl backdrop-blur-md">
            <Building size={32}/>
          </div>
          <div>
            <h2 className="text-2xl font-black tracking-tighter uppercase">Perfil de Empresa</h2>
          </div>
        </div>
        <button 
          onClick={isEditing ? handleSave : () => setIsEditing(true)} 
          className="px-8 py-4 bg-white text-emerald-700 rounded-2xl font-black text-xs uppercase shadow-xl z-10 active:scale-95 transition-all"
        >
           {isSaving ? <Loader2 className="animate-spin" /> : (isEditing ? 'Sincronizar' : 'Modificar Datos')}
        </button>
      </header>

      <div className="bg-white p-8 lg:p-12 rounded-[3.5rem] shadow-xl border border-black/5 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          <div className="space-y-1 md:col-span-2">
            <label className="text-[9px] font-black text-slate-400 uppercase ml-4">Nombre de la Empresa</label>
            <input 
              type="text" 
              value={formData.nombre} 
              onChange={e => setFormData({...formData, nombre: e.target.value})} 
              disabled={!isEditing}               className="w-full px-6 py-5 rounded-[2rem] font-black text-sm outline-none border-2 border-slate-50 focus:border-emerald-500 disabled:bg-slate-50 disabled:text-slate-400 transition-all" 
              placeholder="Nombre Comercial"             />
          </div>
          <div className="space-y-1">
            <label className="text-[9px] font-black text-slate-400 uppercase ml-4">Dirección</label>
            <input 
              type="text" 
              value={formData.direccion}               onChange={e => setFormData({...formData, direccion: e.target.value})} 
              disabled={!isEditing} 
              className="w-full px-6 py-5 rounded-[2rem] font-black text-sm outline-none border-2 border-slate-50 focus:border-emerald-500 disabled:bg-slate-50 disabled:text-slate-400 transition-all" 
              placeholder="Calle y Número" 
            />
          </div>
          <div className="space-y-1">
            <label className="text-[9px] font-black text-slate-400 uppercase ml-4">Localidad</label>
            <input 
              type="text" 
              value={formData.localidad} 
              onChange={e => setFormData({...formData, localidad: e.target.value})} 
              disabled={!isEditing} 
              className="w-full px-6 py-5 rounded-[2rem] font-black text-sm outline-none border-2 border-slate-50 focus:border-emerald-500 disabled:bg-slate-50 disabled:text-slate-400 transition-all" 
              placeholder="Ciudad / Provincia" 
            />
          </div>
          <div className="space-y-1">
            <label className="text-[9px] font-black text-slate-400 uppercase ml-4">Teléfono de Contacto</label>
            <input 
              type="text" 
              value={formData.telefono} 
              onChange={e => setFormData({...formData, telefono: e.target.value})} 
              disabled={!isEditing} 
              className="w-full px-6 py-5 rounded-[2rem] font-black text-sm outline-none border-2 border-slate-50 focus:border-emerald-500 disabled:bg-slate-50 disabled:text-slate-400 transition-all" 
              placeholder="WhatsApp / Fijo" 
            />
          </div>
          <div className="space-y-1">
            <label className="text-[9px] font-black text-slate-400 uppercase ml-4">Actividad Principal</label>
            <input 
              type="text" 
              value={formData.actividad} 
              onChange={e => setFormData({...formData, actividad: e.target.value})} 
              disabled={!isEditing} 
              className="w-full px-6 py-5 rounded-[2rem] font-black text-sm outline-none border-2 border-slate-50 focus:border-emerald-500 disabled:bg-slate-50 disabled:text-slate-400 transition-all" 
              placeholder="Rubro del negocio" 
            />
          </div>
        </div>
        {!isEditing && (
           <div className="flex items-center gap-3 p-6 bg-slate-50 rounded-[2rem] border border-black/5">
              <AlertCircle className="text-emerald-600" size={20} />
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                Los datos mostrados arriba se utilizan automáticamente en la generación de PDFs y reportes.
              </p>
           </div>
        )}
      </div>
    </div>
  );
};

export default CompanyForm;