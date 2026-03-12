
import React, { useState, useEffect } from 'react';
import { Fingerprint, ShieldCheck, AlertCircle, Trash2, CheckCircle2, Smartphone, Loader2, Cloud } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

const BiometricConfig: React.FC = () => {
  const [isSupported, setIsSupported] = useState<boolean | null>(null);
  const [isRegistered, setIsRegistered] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<{ type: 'info' | 'error' | 'success', message: string }>({ 
    type: 'info', 
    message: 'Configure su acceso biométrico para ingresos rápidos vinculados a su cuenta.' 
  });

  useEffect(() => {
    if (window.PublicKeyCredential) {
      PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
        .then(supported => setIsSupported(supported))
        .catch(() => setIsSupported(false));
    } else {
      setIsSupported(false);
    }
    checkBiometricStatus();
  }, []);

  const checkBiometricStatus = async () => {
    const { data: { user } } = await (supabase.auth as any).getUser();
    if (user) {
      const { data } = await supabase.from('usuarios').select('biometric_enabled').eq('id', user.id).single();
      setIsRegistered(!!data?.biometric_enabled);
    }
  };

  const handleEnroll = async () => {
    const { data: { user } } = await (supabase.auth as any).getUser();
    if (!user) {
      setStatus({ type: 'error', message: 'Debe estar autenticado para registrar biometría.' });
      return;
    }

    setIsLoading(true);
    setStatus({ type: 'info', message: 'Invocando sensor biométrico...' });
    
    try {
      const challenge = new Uint8Array(32);
      window.crypto.getRandomValues(challenge);
      const userId = new TextEncoder().encode(user.id);

      const options: any = {
        publicKey: {
          challenge,
          rp: { name: "GESTOR-MAS", id: window.location.hostname },
          user: {
            id: userId,
            name: user.email || "usuario",
            displayName: user.email || "Usuario Gestor"
          },
          pubKeyCredParams: [{ alg: -7, type: "public-key" }],
          authenticatorSelection: {
            authenticatorAttachment: "platform",
            userVerification: "required",
            residentKey: "required"
          },
          timeout: 60000,
          attestation: "none"
        }
      };

      const credential: any = await navigator.credentials.create(options);

      if (credential) {
        const { error } = await supabase
          .from('usuarios')
          .update({ 
            biometric_id: credential.id, 
            biometric_enabled: true 
          })
          .eq('id', user.id);

        if (error) throw error;

        // Guardar email para el login
        localStorage.setItem('gm_biometric_enabled', 'true');
        localStorage.setItem('gm_biometric_email', user.email);
        localStorage.setItem('gm_biometric_domain', window.location.hostname);
        
        setIsRegistered(true);
        setStatus({ type: 'success', message: '¡Huella vinculada con éxito! Ya puede usarla para entrar sin contraseña.' });
      }
    } catch (err: any) {
      console.error(err);
      setStatus({ type: 'error', message: `Error: ${err.message}` });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemove = async () => {
    const { data: { user } } = await (supabase.auth as any).getUser();
    if (!user) return;

    if (confirm('¿Desea desvincular el acceso por huella de su cuenta?')) {
      setIsLoading(true);
      const { error } = await supabase
        .from('usuarios')
        .update({ biometric_id: null, biometric_enabled: false })
        .eq('id', user.id);

      if (!error) {
        localStorage.removeItem('gm_biometric_enabled');
        localStorage.removeItem('gm_biometric_email');
        localStorage.removeItem('gm_biometric_domain');
        setIsRegistered(false);
        setStatus({ type: 'info', message: 'Huella desvinculada del servidor exitosamente.' });
      } else {
        setStatus({ type: 'error', message: 'No se pudo eliminar la huella del servidor.' });
      }
      setIsLoading(false);
    }
  };

  if (isSupported === false) {
    return (
      <div className="bg-[#FAF3E1] p-10 rounded-[3rem] border-2 border-dashed border-red-200 text-center space-y-4">
        <AlertCircle size={48} className="mx-auto text-red-500" />
        <h2 className="text-xl font-black text-slate-800 uppercase">Hardware no compatible</h2>
        <p className="text-slate-500 text-xs font-bold px-10">Su dispositivo no soporta autenticación biométrica WebAuthn.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-m3">
      <header className="bg-[#CCE5CF] p-6 rounded-[2rem] flex items-center gap-4 border border-black/5 elevation-1">
        <div className="p-4 bg-emerald-600 text-white rounded-2xl">
          <Fingerprint size={24} />
        </div>
        <div>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight">Acceso Rápido</h2>
          <p className="text-[10px] font-black text-emerald-800 uppercase tracking-widest">Biometría Activa</p>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#FAF3E1] p-8 rounded-[3rem] border border-black/5 flex flex-col items-center text-center space-y-6 elevation-1">
          <div className={`w-24 h-24 rounded-[2.5rem] flex items-center justify-center transition-all ${isRegistered ? 'bg-emerald-600 text-white shadow-lg' : 'bg-[#CCE5CF] text-slate-400'}`}>
            {isLoading ? <Loader2 size={40} className="animate-spin" /> : <Fingerprint size={48} />}
          </div>
          
          <div className="space-y-2">
            <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight">
              {isRegistered ? 'Huella Registrada' : 'Vincular Huella'}
            </h3>
            <p className="text-[11px] font-bold text-slate-500 px-6 leading-relaxed">
              {isRegistered 
                ? 'Su huella está activa. El sistema le pedirá su huella en el inicio de sesión si detecta su email.' 
                : 'Vincule su huella dactilar para agilizar sus próximos ingresos sin necesidad de escribir contraseñas.'}
            </p>
          </div>

          <div className="w-full flex flex-col gap-3">
            {!isRegistered ? (
              <button 
                onClick={handleEnroll}
                disabled={isLoading}
                className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl active:scale-95 flex items-center justify-center gap-3 disabled:opacity-50 transition-all"
              >
                <Smartphone size={18} />
                Comenzar Registro
              </button>
            ) : (
              <button 
                onClick={handleRemove}
                disabled={isLoading}
                className="w-full py-4 bg-white text-red-600 border-2 border-red-50 rounded-2xl font-black text-xs uppercase tracking-widest active:scale-95 flex items-center justify-center gap-3 disabled:opacity-50"
              >
                <Trash2 size={18} />
                Desvincular Acceso
              </button>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className={`p-6 rounded-[2rem] border flex items-start gap-4 transition-all ${status.type === 'error' ? 'bg-red-50 border-red-100 text-red-700' : status.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : 'bg-blue-50 border-blue-100 text-blue-700'}`}>
             <div className="mt-1">
              {status.type === 'error' ? <AlertCircle size={20}/> : status.type === 'success' ? <CheckCircle2 size={20}/> : <ShieldCheck size={20}/>}
            </div>
            <div>
               <p className="text-[10px] font-black uppercase mb-1">Estado del Sistema</p>
               <p className="text-[11px] font-bold">{status.message}</p>
            </div>
          </div>

          <div className="bg-slate-900 p-8 rounded-[3rem] text-white shadow-2xl relative overflow-hidden">
             <div className="absolute top-0 right-0 p-4 opacity-10"><Cloud size={80}/></div>
             <h4 className="text-[10px] font-black uppercase text-emerald-400 mb-4 tracking-widest">Privacidad y Nube</h4>
             <p className="text-[11px] font-medium leading-relaxed opacity-80 relative z-10">
               Su huella dactilar nunca sale de su dispositivo. Solo guardamos un identificador cifrado en Supabase para validar su identidad de forma segura y privada.
             </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BiometricConfig;
