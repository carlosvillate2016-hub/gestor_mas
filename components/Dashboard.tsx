import React, { useState, useEffect, memo, useRef, useMemo } from 'react';
import { 
  User, Calendar, Clock, CloudSun, Sun,
  MapPin, Navigation, Route, Trash2, Plus, 
  RefreshCw, ChevronUp, ChevronDown, 
  Activity, MapPinned, DollarSign, Radio, 
  TrendingUp, ChevronRight, ChevronLeft,
  Zap, Timer, Ruler, MousePointer2, GripVertical,
  CalendarDays, ArrowRight, CheckCircle2, XCircle, Edit3, Save, X, AlertTriangle,
  Cloud, Wind, Thermometer, Briefcase, ShoppingBag, Users, ShoppingCart
} from 'lucide-react';

const getArgentinaDate = () => {
  return new Intl.DateTimeFormat('sv-SE', { 
    timeZone: 'America/Argentina/Buenos_Aires' 
  }).format(new Date());
};

const fN = (val: number) => val.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const Dashboard: React.FC<any> = ({ 
  userName = 'Usuario', 
  userRole = 'Administrador',
  budgets = [],
  orders = [],
  clients = []
}) => {
  const [weather, setWeather] = useState<any>(null);
  const [dolarData, setDolarData] = useState<any>(null);
  const [currentPos, setCurrentPos] = useState<{lat: number, lng: number} | null>(null);
  const [selectedRouteDate, setSelectedRouteDate] = useState(getArgentinaDate());
  
  const mapRef = useRef<any>(null);
  const leafletLoaded = useRef(false);

  // 1. EFECTO: Obtener Clima
  useEffect(() => {
    fetch('https://api.open-meteo.com/v1/forecast?latitude=-34.6037&longitude=-58.3816&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m')
      .then(r => r.json())
      .then(data => setWeather(data.current))
      .catch(e => console.error("Error clima", e));
  }, []);

  // 2. EFECTO: Obtener Dólar
  useEffect(() => {
    fetch('https://dolarapi.com/v1/dolares')
      .then(r => r.json())
      .then(data => setDolarData(data))
      .catch(e => console.error("Error dolar", e));
  }, []);

  // 3. EFECTO: GPS ALTA PRECISIÓN Y AUTO-CENTRADO
  useEffect(() => {
    const fetchLocation = () => {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const { latitude, longitude } = pos.coords;
            setCurrentPos({ lat: latitude, lng: longitude });
            if (mapRef.current) {
              mapRef.current.setView([latitude, longitude], 15);
            }
          },
          (err) => console.error("Error GPS:", err),
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
      }
    };
    fetchLocation();
    const interval = setInterval(fetchLocation, 120000);
    return () => clearInterval(interval);
  }, []);

  // 4. LÓGICA: Cargar Leaflet
  useEffect(() => {
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css'; link.rel = 'stylesheet';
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
    const defaultPos: [number, number] = [-34.6037, -58.3816];
    mapRef.current = L.map('map-container', { zoomControl: false, attributionControl: false }).setView(defaultPos, 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(mapRef.current);
  };

  useEffect(() => {
    if (!mapRef.current || !currentPos || !leafletLoaded.current) return;
    const L = (window as any).L;
    
    // Limpiar marcadores previos de GPS
    mapRef.current.eachLayer((layer: any) => {
      if (layer instanceof L.Marker && layer.options.title === 'Mi Ubicación') {
        mapRef.current.removeLayer(layer);
      }
    });

    L.marker([currentPos.lat, currentPos.lng], {
      title: 'Mi Ubicación',
      icon: L.divIcon({
        className: 'gps-dot',
        html: `<div class="w-6 h-6 bg-blue-500 border-4 border-white rounded-full shadow-[0_0_20px_rgba(59,130,246,0.8)] animate-pulse"></div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12]
      })
    }).addTo(mapRef.current);
  }, [currentPos]);

  // CÁLCULOS DE ESTADÍSTICAS
  const stats = useMemo(() => {
    const today = getArgentinaDate();
    const currentMonth = today.slice(0, 7);

    const ventasHoy = budgets
      .filter((b: any) => String(b.fecha || '').startsWith(today) && b.estado !== 'Anulado')
      .reduce((acc: number, curr: any) => acc + (Number(curr.total) || 0), 0);

    const pedidosHoy = orders
      .filter((o: any) => String(o.fecha || '').startsWith(today) && o.estado !== 'Anulado')
      .reduce((acc: number, curr: any) => acc + (Number(curr.total) || 0), 0);

    const utilidadMes = budgets
      .filter((b: any) => String(b.fecha || '').startsWith(currentMonth) && b.estado !== 'Anulado')
      .reduce((acc: number, curr: any) => {
        const factor = 1 - (Number(b.descuento_global || 0) / 100);
        let items = [];
        try { items = typeof curr.items === 'string' ? JSON.parse(curr.items) : curr.items; } catch(e) {}
        const gain = (Array.isArray(items) ? items : []).reduce((iAcc, it) => {
          const vUnit = Number(it.precioUnitario) * (1 - (Number(it.descuento)/100));
          // Cálculo simple de utilidad si no hay costo guardado en el item
          return iAcc + (Number(it.cantidad) * vUnit * 0.3); // Estimado 30%
        }, 0);
        return acc + (gain * factor);
      }, 0);

    return { ventasHoy, pedidosHoy, utilidadMes, totalClientes: clients.length };
  }, [budgets, orders, clients]);

  return (
    <div className="flex flex-col gap-6 animate-m3-sheet pb-32 max-w-[1600px] mx-auto w-full px-2 lg:px-4">
      
      {/* 1. CABECERA DE BIENVENIDA */}
      <div className="bg-emerald-700 p-8 rounded-[3rem] text-white shadow-2xl relative overflow-hidden flex flex-col md:flex-row justify-between items-center gap-6">
         <div className="absolute top-0 right-0 p-8 opacity-10 rotate-12 pointer-events-none">
            <Radio size={200} />
         </div>
         <div className="flex items-center gap-6 relative z-10">
            <div className="w-20 h-20 bg-white/20 rounded-[2rem] flex items-center justify-center backdrop-blur-md shadow-inner border border-white/30 shrink-0">
               <User size={40} />
            </div>
            <div>
               <h2 className="text-2xl md:text-3xl font-black uppercase tracking-tighter leading-tight">¡Buen día, {userName}!</h2>
               <p className="text-xs font-bold text-emerald-200 uppercase tracking-widest mt-1 opacity-80">SISTEMA GESTOR-MAS • {userRole}</p>
            </div>
         </div>
         <div className="bg-black/20 backdrop-blur-md px-8 py-4 rounded-[2rem] border border-white/10 flex items-center gap-4 relative z-10">
            <div className="text-right">
               <p className="text-[10px] font-black uppercase text-emerald-300 tracking-widest leading-none mb-1">Hoy es</p>
               <p className="text-sm font-black uppercase leading-none">{new Intl.DateTimeFormat('es-AR', { dateStyle: 'full' }).format(new Date())}</p>
            </div>
            <div className="w-10 h-10 bg-emerald-500 rounded-2xl flex items-center justify-center shadow-lg">
               <CalendarDays size={20} />
            </div>
         </div>
      </div>

      {/* 2. GRID DE ESTADÍSTICAS RÁPIDAS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
         <div className="bg-white p-6 rounded-[2.5rem] shadow-xl border border-black/5 flex flex-col justify-between min-h-[150px] relative overflow-hidden group">
            <div className="z-10">
               <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Ventas de Hoy</p>
               <h3 className="text-2xl font-black text-emerald-600 tracking-tighter">$ {fN(stats.ventasHoy)}</h3>
            </div>
            <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
               <TrendingUp size={20} />
            </div>
         </div>
         
         <div className="bg-white p-6 rounded-[2.5rem] shadow-xl border border-black/5 flex flex-col justify-between min-h-[150px] relative overflow-hidden group">
            <div className="z-10">
               <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Rentabilidad Mes</p>
               <h3 className="text-2xl font-black text-blue-600 tracking-tighter">$ {fN(stats.utilidadMes)}</h3>
            </div>
            <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
               <Briefcase size={20} />
            </div>
         </div>

         <div className="bg-white p-6 rounded-[2.5rem] shadow-xl border border-black/5 flex flex-col justify-between min-h-[150px] relative overflow-hidden group">
            <div className="z-10">
               <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Clientes</p>
               <h3 className="text-2xl font-black text-slate-800 tracking-tighter">{stats.totalClientes} Fichas</h3>
            </div>
            <div className="w-10 h-10 bg-slate-50 text-slate-400 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
               <Users size={20} />
            </div>
         </div>

         <div className="bg-white p-6 rounded-[2.5rem] shadow-xl border border-black/5 flex flex-col justify-between min-h-[150px] relative overflow-hidden group">
            <div className="z-10">
               <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Compras Hoy</p>
               <h3 className="text-2xl font-black text-rose-600 tracking-tighter">$ {fN(stats.pedidosHoy)}</h3>
            </div>
            <div className="w-10 h-10 bg-rose-50 text-rose-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
               <ShoppingCart size={20} />
            </div>
         </div>
      </div>

      {/* 3. GRID DE ESTADO (DÓLAR Y CLIMA) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
         {/* CLIMA */}
         <div className="bg-slate-900 p-8 rounded-[3rem] text-white shadow-2xl relative overflow-hidden flex items-center justify-between">
            <div className="absolute top-0 right-0 p-4 opacity-5 rotate-12"><CloudSun size={120}/></div>
            <div className="flex items-center gap-6 relative z-10">
               <div className="text-5xl font-black tracking-tighter">{weather ? Math.round(weather.temperature_2m) : '--'}°</div>
               <div>
                  <h4 className="text-lg font-black uppercase leading-tight">Buenos Aires</h4>
                  <p className="text-[10px] font-bold uppercase text-emerald-400 tracking-[0.2em]">Cielo Despejado</p>
               </div>
            </div>
            <div className="flex flex-col items-end relative z-10 gap-2">
               <div className="flex items-center gap-2 bg-white/5 px-4 py-2 rounded-xl border border-white/5">
                  <Wind size={14} className="text-slate-400" />
                  <span className="text-[10px] font-black uppercase">{weather ? weather.wind_speed_10m : '--'} km/h</span>
               </div>
               <div className="flex items-center gap-2 bg-white/5 px-4 py-2 rounded-xl border border-white/5">
                  <Thermometer size={14} className="text-slate-400" />
                  <span className="text-[10px] font-black uppercase">{weather ? weather.relative_humidity_2m : '--'} % Hum.</span>
               </div>
            </div>
         </div>

         {/* DÓLAR */}
         <div className="bg-emerald-600 p-8 rounded-[3rem] text-white shadow-2xl relative overflow-hidden flex items-center justify-around gap-4">
            <div className="absolute top-0 right-0 p-4 opacity-10 rotate-45"><DollarSign size={100}/></div>
            <div className="text-center relative z-10">
               <p className="text-[9px] font-black uppercase tracking-widest mb-1 text-emerald-200">Dólar Blue</p>
               <h4 className="text-3xl font-black tracking-tighter">$ {dolarData ? dolarData.find((d:any)=>d.casa==='blue')?.venta : '--'}</h4>
            </div>
            <div className="w-px h-12 bg-white/20 relative z-10" />
            <div className="text-center relative z-10">
               <p className="text-[9px] font-black uppercase tracking-widest mb-1 text-emerald-200">Oficial</p>
               <h4 className="text-3xl font-black tracking-tighter">$ {dolarData ? dolarData.find((d:any)=>d.casa==='oficial')?.venta : '--'}</h4>
            </div>
         </div>
      </div>

      {/* 4. MAPA DE LOGÍSTICA (MEJORADO) */}
      <div className="bg-white rounded-[3.5rem] shadow-2xl overflow-hidden flex flex-col border border-black/5 relative lg:h-[600px]">
         <div className="absolute top-6 left-6 z-10 flex flex-col gap-2">
            <div className="bg-white p-4 rounded-2xl shadow-2xl border border-black/5 flex items-center gap-3">
               <div className="relative">
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-ping absolute" />
                  <div className="w-2 h-2 bg-blue-500 rounded-full relative" />
               </div>
               <span className="text-[10px] font-black text-slate-800 uppercase tracking-widest">GPS ACTIVO</span>
            </div>
         </div>
         <div id="map-container" className="w-full h-[400px] lg:h-full z-0 grayscale-[0.2]" />
         <div className="p-6 lg:p-8 bg-slate-900 text-white flex flex-col md:flex-row justify-between items-center gap-6 shrink-0">
            <div className="flex items-center gap-4">
               <div className="p-3 bg-emerald-600 rounded-2xl shadow-xl"><MapPinned size={24} /></div>
               <div>
                  <h4 className="text-sm font-black uppercase tracking-widest">Seguimiento de Logística</h4>
                  <p className="text-[9px] font-bold text-slate-400 uppercase mt-0.5">Ubicación en tiempo real del equipo</p>
               </div>
            </div>
            <button 
              onClick={() => { if(currentPos && mapRef.current) mapRef.current.setView([currentPos.lat, currentPos.lng], 16); }}
              className="px-6 py-4 bg-white/10 hover:bg-white text-white hover:text-slate-900 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all active:scale-95 border border-white/5 flex items-center gap-2"
            >
               <Navigation size={14} />
               Centrar en mi ubicación
            </button>
         </div>
      </div>

    </div>
  );
};

export default memo(Dashboard);