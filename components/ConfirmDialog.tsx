
import React from 'react';
import { AlertTriangle } from 'lucide-react';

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
    <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/60 backdrop-blur-md animate-m3-fade-in px-4">
      <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden transform transition-all border border-rose-100">
        <div className="p-10 flex flex-col items-center text-center">
          <div className="w-20 h-20 bg-rose-600 rounded-[2rem] flex items-center justify-center mb-6 shadow-xl shadow-rose-200">
            <AlertTriangle className="text-white w-10 h-10" />
          </div>
          <h3 className="text-2xl font-black text-rose-600 uppercase tracking-tighter mb-3">{title}</h3>
          <p className="text-rose-800 font-bold mb-10 leading-relaxed text-sm">{message}</p>
          
          <div className="flex gap-4 w-full">
            <button
              onClick={onConfirm}
              className="flex-1 px-4 py-4 bg-rose-600 text-white font-black rounded-2xl hover:bg-rose-700 transition-all shadow-xl shadow-rose-100 active:scale-95 transform duration-150 uppercase text-xs tracking-widest"
            >
              SÍ, CONTINUAR
            </button>
            <button
              onClick={onCancel}
              className="flex-1 px-4 py-4 bg-slate-100 text-slate-500 font-black rounded-2xl hover:bg-white transition-all active:scale-95 transform duration-150 uppercase text-xs tracking-widest"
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
