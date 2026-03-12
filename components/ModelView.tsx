
import React, { useState, useEffect } from 'react';
import { Save, FileDown, Type, Square, Eraser, Loader2 } from 'lucide-react';
import jsPDF from 'jspdf';

const ModelView: React.FC = () => {
  const [elements, setElements] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => { loadTemplate(); }, []);

  const loadTemplate = async () => {
    setIsLoading(true);
    try {
      const session = JSON.parse(localStorage.getItem('gestor_mas_session') || '{}');
      if (!session.admin_id) return;
      const res = await fetch(`./api.php?action=fetch&table=configuracion&admin_id=${session.admin_id}`);
      const data = await res.json();
      const template = data.find((c: any) => c.clave === 'pdf_template');
      if (template?.valor) {
        setElements(JSON.parse(template.valor).elements || []);
      }
    } catch (e) { console.error(e); }
    finally { setIsLoading(false); }
  };

  const saveTemplate = async () => {
    setIsLoading(true);
    try {
      const session = JSON.parse(localStorage.getItem('gestor_mas_session') || '{}');
      const payload = { clave: 'pdf_template', valor: { elements } };
      await fetch(`./api.php?action=save&table=configuracion&admin_id=${session.admin_id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      alert("Plantilla guardada en MySQL");
    } catch (e) { alert("Error al guardar"); }
    finally { setIsLoading(false); }
  };

  return (
    <div className="p-8 bg-white rounded-[3rem] shadow-xl space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-black uppercase tracking-widest text-slate-800">Editor de Facturas (MySQL)</h2>
        <div className="flex gap-2">
           <button onClick={saveTemplate} disabled={isLoading} className="px-6 py-3 bg-emerald-600 text-white rounded-xl font-black text-xs uppercase flex items-center gap-2">
             {isLoading ? <Loader2 className="animate-spin" size={14}/> : <Save size={14}/>} Guardar
           </button>
        </div>
      </div>
      <div className="h-[500px] border-4 border-dashed border-slate-100 rounded-[2rem] flex items-center justify-center text-slate-300 font-black uppercase text-xs">
        Área de diseño conectada a MySQL
      </div>
    </div>
  );
};

export default ModelView;
