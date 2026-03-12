import React from 'react';
import { X } from 'lucide-react';

const RemitoForm = ({ onCancel }: { onCancel: () => void }) => {
  return (
    <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-[2.5rem] w-full max-w-lg p-8 shadow-2xl text-center">
        <h2 className="text-xl font-black mb-4">Módulo de Remitos</h2>
        <p className="text-sm text-gray-500 mb-6">Funcionalidad en desarrollo.</p>
        <button onClick={onCancel} className="px-8 py-3 bg-emerald-600 text-white rounded-xl font-black text-xs uppercase">Cerrar</button>
      </div>
    </div>
  );
};

export default RemitoForm;