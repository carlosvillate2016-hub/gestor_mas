import React, { useState, useEffect } from 'react';
import { Loader2, Eye, EyeOff, UserPlus, LogIn, Database, AlertCircle, Truck, ShoppingCart } from 'lucide-react';

interface LoginFormProps {
  onLoginSuccess: (user: any) => void;
  error?: string | null;
}

const LoginForm: React.FC<LoginFormProps> = ({ onLoginSuccess, error }) => {
  const [formData, setFormData] = useState({ 
    email: '', 
    password: '', 
    nombre: '', 
    rol: '',
    admin_id_asignado: '',
    isAdminCreation: false,
    admin_code: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isLogin, setIsLogin] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(error || null);
  const [administradores, setAdministradores] = useState<Array<{id: string, nombre: string, email: string}>>([]);
  const [showPassword, setShowPassword] = useState(false);

  const getSecureApiUrl = (action: string) => {
    const base = window.location.origin;
    return `${base}/api.php?action=${action}`;
  };

  useEffect(() => {
    if (!isLogin) {
      loadAdministradores();
    }
  }, [isLogin]);

  const loadAdministradores = async () => {
    try {
      const url = getSecureApiUrl('get_administradores');
      const response = await fetch(url);
      if (response.ok) {
        const result = await response.json();
        if (result.success) setAdministradores(result.data);
      }
    } catch (err) {
      console.error("Error al cargar administradores:", err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.email || !formData.password) {
      setErrorMsg("Por favor complete todos los campos");
      return;
    }

    if (!isLogin && !formData.isAdminCreation) {
      if (!formData.rol) {
        setErrorMsg("Debe seleccionar un rol (Vendedor o Logística)");
        return;
      }
      if (!formData.admin_id_asignado) {
        setErrorMsg("Debe seleccionar un administrador");
        return;
      }
    }

    setIsLoading(true);
    setErrorMsg(null);
    
    try {
      const action = isLogin ? 'login' : 'signup';
      const apiUrl = getSecureApiUrl(action);
      
      const payload = {
        email: formData.email.trim(),
        password: formData.password.trim(),
        nombre: formData.nombre.trim(),
        rol: formData.isAdminCreation ? 'Administrador' : formData.rol,
        admin_code: formData.admin_code.trim(),
        admin_id_asignado: formData.admin_id_asignado
      };

      const response = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      
      const result = await response.json();
      
      if (response.ok) {
        if (isLogin) {
          onLoginSuccess(result);
        } else {
          alert("¡Cuenta creada con éxito! Ahora puede ingresar.");
          setIsLogin(true);
          setFormData({ email: '', password: '', nombre: '', rol: '', admin_id_asignado: '', isAdminCreation: false, admin_code: '' });
        }
      } else {
        throw new Error(result.error || "Error en la operación");
      }
    } catch (err: any) { 
      setErrorMsg(err.message); 
    } finally { 
      setIsLoading(false); 
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#F3CF7A] p-4 lg:p-10">
      <div className="bg-white max-w-lg w-full rounded-[3.5rem] shadow-[0_30px_100px_rgba(0,0,0,0.15)] overflow-hidden animate-m3-sheet border border-white/50">
        <div className={`p-12 text-center text-white transition-colors duration-500 ${isLogin ? 'bg-emerald-600' : 'bg-slate-900'}`}>
          <div className="w-24 h-24 bg-white rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl overflow-hidden p-2">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" className="w-full h-full">
              <rect width="512" height="512" rx="128" fill="#059669"/>
              <circle cx="256" cy="160" r="65" fill="white"/>
              <path d="M100 450 v-30 c0-80 60-140 140-140 h30 c80 0 140 60 140 140 v30" fill="white"/>
              <rect x="310" y="280" width="120" height="160" rx="10" fill="#FAF3E1" stroke="#059669" strokeWidth="8"/>
              <path d="M335 320 h70 M335 355 h70 M335 390 h70" stroke="#059669" strokeWidth="6" strokeLinecap="round"/>
              <text x="230" y="415" font-family="Arial" font-weight="900" font-size="100" fill="#059669" text-anchor="middle">GM</text>
            </svg>
          </div>
          <h1 className="text-3xl font-black uppercase tracking-tighter">GESTOR-MAS</h1>
          <div className="flex items-center justify-center gap-2 mt-2 opacity-70">
            <Database size={14} />
            <span className="text-[10px] font-black uppercase tracking-widest">Sincronización MySQL</span>
          </div>
        </div>
        <div className="p-8 lg:p-12">
          {errorMsg && (
            <div className="mb-8 bg-rose-50 border-2 border-rose-100 text-rose-700 p-5 rounded-2xl flex items-start gap-4">
              <AlertCircle size={24} className="shrink-0" />
              <p className="text-xs font-bold">{errorMsg}</p>
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-5">
            {!isLogin && (
              <>
                <input type="text" value={formData.nombre} onChange={e => setFormData({...formData, nombre: e.target.value})} className="w-full px-6 py-5 bg-gray-50 border-2 border-transparent focus:border-emerald-500 rounded-2xl outline-none font-black text-sm" placeholder="Nombre Completo" required />
                
                <div className="flex items-center space-x-2 px-2">
                  <input type="checkbox" id="adminCreation" checked={formData.isAdminCreation} onChange={e => setFormData({...formData, isAdminCreation: e.target.checked, rol: e.target.checked ? 'Administrador' : '', admin_id_asignado: ''})} className="w-4 h-4 accent-emerald-600" />
                  <label htmlFor="adminCreation" className="text-sm font-bold text-slate-600">Crear como administrador</label>
                </div>
                
                {formData.isAdminCreation ? (
                  <input type="text" value={formData.admin_code} onChange={e => setFormData({...formData, admin_code: e.target.value})} className="w-full px-6 py-5 bg-gray-50 border-2 border-transparent focus:border-emerald-500 rounded-2xl outline-none font-black text-sm" placeholder="Código de verificación" required />
                ) : (
                  <>
                    <div>
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2 mb-2 block">Seleccione su Rol</label>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setFormData({...formData, rol: 'Vendedor'})}
                          className={`flex flex-col items-center gap-2 p-5 rounded-2xl border-2 transition-all duration-300 ${
                            formData.rol === 'Vendedor'
                              ? 'border-emerald-500 bg-emerald-50 shadow-lg scale-[1.02]'
                              : 'border-transparent bg-gray-50 hover:border-gray-200'
                          }`}
                        >
                          <ShoppingCart size={28} className={formData.rol === 'Vendedor' ? 'text-emerald-600' : 'text-slate-400'} />
                          <span className={`text-xs font-black uppercase tracking-widest ${formData.rol === 'Vendedor' ? 'text-emerald-700' : 'text-slate-500'}`}>Vendedor</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormData({...formData, rol: 'Logística'})}
                          className={`flex flex-col items-center gap-2 p-5 rounded-2xl border-2 transition-all duration-300 ${
                            formData.rol === 'Logística'
                              ? 'border-emerald-500 bg-emerald-50 shadow-lg scale-[1.02]'
                              : 'border-transparent bg-gray-50 hover:border-gray-200'
                          }`}
                        >
                          <Truck size={28} className={formData.rol === 'Logística' ? 'text-emerald-600' : 'text-slate-400'} />
                          <span className={`text-xs font-black uppercase tracking-widest ${formData.rol === 'Logística' ? 'text-emerald-700' : 'text-slate-500'}`}>Logística</span>
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2 mb-2 block">Administrador Asignado</label>
                      <select 
                        value={formData.admin_id_asignado} 
                        onChange={e => setFormData({...formData, admin_id_asignado: e.target.value})} 
                        className="w-full px-6 py-5 bg-gray-50 border-2 border-transparent focus:border-emerald-500 rounded-2xl outline-none font-black text-sm" 
                        required
                      >
                        <option value="">Seleccione un Administrador</option>
                        {administradores.map(admin => (
                          <option key={admin.id} value={admin.id}>{admin.nombre} ({admin.email})</option>
                        ))}
                      </select>
                    </div>
                  </>
                )}
              </>
            )}
            <input type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full px-6 py-5 bg-gray-50 border-2 border-transparent focus:border-emerald-500 rounded-2xl outline-none font-black text-sm" placeholder="Email o Usuario" required />
            
            <div className="relative">
              <input type={showPassword ? "text" : "password"} value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} className="w-full px-6 py-5 bg-gray-50 border-2 border-transparent focus:border-emerald-500 rounded-2xl outline-none font-black text-sm" placeholder="Contraseña" required />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-400">
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
            
            <button type="submit" disabled={isLoading} className={`w-full py-5 rounded-[2rem] font-black text-white uppercase tracking-widest shadow-2xl flex items-center justify-center gap-3 active:scale-95 transition-all mt-4 ${isLogin ? 'bg-emerald-600' : 'bg-slate-900'}`}>
              {isLoading ? <Loader2 className="animate-spin" /> : (isLogin ? <LogIn size={20} /> : <UserPlus size={20} />)}
              {isLoading ? 'Conectando...' : (isLogin ? 'Entrar' : 'Registrarse')}
            </button>
            
            <button type="button" onClick={() => { setIsLogin(!isLogin); setErrorMsg(null); }} className="w-full text-[10px] font-black uppercase text-slate-400 hover:text-emerald-600 transition-colors mt-6 tracking-widest">
              {isLogin ? '¿No tienes cuenta? Regístrate' : '¿Ya tienes cuenta? Inicia sesión'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default LoginForm;
