import React, { useState, useEffect, useCallback } from 'react';
import { Save, X, User, Lock, Mail, Shield, Eye, EyeOff, UserPlus } from 'lucide-react';

interface UserFormProps {
  onCancel: () => void;
  onSave: (data: any) => void;
  initialData?: any;
}

const UserForm: React.FC<UserFormProps> = ({ onCancel, onSave, initialData }) => {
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
        password: '',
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
    const payload = isEditing ? { ...formData, id: initialData.id } : formData;
    if (isEditing && !formData.password) {
      delete (payload as any).password;
    }
    onSave(payload);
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
            <UserPlus size={22} />
            <h2 className="text-sm font-black uppercase tracking-widest">
              {isEditing ? 'Editar Usuario' : 'Nuevo Usuario'}
            </h2>
          </div>
          <button onClick={onCancel} className="p-2 hover:bg-emerald-800 rounded-full transition-colors"><X size={24}/></button>
        </header>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 md:p-10 space-y-8 scrollbar-hide bg-[#FAF3E1]/50">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-6">
                <h3 className="text-[10px] font-black text-emerald-700 uppercase tracking-[0.2em] border-b border-black/10 pb-2">Seguridad</h3>
                <div className="space-y-2">
                  <label className="text-[9px] font-black text-slate-700 bg-[#CCE5CF] px-2 py-0.5 rounded-t-lg uppercase tracking-widest ml-1 inline-block">Usuario</label>
                  <input name="username" value={formData.username} onChange={handleChange} className="w-full px-4 py-4 bg-[#CCE5CF] border-2 border-transparent focus:border-emerald-500 rounded-2xl font-bold text-sm outline-none" required />
                </div>
                <div className="space-y-2">
                  <label className="text-[9px] font-black text-slate-700 bg-[#CCE5CF] px-2 py-0.5 rounded-t-lg uppercase tracking-widest ml-1 inline-block">Email</label>
                  <input type="email" name="email" value={formData.email} onChange={handleChange} className="w-full px-4 py-4 bg-[#CCE5CF] border-2 border-transparent focus:border-emerald-500 rounded-2xl font-bold text-sm outline-none" required />
                </div>
                <div className="space-y-2">
                  <label className="text-[9px] font-black text-slate-700 bg-[#CCE5CF] px-2 py-0.5 rounded-t-lg uppercase tracking-widest ml-1 inline-block">Contraseña</label>
                  <div className="relative">
                    <input type={showPassword ? "text" : "password"} name="password" value={formData.password} onChange={handleChange} className="w-full px-4 py-4 bg-[#CCE5CF] border-2 border-transparent focus:border-emerald-500 rounded-2xl font-bold text-sm outline-none" placeholder={isEditing ? "Dejar vacío para no cambiar" : ""} required={!isEditing} />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-emerald-600">
                       {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
                </div>
              </div>
              <div className="space-y-6">
                <h3 className="text-[10px] font-black text-emerald-700 uppercase tracking-[0.2em] border-b border-black/10 pb-2">Perfil</h3>
                <div className="space-y-2">
                  <label className="text-[9px] font-black text-slate-700 bg-[#CCE5CF] px-2 py-0.5 rounded-t-lg uppercase tracking-widest ml-1 inline-block">Nombre</label>
                  <input name="nombre" value={formData.nombre} onChange={handleChange} className="w-full px-4 py-4 bg-[#CCE5CF] border-2 border-transparent focus:border-emerald-500 rounded-2xl font-bold text-sm outline-none" required />
                </div>
                <div className="space-y-2">
                    <label className="text-[9px] font-black text-slate-700 uppercase tracking-widest ml-1">Rol</label>
                    <select name="rol" value={formData.rol} onChange={handleChange} className="w-full px-4 py-4 bg-white border-2 border-transparent focus:border-emerald-500 rounded-2xl font-black text-xs outline-none">
                      <option value="Administrador">Administrador</option>
                      <option value="Vendedor">Vendedor</option>
                      <option value="Logística">Logística</option>
                    </select>
                </div>
              </div>
          </div>
        </form>

        <footer className="p-6 bg-white border-t flex justify-end gap-3 shrink-0 shadow-[0_-10px_40px_rgba(0,0,0,0.05)]">
           <button type="button" onClick={onCancel} className="px-8 py-4 bg-slate-100 text-slate-500 rounded-2xl text-xs font-black uppercase tracking-widest">Cancelar</button>
           <button type="submit" onClick={handleSubmit} className="px-10 py-4 bg-emerald-600 text-white rounded-2xl text-xs font-black uppercase tracking-widest shadow-xl active:scale-95 transition-all">Guardar</button>
        </footer>
      </div>
    </div>
  );
};

export default UserForm;