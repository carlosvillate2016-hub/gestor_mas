
import React, { useEffect, useRef } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { X, Zap, ZapOff } from 'lucide-react';

interface BarcodeScannerProps {
  onScan: (decodedText: string) => void;
  onClose: () => void;
}

const BarcodeScanner: React.FC<BarcodeScannerProps> = ({ onScan, onClose }) => {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [isFlashOn, setIsFlashOn] = React.useState(false);

  useEffect(() => {
    const startScanner = async () => {
      scannerRef.current = new Html5Qrcode("reader");
      try {
        await scannerRef.current.start(
          { facingMode: "environment" },
          {
            fps: 20,
            qrbox: { width: 250, height: 150 },
            aspectRatio: 1.0
          },
          (decodedText) => {
            onScan(decodedText);
            stopScanner();
          },
          () => {}
        );
      } catch (err) {
        console.error("Error iniciando cámara:", err);
        alert("No se pudo acceder a la cámara. Verifica los permisos.");
        onClose();
      }
    };

    startScanner();

    return () => {
      stopScanner();
    };
  }, []);

  const stopScanner = async () => {
    if (scannerRef.current && scannerRef.current.isScanning) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch (e) {
        console.error(e);
      }
    }
  };

  const toggleFlash = async () => {
    if (scannerRef.current) {
      const settings = scannerRef.current.getRunningTrackSettings();
      // Nota: El soporte de linterna varía según el navegador/dispositivo
      try {
        // @ts-ignore
        const track = scannerRef.current.getRunningTrack();
        await track.applyConstraints({
          advanced: [{ torch: !isFlashOn }]
        });
        setIsFlashOn(!isFlashOn);
      } catch (e) {
        alert("La linterna no es compatible con este navegador/dispositivo.");
      }
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center p-4">
      <div className="relative w-full max-w-md aspect-square bg-slate-900 rounded-3xl overflow-hidden shadow-2xl border-2 border-emerald-500">
        <div id="reader" className="w-full h-full"></div>
        
        {/* Guía visual */}
        <div className="absolute inset-0 border-[40px] border-black/40 pointer-events-none flex items-center justify-center">
            <div className="w-64 h-40 border-2 border-emerald-400 rounded-xl relative">
                <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-emerald-500 -mt-1 -ml-1"></div>
                <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-emerald-500 -mt-1 -mr-1"></div>
                <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-emerald-500 -mb-1 -ml-1"></div>
                <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-emerald-500 -mb-1 -mr-1"></div>
                <div className="absolute top-1/2 left-0 w-full h-0.5 bg-red-500/50 animate-pulse"></div>
            </div>
        </div>
      </div>

      <div className="mt-8 flex gap-6">
        <button 
          onClick={toggleFlash}
          className="p-4 bg-white/10 text-white rounded-full hover:bg-white/20 transition-all border border-white/20"
        >
          {isFlashOn ? <ZapOff size={24} /> : <Zap size={24} />}
        </button>
        <button 
          onClick={onClose}
          className="p-4 bg-red-500 text-white rounded-full shadow-xl hover:scale-110 active:scale-95 transition-all"
        >
          <X size={24} />
        </button>
      </div>
      
      <p className="mt-6 text-white/60 text-xs font-black uppercase tracking-widest text-center">
        Alinee el código de barras dentro del recuadro
      </p>
    </div>
  );
};

export default BarcodeScanner;
