import React, { useState, useEffect, useCallback } from 'react';
import { Save, X, User, MapPin, Phone, Building, Briefcase, Truck, Loader2 } from 'lucide-react';

interface ClientFormProps {
  onCancel: () => void;
  onSave: (data: any) => Promise<any>;
  initialData?: any;
  agents: any[];
  transporters: any[];
}

const ClientForm: React.FC<ClientFormProps> = ({ onCancel, onSave, initialData, agents, transporters }) => {
  const [formData, setFormData] = useState({ 
    cuit: '', 
    razon_social: '', 
    nombre_comercial: '', 
    direccion: '', 
    telefono: '', 
    localidad: '', 
    horario: '', 
    agente: '',     
    transportista: '' 
  });
  
  const [clientId, setClientId] = useState<any>(null);
  const [isPending, setIsPending] = useState(false);

  // Lógica de Arrastre (Draggable) - VOLVIENDO A POSICIÓN ABSOLUTA
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const width = Math.min(window.innerWidth * 0.9, 896); // max-w-4xl
    const height = Math.min(window.innerHeight * 0.9, 750);
    const centerX = (window.innerWidth - width) / 2;
    const centerY = (window.innerHeight - height) / 2;
    setPosition({ x: Math.max(0, centerX), y: Math.max(0, centerY) });
  }, []);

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
    } else {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    }
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, handleMouseMove, handleMouseUp]);

  useEffect(() => {
    if (initialData) {
      setFormData({
        cuit: initialData.cuit || '',
        razon_social: initialData.razon_social || '', 
        nombre_comercial: initialData.nombre_comercial || '',
        direccion: initialData.direccion || '',
        telefono: initialData.telefono || '',
        localidad: initialData.localidad || '',
        horario: initialData.horario || '',
        agente: initialData.agente || '',
        transportista: initialData.transportista || ''
      });
      setClientId(initialData.id);
    }
  }, [initialData]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleLocalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.razon_social.trim()) {
      alert("La Razón Social es obligatoria.");
      return;
    }

    setIsPending(true);
    try {
      const payload: any = { ...formData };
      if (clientId) {
        payload.id = clientId;
      }
      await onSave(payload);
      onCancel();
    } catch (err) {
      console.error("Error al persistir cliente:", err);
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-md">
      <div 
        className="w-full max-w-4xl bg-[#FAF3E1] rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col border border-white/20"
        style={{
          position: 'absolute',
          left: `${position.x}px`,
          top: `${position.y}px`,
          cursor: isDragging ? 'grabbing' : 'default'
        }}
      >
        
        <header 
          className="h-16 px-8 bg-emerald-700 text-white flex justify-between items-center shrink-0 shadow-lg cursor-move"
          onMouseDown={handleMouseDown}
        >
          <div className="flex items-center gap-4">
            <div className="p-2 bg-white/10 rounded-xl border border-white/10 shadow-inner">
                <Building size={20} />
            </div>
            <div className="flex flex-col">
              <h2 className="text-base font-black uppercase tracking-tighter leading-none">
                {clientId ? 'Ficha de Cliente' : 'Nuevo Cliente'}
              </h2>
              <p className="text-[8px] font-black uppercase tracking-[0.2em] text-emerald-300 mt-1">
                {clientId ? `ID: ${clientId}` : 'ALTA DE CARTERA'}
              </p>
            </div>
          </div>
          <button onClick={onCancel} disabled={isPending} className="p-1.5 hover:bg-emerald-800 rounded-full transition-colors">
            <X size={22}/>
          </button>
        </header>

        <form onSubmit={handleLocalSubmit} className="flex-1 overflow-y-auto p-8 space-y-6 scrollbar-hide bg-[#FAF3E1]/50 max-h-[75vh]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <section className="space-y-4">
              <h3 className="text-[10px] font-black text-emerald-700 uppercase tracking-[0.2em] border-b border-emerald-200 pb-1.5 flex items-center gap-2">
                <User size={14}/> Información Fiscal
              </h3>
              <div className="space-y-4">
                 <div className="space-y-1">
                   <label className="text-[8px] font-black text-slate-500 uppercase tracking-widest ml-1">CUIT</label>
                   <input name="cuit" value={formData.cuit} onChange={handleChange} disabled={isPending} className="w-full px-4 py-3 bg-white/80 border-2 border-transparent focus:border-emerald-500 rounded-xl font-black text-xs outline-none shadow-sm transition-all" placeholder="00-00000000-0" />
                 </div>
                 <div className="space-y-1">
                   <label className="text-[8px] font-black text-slate-500 uppercase tracking-widest ml-1">Razón Social *</label>
                   <input name="razon_social" value={formData.razon_social} onChange={handleChange} disabled={isPending} className="w-full px-4 py-3 bg-white border-2 border-emerald-100 focus:border-emerald-500 rounded-xl font-black text-xs outline-none shadow-sm transition-all" required placeholder="Nombre legal del comercio" />
                 </div>
                 <div className="space-y-1">
                   <label className="text-[8px] font-black text-slate-500 uppercase tracking-widest ml-1">Nombre Comercial</label>
                   <input name="nombre_comercial" value={formData.nombre_comercial} onChange={handleChange} disabled={isPending} className="w-full px-4 py-3 bg-white/80 border-2 border-transparent focus:border-emerald-500 rounded-xl font-black text-xs outline-none shadow-sm transition-all" placeholder="Nombre Fantasía" />
                 </div>
              </div>
            </section>

            <section className="space-y-4">
              <h3 className="text-[10px] font-black text-emerald-700 uppercase tracking-[0.2em] border-b border-emerald-200 pb-1.5 flex items-center gap-2">
                <MapPin size={14}/> Ubicación y Contacto
              </h3>
              <div className="space-y-4">
                 <div className="space-y-1">
                   <label className="text-[8px] font-black text-slate-500 uppercase tracking-widest ml-1">Dirección Postal</label>
                   <input name="direccion" value={formData.direccion} onChange={handleChange} disabled={isPending} className="w-full px-4 py-3 bg-white/80 border-2 border-transparent focus:border-emerald-500 rounded-xl font-black text-xs outline-none shadow-sm transition-all" placeholder="Calle, Nro" />
                 </div>
                 <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[8px] font-black text-slate-500 uppercase tracking-widest ml-1">Localidad</label>
                      <input name="localidad" value={formData.localidad} onChange={handleChange} disabled={isPending} className="w-full px-4 py-3 bg-white/80 border-2 border-transparent focus:border-emerald-500 rounded-xl font-black text-xs outline-none shadow-sm transition-all" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[8px] font-black text-slate-500 uppercase tracking-widest ml-1">WhatsApp / Tel</label>
                      <input name="telefono" value={formData.telefono} onChange={handleChange} disabled={isPending} className="w-full px-4 py-3 bg-white/80 border-2 border-transparent focus:border-emerald-500 rounded-xl font-black text-xs outline-none shadow-sm transition-all" />
                    </div>
                 </div>
                 <div className="space-y-1">
                   <label className="text-[8px] font-black text-slate-500 uppercase tracking-widest ml-1">Horarios de Recepción</label>
                   <input name="horario" value={formData.horario} onChange={handleChange} disabled={isPending} className="w-full px-4 py-3 bg-white/80 border-2 border-transparent focus:border-emerald-500 rounded-xl font-black text-xs outline-none shadow-sm transition-all" placeholder="Ej: Lunes a Viernes 8 a 12hs" />
                 </div>
              </div>
            </section>
          </div>

          <section className="bg-emerald-600/5 p-8 rounded-[2rem] border border-emerald-600/10 grid grid-cols-1 md:grid-cols-2 gap-6 shadow-inner">
             <div className="space-y-1">
               <label className="text-[8px] font-black text-emerald-800 uppercase tracking-widest ml-1">Agente de Venta</label>
               <div className="relative">
                 <Briefcase className="absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-600" size={16} />
                 <select name="agente" value={formData.agente} onChange={handleChange} disabled={isPending} className="w-full pl-10 pr-4 py-3.5 bg-white border-2 border-transparent focus:border-emerald-500 rounded-xl font-black text-[11px] outline-none shadow-sm appearance-none disabled:opacity-50">
                   <option value="">Sin Vendedor</option>
                   {agents.map(a => <option key={a.id} value={a.nombre}>{a.nombre}</option>)}
                 </select>
               </div>
             </div>
             <div className="space-y-1">
               <label className="text-[8px] font-black text-emerald-800 uppercase tracking-widest ml-1">Transporte Asignado</label>
               <div className="relative">
                 <Truck className="absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-600" size={16} />
                 <select name="transportista" value={formData.transportista} onChange={handleChange} disabled={isPending} className="w-full pl-10 pr-4 py-3.5 bg-white border-2 border-transparent focus:border-emerald-500 rounded-xl font-black text-[11px] outline-none shadow-sm appearance-none disabled:opacity-50">
                   <option value="">Reparto Propio / Sin asignar</option>
                   {transporters.map(t => <option key={t.id} value={t.empresa}>{t.empresa}</option>)}
                 </select>
               </div>
             </div>
          </section>
        </form>

        <footer className="p-6 bg-white border-t flex justify-end gap-3 shrink-0 shadow-[0_-10px_40px_rgba(0,0,0,0.05)]">
           <button type="button" onClick={onCancel} disabled={isPending} className="px-10 py-4 bg-slate-100 text-slate-500 rounded-xl text-[10px] font-black uppercase tracking-widest active:scale-95 transition-all">Cancelar</button>
           <button 
             type="button" 
             onClick={handleLocalSubmit} 
             disabled={isPending}              
             className="px-12 py-4 bg-emerald-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-emerald-100 active:scale-95 transition-all flex items-center gap-2"
           >
             {isPending ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />} 
             {isPending ? 'Sincronizando...' : (clientId ? 'Guardar Cambios' : 'Registrar Cliente')}
           </button>
        </footer>
      </div>
    </div>
  );
};

export default ClientForm;