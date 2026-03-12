
import React, { useState, useEffect } from 'react';
import { Save, X, User, Lock, Mail, Shield, Eye, EyeOff, UserPlus, Info } from 'lucide-react';

interface UserFormProps {
  onCancel: () => void;
  onSave: (data: any) => void;
  initialData?: any;
}

const UserForm: React.FC<UserFormProps> = ({ onCancel, onSave, initialData }) => {
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    email: '',
    nombre: '',
    rol: 'Vendedor'
  });
  
  const [showPassword, setShowPassword] = useState(false);
  const isEditing = !!initialData;

  useEffect(() => {
    if (initialData) {
      setFormData({
        username: initialData.username || '',
        password: initialData.password || '',
        email: initialData.email || '',
        nombre: initialData.nombre || '',
        rol: initialData.rol || 'Vendedor'
      });
    }
  }, [initialData]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Enviamos el ID si estamos editando para asegurar que la capa App lo reciba correctamente
    const payload = isEditing ? { ...formData, id: initialData.id } : formData;
    
    // Si la contraseña está vacía en edición, no la enviamos para no sobreescribir con cadena vacía
    if (isEditing && !formData.password) {
      delete (payload as any).password;
    }

    onSave(payload);
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-md flex items-center justify-center p-0 lg:p-8 animate-m3-sheet">
      <div className="w-full h-full lg:max-w-3xl lg:h-auto bg-[#FAF3E1] lg:rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col relative border border-white/20">
        <header className="h-16 px-6 py-4 bg-emerald-700 text-white flex justify-between items-center shrink-0 shadow-lg">
          <div className="flex items-center gap-3">
            <UserPlus size={22} />
            <h2 className="text-sm font-black uppercase tracking-widest">
              {isEditing ? 'Editar Perfil de Usuario' : 'Nuevo Usuario de Sistema'}
            </h2>
          </div>
          <div className="flex gap-2">
              <button onClick={handleSubmit} className="bg-white text-emerald-700 px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-xl active:scale-95 transition-all">Guardar</button>
              <button onClick={onCancel} className="p-2 hover:bg-emerald-800 rounded-full transition-colors"><X size={24}/></button>
          </div>
        </header>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 md:p-10 space-y-8 scrollbar-hide bg-[#FAF3E1]/50 pb-24">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-6">
                <h3 className="text-[10px] font-black text-emerald-700 uppercase tracking-[0.2em] border-b border-black/10 pb-2">Seguridad y Acceso</h3>
                
                <div className="space-y-2">
                  <label className="text-[9px] font-black text-slate-700 bg-[#CCE5CF] px-2 py-0.5 rounded-t-lg uppercase tracking-widest ml-1 inline-block">Nombre de Usuario (Login)</label>
                  <div className="relative">
                    <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" />
                    <input name="username" value={formData.username} onChange={handleChange} className="w-full pl-11 pr-4 py-4 bg-[#CCE5CF] border-2 border-transparent focus:border-emerald-500 rounded-2xl rounded-tl-none font-bold text-sm outline-none transition-all shadow-inner" required />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[9px] font-black text-slate-700 bg-[#CCE5CF] px-2 py-0.5 rounded-t-lg uppercase tracking-widest ml-1 inline-block">Email Corporativo</label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" />
                    <input type="email" name="email" value={formData.email} onChange={handleChange} className={`w-full pl-11 pr-4 py-4 bg-[#CCE5CF] border-2 border-transparent focus:border-emerald-500 rounded-2xl rounded-tl-none font-bold text-sm outline-none transition-all shadow-inner ${isEditing ? 'opacity-60 cursor-not-allowed' : ''}`} required disabled={isEditing} />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[9px] font-black text-slate-700 bg-[#CCE5CF] px-2 py-0.5 rounded-t-lg uppercase tracking-widest ml-1 inline-block">Contraseña {isEditing && '(Opcional para cambio)'}</label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" />
                    <input type={showPassword ? "text" : "password"} name="password" value={formData.password} onChange={handleChange} className="w-full pl-11 pr-14 py-4 bg-[#CCE5CF] border-2 border-transparent focus:border-emerald-500 rounded-2xl rounded-tl-none font-bold text-sm outline-none transition-all shadow-inner" placeholder={isEditing ? "••••••••" : ""} required={!isEditing} />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-emerald-600 hover:text-emerald-800 transition-colors">
                       {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <h3 className="text-[10px] font-black text-emerald-700 uppercase tracking-[0.2em] border-b border-black/10 pb-2">Perfil Público y Rol</h3>

                <div className="space-y-2">
                  <label className="text-[9px] font-black text-slate-700 bg-[#CCE5CF] px-2 py-0.5 rounded-t-lg uppercase tracking-widest ml-1 inline-block">Nombre para Pantalla</label>
                  <div className="relative">
                    <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" />
                    <input name="nombre" value={formData.nombre} onChange={handleChange} className="w-full pl-11 pr-4 py-4 bg-[#CCE5CF] border-2 border-transparent focus:border-emerald-500 rounded-2xl rounded-tl-none font-bold text-sm outline-none transition-all shadow-inner" required />
                  </div>
                </div>

                <div className="bg-[#CCE5CF] p-5 rounded-[2rem] shadow-inner border border-black/5 space-y-2">
                    <label className="text-[9px] font-black text-slate-700 uppercase tracking-widest ml-1">Rol y Nivel de Acceso</label>
                    <div className="relative">
                        <Shield size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-700" />
                        <select name="rol" value={formData.rol} onChange={handleChange} className="w-full pl-11 pr-4 py-4 bg-white/80 border-2 border-transparent focus:border-emerald-500 rounded-2xl font-black text-xs outline-none shadow-sm appearance-none">
                          <option value="Administrador">Administrador</option>
                          <option value="Vendedor">Vendedor</option>
                          <option value="Vendedor Depósito">Vendedor Depósito</option>
                          <option value="Logística">Logística</option>
                        </select>
                    </div>
                </div>
              </div>
          </div>
        </form>

        <footer className="p-6 bg-white border-t flex justify-end gap-3 shrink-0 shadow-[0_-10px_40px_rgba(0,0,0,0.05)]">
           <button type="button" onClick={onCancel} className="px-8 py-4 bg-slate-100 text-slate-500 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-slate-200 transition-all">Cancelar</button>
           <button type="submit" onClick={handleSubmit} className="px-10 py-4 bg-emerald-600 text-white rounded-2xl text-xs font-black uppercase tracking-widest shadow-xl shadow-emerald-100 active:scale-95 transition-all">Guardar Cambios</button>
        </footer>
      </div>
    </div>
  );
};

export default UserForm;
