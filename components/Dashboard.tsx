import React, { useState, useEffect, memo, useRef, useMemo } from 'react';
import { 
  User, Calendar, Clock, CloudSun, Sun,
  MapPin, Navigation, Route, Trash2, Plus, 
  RefreshCw, ChevronUp, ChevronDown, 
  Activity, MapPinned, DollarSign, Radio, 
  TrendingUp, ChevronRight, ChevronLeft,
  Zap, Timer, Ruler, MousePointer2, GripVertical,
  CalendarDays, ArrowRight, CheckCircle2, XCircle, Edit3, Save, X, AlertTriangle
} from 'lucide-react';

type StopStatus = 'pending' | 'completed' | 'failed';

interface Stop {
  id: string;
  name: string;
  address: string;
  type: 'provider' | 'client' | 'extra';
  status: StopStatus;
  lat: number;
  lng: number;
}

const getArgentinaDate = () => {
  return new Intl.DateTimeFormat('sv-SE', { 
    timeZone: 'America/Argentina/Buenos_Aires' 
  }).format(new Date());
};

const getLongDate = () => {
  return new Intl.DateTimeFormat('es-AR', { 
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' 
  }).format(new Date());
};

const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371; // Radio de la tierra en km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const Dashboard: React.FC<any> = ({ 
  userName = 'Administrador', 
  userRole = 'Administrador',
  budgets = [],
  orders = [],
  clients = []
}) => {
  const [weather, setWeather] = useState<any>(null);
  const [dolarData, setDolarData] = useState<any>(null);
  const [currentPos, setCurrentPos] = useState<{lat: number, lng: number} | null>(null);
  const [routeSheet, setRouteSheet] = useState<Stop[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedRouteDate, setSelectedRouteDate] = useState(getArgentinaDate());
  
  const mapRef = useRef<any>(null);
  const leafletLoaded = useRef(false);

  // EFECTO: Obtener ubicación y datos externos
  useEffect(() => {
    // 1. Dólar
    fetch('https://dolarapi.com/v1/dolares/oficial')
      .then(r => r.json())
      .then(d => setDolarData(d))
      .catch(e => console.error("Error Dólar:", e));

    // 2. Ubicación y Clima
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const { latitude, longitude } = pos.coords;
        setCurrentPos({ lat: latitude, lng: longitude });
        
        fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true`)
          .then(r => r.json())
          .then(d => setWeather(d.current_weather))
          .catch(e => console.error("Error Clima:", e));
      });
    }
  }, []);

  // EFECTO: Inicializar Mapa Leaflet
  useEffect(() => {
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }
    
    if (!document.getElementById('leaflet-js')) {
      const script = document.createElement('script');
      script.id = 'leaflet-js';
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.onload = () => {
        leafletLoaded.current = true;
        initMap();
      };
      document.head.appendChild(script);
    } else {
      leafletLoaded.current = true;
      initMap();
    }
  }, []);

  const initMap = () => {
    if (!leafletLoaded.current || !document.getElementById('map-container') || mapRef.current) return;
    const L = (window as any).L;
    const defaultPos: [number, number] = currentPos ? [currentPos.lat, currentPos.lng] : [-34.6037, -58.3816];
    mapRef.current = L.map('map-container', { zoomControl: false, attributionControl: false }).setView(defaultPos, 14);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(mapRef.current);
  };

  const updateMapMarkers = () => {
    if (!mapRef.current || !leafletLoaded.current) return;
    const L = (window as any).L;
    
    // Limpiar capas previas
    mapRef.current.eachLayer((layer: any) => {
      if (layer instanceof L.Marker || layer instanceof L.Polyline) {
        mapRef.current.removeLayer(layer);
      }
    });

    const points: [number, number][] = [];

    // Ubicación Actual
    if (currentPos) {
      const pos: [number, number] = [currentPos.lat, currentPos.lng];
      points.push(pos);
      L.marker(pos, {
        icon: L.divIcon({
          className: 'gps-dot',
          html: `<div class="w-6 h-6 bg-blue-500 border-4 border-white rounded-full shadow-[0_0_20px_rgba(59,130,246,0.8)] animate-pulse"></div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12]
        })
      }).addTo(mapRef.current);
    }

    // Paradas de Ruta
    routeSheet.forEach((stop, idx) => {
      const pos: [number, number] = [stop.lat, stop.lng];
      points.push(pos);
      let color = '#3b82f6';
      if (stop.status === 'completed') color = '#10b981';
      if (stop.status === 'failed') color = '#ef4444';

      L.marker(pos, {
        icon: L.divIcon({
          className: 'stop-marker',
          html: `<div style="background-color: ${color};" class="w-10 h-10 text-white font-black rounded-2xl border-4 border-white shadow-2xl flex items-center justify-center text-[11px] transform rotate-45 transition-all duration-300"><span class="-rotate-45">${idx + 1}</span></div>`,
          iconSize: [40, 40],
          iconAnchor: [20, 20]
        })
      }).addTo(mapRef.current);
    });

    // Línea de Ruta (Polilínea)
    if (points.length > 1) {
      L.polyline(points, { color: '#3b82f6', weight: 6, opacity: 0.1, dashArray: '1, 10' }).addTo(mapRef.current);
    }
  };

  useEffect(() => {
    updateMapMarkers();
  }, [routeSheet, currentPos]);

  const generateAutomaticRoute = () => {
    setIsGenerating(true);
    // Simulación de geocodificación para las direcciones de las ventas/compras del día
    const todaySales = budgets.filter((b: any) => b.fecha === selectedRouteDate && b.estado !== 'Anulado');
    const todayOrders = orders.filter((o: any) => o.fecha === selectedRouteDate && o.estado !== 'Anulado');

    const newStops: Stop[] = [];
    
    todayOrders.forEach(o => {
      newStops.push({
        id: `o-${o.id}`,
        name: o.proveedor || 'Proveedor',
        address: o.proveedor_direccion || 'Dirección no especificada',
        type: 'provider',
        status: 'pending',
        lat: -34.60 + (Math.random() * 0.05),
        lng: -58.38 + (Math.random() * 0.05)
      });
    });

    todaySales.forEach(s => {
      newStops.push({
        id: `s-${s.id}`,
        name: s.nombre_comercial || s.cliente || 'Cliente',
        address: s.direccion || 'Dirección no especificada',
        type: 'client',
        status: 'pending',
        lat: -34.60 + (Math.random() * 0.05),
        lng: -58.38 + (Math.random() * 0.05)
      });
    });

    setTimeout(() => {
      setRouteSheet(newStops);
      setIsGenerating(false);
    }, 1000);
  };

  const moveStop = (index: number, direction: 'up' | 'down') => {
    const nextStops = [...routeSheet];
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= nextStops.length) return;
    [nextStops[index], nextStops[target]] = [nextStops[target], nextStops[index]];
    setRouteSheet(nextStops);
  };

  const updateStatus = (index: number, status: StopStatus) => {
    const nextStops = [...routeSheet];
    nextStops[index].status = status;
    setRouteSheet(nextStops);
  };

  return (
    <div className="flex flex-col gap-6 animate-m3-sheet pb-32 max-w-[1600px] mx-auto w-full px-2 lg:px-4">
      
      {/* 1. SECCIÓN DE WIDGETS 3D */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        {/* Usuario */}
        <div className="bg-gradient-to-br from-emerald-500 to-emerald-700 p-6 rounded-[2.5rem] shadow-[0_20px_40px_-15px_rgba(5,150,105,0.4)] border-b-8 border-emerald-900/30 flex flex-col justify-between min-h-[160px] relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform"><User size={80}/></div>
          <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/30 shadow-lg"><User className="text-white" size={24}/></div>
          <div className="z-10 mt-4">
            <h3 className="text-xl font-black text-white uppercase tracking-tighter truncate">{userName}</h3>
            <span className="text-[10px] font-black text-emerald-100 uppercase tracking-[0.2em] opacity-80">{userRole}</span>
          </div>
        </div>

        {/* Clima */}
        <div className="bg-gradient-to-br from-blue-400 to-blue-600 p-6 rounded-[2.5rem] shadow-[0_20px_40px_-15px_rgba(59,130,246,0.4)] border-b-8 border-blue-900/30 flex flex-col justify-between min-h-[160px] relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:rotate-12 transition-transform"><CloudSun size={80}/></div>
          <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/30 shadow-lg">
            {weather?.temperature > 20 ? <Sun className="text-amber-300" size={24}/> : <CloudSun className="text-white" size={24}/>}
          </div>
          <div className="z-10 mt-4">
            <h3 className="text-2xl font-black text-white tracking-tighter">{weather ? `${weather.temperature}°C` : '--°C'}</h3>
            <span className="text-[10px] font-black text-blue-100 uppercase tracking-[0.2em]">{currentPos ? 'Ubicación Activa' : 'Detectando...'}</span>
          </div>
        </div>

        {/* Dólar Oficial */}
        <div className="bg-gradient-to-br from-slate-700 to-slate-900 p-6 rounded-[2.5rem] shadow-[0_20px_40px_-15px_rgba(30,41,59,0.4)] border-b-8 border-black/30 flex flex-col justify-between min-h-[160px] relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform"><DollarSign size={80}/></div>
          <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/30 shadow-lg"><TrendingUp className="text-emerald-400" size={24}/></div>
          <div className="z-10 mt-4">
            <div className="flex gap-4">
              <div><p className="text-[7px] font-black text-slate-400 uppercase tracking-widest">Compra</p><p className="text-lg font-black text-white">$ {dolarData?.compra || '---'}</p></div>
              <div className="w-px h-8 bg-white/10" />
              <div><p className="text-[7px] font-black text-slate-400 uppercase tracking-widest">Venta</p><p className="text-lg font-black text-white">$ {dolarData?.venta || '---'}</p></div>
            </div>
            <span className="text-[9px] font-black text-emerald-500 uppercase tracking-[0.2em] mt-2 block">DÓLAR OFICIAL ARG</span>
          </div>
        </div>

        {/* Fecha Grande */}
        <div className="bg-gradient-to-br from-amber-400 to-orange-500 p-6 rounded-[2.5rem] shadow-[0_20px_40px_-15px_rgba(245,158,11,0.4)] border-b-8 border-orange-900/30 flex flex-col justify-between min-h-[160px] relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:-rotate-12 transition-transform"><CalendarDays size={80}/></div>
          <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/30 shadow-lg"><Clock className="text-white" size={24}/></div>
          <div className="z-10 mt-4">
            <h3 className="text-sm font-black text-white uppercase leading-tight tracking-tight drop-shadow-md">{getLongDate()}</h3>
            <span className="text-[9px] font-black text-orange-100 uppercase tracking-[0.2em] mt-1 block">Jornada Operativa</span>
          </div>
        </div>
      </div>

      {/* 2. HOJA DE RUTA Y MAPA GPS */}
      <div className="bg-white rounded-[3rem] shadow-2xl overflow-hidden flex flex-col lg:flex-row border border-black/5 lg:h-[800px]">
        
        {/* Lado Izquierdo: Planificador */}
        <div className="w-full lg:w-[450px] bg-slate-50 flex flex-col border-r border-black/5">
          <header className="p-8 bg-white border-b flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-600 rounded-xl text-white shadow-lg shadow-emerald-200"><MapPinned size={20}/></div>
                <h2 className="text-sm font-black uppercase tracking-widest">Planificador de Ruta</h2>
              </div>
              <button onClick={generateAutomaticRoute} disabled={isGenerating} className="p-3 bg-slate-900 text-emerald-400 rounded-2xl hover:scale-105 active:scale-95 transition-all shadow-xl disabled:opacity-50">
                {isGenerating ? <RefreshCw size={18} className="animate-spin"/> : <Zap size={18}/>}
              </button>
            </div>
            <div className="flex gap-2">
              <input type="date" value={selectedRouteDate} onChange={e => setSelectedRouteDate(e.target.value)} className="flex-1 px-4 py-3 bg-slate-100 border-none rounded-xl font-black text-[10px] outline-none" />
              <button className="px-5 py-3 bg-emerald-50 text-emerald-700 font-black text-[10px] uppercase rounded-xl border border-emerald-100">Cargar</button>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-hide">
            {routeSheet.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center opacity-20 p-10">
                <Route size={64} className="mb-4" />
                <p className="text-[10px] font-black uppercase tracking-widest leading-relaxed">Sin paradas activas.<br/>Use el botón rayo para autogenerar.</p>
              </div>
            ) : (
              routeSheet.map((stop, idx) => (
                <div key={stop.id} className={`p-5 rounded-[2rem] border-2 transition-all group relative flex gap-4 ${stop.status === 'completed' ? 'bg-blue-50 border-blue-100' : stop.status === 'failed' ? 'bg-rose-50 border-rose-100' : 'bg-white border-black/5 shadow-sm'}`}>
                  
                  <div className="flex flex-col items-center gap-2">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-xs border-2 ${stop.status === 'completed' ? 'bg-blue-500 border-blue-200 text-white' : 'bg-emerald-600 border-emerald-200 text-white'}`}>
                      {idx + 1}
                    </div>
                    <div className="flex-1 w-0.5 bg-slate-100 rounded-full group-last:hidden" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-[7px] font-black uppercase px-2 py-0.5 rounded-md ${stop.type === 'provider' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>
                        {stop.type === 'provider' ? 'Compra' : 'Venta'}
                      </span>
                      {stop.status === 'completed' && <span className="text-[7px] font-black uppercase text-blue-600 flex items-center gap-1"><CheckCircle2 size={10}/> Finalizado</span>}
                    </div>
                    <h4 className="text-xs font-black text-slate-800 uppercase truncate">{stop.name}</h4>
                    <p className="text-[9px] font-bold text-slate-400 uppercase truncate mt-0.5 flex items-center gap-1"><MapPin size={10}/> {stop.address}</p>
                    
                    <div className="flex items-center gap-2 mt-4">
                      <button onClick={() => updateStatus(idx, 'completed')} className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-[8px] font-black uppercase tracking-widest shadow-lg">Completar</button>
                      <button onClick={() => updateStatus(idx, 'failed')} className="px-3 py-1.5 bg-rose-100 text-rose-600 rounded-lg text-[8px] font-black uppercase tracking-widest">Falló</button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1 opacity-20 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => moveStop(idx, 'up')} className="p-1 hover:text-emerald-600"><ChevronUp size={16}/></button>
                    <button onClick={() => moveStop(idx, 'down')} className="p-1 hover:text-emerald-600"><ChevronDown size={16}/></button>
                    <button onClick={() => setRouteSheet(routeSheet.filter((_, i) => i !== idx))} className="p-1 hover:text-rose-600 mt-2"><Trash2 size={16}/></button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="p-6 bg-white border-t space-y-4">
            <button className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl shadow-emerald-200 active:scale-95 transition-all flex items-center justify-center gap-2">
              <Plus size={18}/> Agregar Punto Extra
            </button>
          </div>
        </div>

        {/* Lado Derecho: Mapa y Alertas */}
        <div className="flex-1 relative flex flex-col">
          <div id="map-container" className="flex-1 z-0 grayscale-[0.2] contrast-[1.1]" />
          
          {/* Overlay de Alertas de Tránsito */}
          <div className="absolute top-6 right-6 z-10 w-72 space-y-3 pointer-events-none">
             <div className="bg-slate-900/90 backdrop-blur-xl p-4 rounded-[2rem] border border-white/10 shadow-2xl pointer-events-auto animate-m3-sheet">
                <div className="flex items-center gap-3 mb-4 text-orange-400">
                   <Radio size={18} className="animate-pulse" />
                   <span className="text-[10px] font-black uppercase tracking-widest">Tránsito en Vivo</span>
                </div>
                <div className="space-y-3">
                   <div className="flex items-start gap-3 bg-white/5 p-3 rounded-2xl border border-white/5">
                      <div className="w-8 h-8 bg-rose-500/20 text-rose-500 rounded-xl flex items-center justify-center shrink-0"><AlertTriangle size={16}/></div>
                      <div>
                        <p className="text-[9px] font-black text-white uppercase">Calle Cerrada</p>
                        <p className="text-[8px] font-bold text-white/40 uppercase">Av. General Paz y Beiró</p>
                      </div>
                   </div>
                   <div className="flex items-start gap-3 bg-white/5 p-3 rounded-2xl border border-white/5">
                      <div className="w-8 h-8 bg-blue-500/20 text-blue-400 rounded-xl flex items-center justify-center shrink-0"><Activity size={16}/></div>
                      <div>
                        <p className="text-[9px] font-black text-white uppercase">Control Policial</p>
                        <p className="text-[8px] font-bold text-white/40 uppercase">Acceso Oeste Km 14</p>
                      </div>
                   </div>
                </div>
             </div>
          </div>

          {/* Estadísticas de Recorrido */}
          <div className="absolute bottom-6 left-6 right-6 lg:left-auto lg:w-80 z-10">
            <div className="bg-white p-6 rounded-[2.5rem] shadow-2xl border border-black/5 flex justify-between items-center gap-4">
              <div className="text-center flex-1">
                <div className="flex items-center justify-center gap-2 text-emerald-600 mb-1"><Ruler size={14}/><span className="text-[8px] font-black uppercase">Recorrido</span></div>
                <h4 className="text-xl font-black text-slate-800 tracking-tighter">14.2 km</h4>
              </div>
              <div className="w-px h-10 bg-slate-100" />
              <div className="text-center flex-1">
                <div className="flex items-center justify-center gap-2 text-blue-600 mb-1"><Timer size={14}/><span className="text-[8px] font-black uppercase">Tiempo</span></div>
                <h4 className="text-xl font-black text-slate-800 tracking-tighter">45 min</h4>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default memo(Dashboard);