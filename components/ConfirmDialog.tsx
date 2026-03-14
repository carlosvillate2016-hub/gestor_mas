import React from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

const ConfirmDialog: React.FC<ConfirmDialogProps> = ({ isOpen, title, message, onConfirm, onCancel }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-md animate-m3-sheet px-4">
      <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden border border-rose-100 transform transition-all">
        <div className="p-10 flex flex-col items-center text-center">
          <div className="w-20 h-20 bg-rose-50 text-rose-600 rounded-[2rem] flex items-center justify-center mb-6 shadow-xl">
            <AlertTriangle size={40} />
          </div>
          <h3 className="text-xl font-black text-rose-600 uppercase tracking-tighter mb-4">{title}</h3>
          <p className="text-rose-800 font-bold mb-10 leading-relaxed text-sm uppercase">
            {message}
          </p>
          
          <div className="flex gap-4 w-full">
            <button
              onClick={onConfirm}
              className="flex-1 px-4 py-4 bg-rose-600 text-white font-black rounded-2xl hover:bg-rose-700 transition-all shadow-xl active:scale-95 uppercase text-xs tracking-widest flex items-center justify-center gap-2"
            >
              <CheckCircle2 size={16}/>
              ELIMINAR
            </button>
            <button
              onClick={onCancel}
              className="flex-1 px-4 py-4 bg-slate-100 text-slate-500 font-black rounded-2xl hover:bg-white transition-all active:scale-95 uppercase text-xs tracking-widest"
            >
              CANCELAR
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;