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
  userName = 'Administrador', 
  userRole = 'Administrador',
  budgets = [],
  orders = [],
  clients = [],
  onNavigateToFollowUp
}) => {
  const [weather, setWeather] = useState<any>(null);
  const [dolarData, setDolarData] = useState<any>(null);
  const [currentPos, setCurrentPos] = useState<{lat: number, lng: number} | null>(null);
  const [routeSheet, setRouteSheet] = useState<Stop[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedRouteDate, setSelectedRouteDate] = useState(getArgentinaDate());
  
  const [editingStopId, setEditingStopId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ name: '', address: '' });
  const [showManualAdd, setShowManualAdd] = useState(false);
  const [newStopForm, setNewStopForm] = useState({ name: '', address: '' });
  const [draggedItemIndex, setDraggedItemIndex] = useState<number | null>(null);

  const mapRef = useRef<any>(null);
  const leafletLoaded = useRef(false);

  const overdueCount = useMemo(() => {
    if (!Array.isArray(clients) || !Array.isArray(budgets)) return 0;
    const today = new Date();
    today.setHours(0,0,0,0);
    return clients.filter(client => {
      const rSocial = (client.razon_social || "").trim().toUpperCase();
      const nComercial = (client.nombre_comercial || "").trim().toUpperCase();

      const lastBudget = budgets
        .filter(b => {
          if (!b.cliente || b.estado === 'Anulado') return false;
          const bCliente = String(b.cliente).trim().toUpperCase();
          return bCliente === rSocial || bCliente === nComercial;
        })
        .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())[0];
      
      if (!lastBudget || !lastBudget.fecha) return false;
      
      const lastDate = new Date(lastBudget.fecha + 'T00:00:00');
      if (isNaN(lastDate.getTime())) return false;

      const diffTime = today.getTime() - lastDate.getTime();
      const daysSince = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      
      return daysSince > 15;
    }).length;
  }, [clients, budgets]);

  const routeStats = useMemo(() => {
    if (!currentPos || routeSheet.length === 0) return { km: 0, time: 0 };
    let totalKm = 0;
    let lastLat = currentPos.lat;
    let lastLng = currentPos.lng;

    routeSheet.forEach(stop => {
      totalKm += calculateDistance(lastLat, lastLng, stop.lat, stop.lng);
      lastLat = stop.lat;
      lastLng = stop.lng;
    });

    return {
      km: Math.round(totalKm * 1.2),
      time: Math.round(totalKm * 1.2 * 3.5)
    };
  }, [routeSheet, currentPos]);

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
    mapRef.current = L.map('map-container', { zoomControl: false, attributionControl: false }).setView(defaultPos, 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(mapRef.current);
  };

  const updateMapMarkers = () => {
    if (!mapRef.current || !leafletLoaded.current) return;
    const L = (window as any).L;
    
    mapRef.current.eachLayer((layer: any) => {
      if (layer instanceof L.Marker || layer instanceof L.Polyline) {
        mapRef.current.removeLayer(layer);
      }
    });

    const points: [number, number][] = [];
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

    if (points.length > 1) {
      L.polyline(points, { color: '#3b82f6', weight: 6, opacity: 0.1, dashArray: '1, 10' }).addTo(mapRef.current);
      mapRef.current.fitBounds(L.polyline(points).getBounds(), { padding: [50, 50] });
    }
  };

  useEffect(() => {
    updateMapMarkers();
  }, [routeSheet, currentPos]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const resD = await fetch('https://dolarapi.com/v1/dolares/oficial');
        const dataD = await resD.json();
        setDolarData({ compra: dataD.compra, venta: dataD.venta });
      } catch (e) {}

      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition((pos) => {
          const { latitude, longitude } = pos.coords;
          setCurrentPos({ lat: latitude, lng: longitude });
          fetchWeather(latitude, longitude);
        });
      }
    };

    const fetchWeather = async (lat: number, lon: number) => {
      try {
        const resW = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`);
        const dataW = await resW.json();
        setWeather({ temp: Math.round(dataW.current_weather.temperature), code: dataW.current_weather.weathercode });
      } catch (e) {}
    };

    fetchData();
  }, []);

  const getCoordsFromText = (str: string) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
    const lat = (currentPos?.lat || -34.6) + (hash % 100) / 2000;
    const lng = (currentPos?.lng || -58.4) + ((hash >> 8) % 100) / 2000;
    return { lat, lng };
  };

  const optimizeRouteLogic = (stops: Stop[], startLat: number, startLng: number) => {
    const unvisited = [...stops];
    const optimized: Stop[] = [];
    let currLat = startLat;
    let currLng = startLng;

    while (unvisited.length > 0) {
      let closestIdx = 0;
      let minDistance = Infinity;
      for (let i = 0; i < unvisited.length; i++) {
        const dist = calculateDistance(currLat, currLng, unvisited[i].lat, unvisited[i].lng);
        if (dist < minDistance) {
          minDistance = dist;
          closestIdx = i;
        }
      }
      const nextStop = unvisited.splice(closestIdx, 1)[0];
      optimized.push(nextStop);
      currLat = nextStop.lat;
      currLng = nextStop.lng;
    }
    return optimized;
  };

  const generateFullRoute = () => {
    setIsGenerating(true);
    const todayStr = selectedRouteDate;
    
    // FILTRO: Solo pedidos en estado 'A Pagar'
    const provs = orders
      .filter((o:any) => o.fecha === todayStr && o.estado === 'A Pagar')
      .map((o:any) => {
        const fullAddress = (o.proveedor_direccion || '') + (o.proveedor_localidad ? `, ${o.proveedor_localidad}` : '');
        const coords = getCoordsFromText(o.proveedor + fullAddress);
        return {
          id: `p-${o.id}`, 
          name: o.proveedor || 'Proveedor', 
          address: fullAddress || 'Dirección', 
          type: 'provider' as const, 
          status: 'pending' as StopStatus,
          ...coords
        };
      });

    // FILTRO: Solo presupuestos en estado 'Pendiente'
    const clis = budgets
      .filter((b:any) => b.fecha === todayStr && b.estado === 'Pendiente')
      .map((b:any) => {
        const fullAddress = (b.direccion || '') + (b.cliente_localidad ? `, ${b.cliente_localidad}` : '');
        const coords = getCoordsFromText(b.cliente + fullAddress);
        return {
          id: `c-${b.presupuesto_id || b.id}`, 
          name: b.cliente || 'Cliente', 
          address: fullAddress || 'Dirección', 
          type: 'client' as const, 
          status: 'pending' as StopStatus,
          ...coords
        };
      });

    const allStops = [...provs, ...clis];
    
    if (currentPos && allStops.length > 0) {
      const optimized = optimizeRouteLogic(allStops, currentPos.lat, currentPos.lng);
      setRouteSheet(optimized);
    } else {
      setRouteSheet(allStops);
    }

    setTimeout(() => setIsGenerating(false), 800);
  };

  const optimizeRoute = () => {
    if (!currentPos || routeSheet.length < 2) return;
    const optimized = optimizeRouteLogic(routeSheet, currentPos.lat, currentPos.lng);
    setRouteSheet(optimized);
  };

  const onDragStart = (e: React.DragEvent, index: number) => {
    setDraggedItemIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const onDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedItemIndex === null || draggedItemIndex === index) return;
    const newList = [...routeSheet];
    const item = newList.splice(draggedItemIndex, 1)[0];
    newList.splice(index, 0, item);
    setDraggedItemIndex(index);
    setRouteSheet(newList);
  };

  const onDragEnd = () => setDraggedItemIndex(null);
  const deleteStop = (id: string) => setRouteSheet(routeSheet.filter(s => s.id !== id));
  const toggleStopStatus = (id: string, nextStatus: StopStatus) => setRouteSheet(prev => prev.map(s => s.id === id ? { ...s, status: nextStatus } : s));
  const startEditing = (stop: Stop) => { setEditingStopId(stop.id); setEditForm({ name: stop.name, address: stop.address }); };
  const saveEdit = () => { if (!editingStopId) return; setRouteSheet(prev => prev.map(s => s.id === editingStopId ? { ...s, name: editForm.name, address: editForm.address } : s)); setEditingStopId(null); };
  const addManualStop = () => { if (!newStopForm.name || !newStopForm.address) return; const coords = getCoordsFromText(newStopForm.name + newStopForm.address); const newStop: Stop = { id: `manual-${Date.now()}`, name: newStopForm.name, address: newStopForm.address, type: 'extra', status: 'pending', ...coords }; setRouteSheet([...routeSheet, newStop]); setNewStopForm({ name: '', address: '' }); setShowManualAdd(false); };

  const formattedDate = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: '2-digit', month: 'long' }).format(new Date());

  return (
    <div className="flex flex-col gap-4 lg:gap-8 animate-m3-fade-in pb-32 max-w-[1600px] mx-auto w-full px-2 lg:px-4">
      
      {/* ALERTA DE CLIENTES URGENTES */}
      {overdueCount > 0 && (
        <div className="bg-rose-600 p-6 rounded-[2.5rem] text-white shadow-2xl flex flex-col md:flex-row items-center justify-between gap-4 animate-pulse border-b-4 border-rose-800">
           <div className="flex items-center gap-4">
              <div className="p-3 bg-white/20 rounded-2xl"><AlertTriangle size={28} /></div>
              <div>
                 <h3 className="text-lg font-black uppercase tracking-tighter">Atención: Clientes Urgentes</h3>
                 <p className="text-[10px] font-bold opacity-80 uppercase tracking-widest">Hay {overdueCount} clientes que no compran hace más de 15 días</p>
              </div>
           </div>
           <button 
             onClick={onNavigateToFollowUp}
             className="px-8 py-3 bg-white text-rose-600 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl active:scale-95 transition-all flex items-center gap-2"
           >
              Revisar Seguimiento <ArrowRight size={16} />
           </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-5">
        <div className="md:col-span-2 bg-gradient-to-br from-emerald-600 to-teal-800 p-6 rounded-[2.5rem] text-white shadow-xl flex flex-col justify-between border-b-4 border-teal-900 relative overflow-hidden group">
          <div className="flex items-center gap-5 z-10">
            <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center shadow-lg border border-white/20 backdrop-blur-sm">
              <User size={28} />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase text-emerald-200 tracking-widest opacity-80">Sesión Activa: {userRole}</p>
              <h2 className="text-xl font-black truncate uppercase leading-tight tracking-tighter">{userName}</h2>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-white/10 z-10 flex justify-between items-center">
             <p className="text-[11px] font-black uppercase tracking-tighter flex items-center gap-2">
               <Calendar size={14} className="text-emerald-300" /> {formattedDate}
             </p>
             <div className="flex items-center gap-2 bg-black/20 px-4 py-1.5 rounded-full border border-white/5 backdrop-blur-md">
                <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse shadow-[0_0_8px_#34d399]" />
                <span className="text-[9px] font-black uppercase tracking-widest">En Línea</span>
             </div>
          </div>
          <Radio size={120} className="absolute -right-6 -bottom-6 opacity-5 text-white" />
        </div>

        <div className="bg-gradient-to-br from-amber-50 to-orange-100 p-6 rounded-[2.5rem] border-b-4 border-orange-200 shadow-lg flex items-center justify-between group relative overflow-hidden">
           <div className="flex items-center gap-5 relative z-10">
              <div className="w-14 h-14 bg-white text-orange-600 rounded-2xl flex items-center justify-center shadow-md border border-orange-200/50">
                <DollarSign size={28} />
              </div>
              <div>
                 <p className="text-[10px] font-black text-orange-800/40 uppercase tracking-widest leading-none mb-1.5">Dólar BNA</p>
                 <div className="flex gap-4">
                    <div className="flex flex-col"><span className="text-[7px] font-black text-orange-900/30 uppercase">Venta</span><span className="text-lg font-black text-orange-600 leading-none">${dolarData?.venta || '---'}</span></div>
                    <div className="flex flex-col"><span className="text-[7px] font-black text-orange-900/30 uppercase">Compra</span><span className="text-lg font-black text-slate-800 leading-none">${dolarData?.compra || '---'}</span></div>
                 </div>
              </div>
           </div>
           <TrendingUp size={24} className="text-orange-200 opacity-50 relative z-10" />
        </div>

        <div className="bg-gradient-to-br from-blue-50 to-indigo-100 p-6 rounded-[2.5rem] border-b-4 border-indigo-200 shadow-lg flex items-center justify-between group relative overflow-hidden">
           <div className="flex items-center gap-5 relative z-10">
              <div className="w-14 h-14 bg-white text-blue-600 rounded-2xl flex items-center justify-center shadow-md border border-blue-200/50">
                {weather?.temp > 22 ? <Sun size={28} /> : <CloudSun size={28} />}
              </div>
              <div>
                <p className="text-[10px] font-black text-blue-800/40 uppercase tracking-widest leading-none mb-1.5">Clima</p>
                <h4 className="text-xl font-black text-slate-800 uppercase tracking-tighter leading-none">
                  {weather?.temp || '--'}°C <span className="text-[10px] text-blue-400 opacity-60 ml-1">• {weather ? (weather.code === 0 ? 'DESPEJADO' : 'NUBES') : '---'}</span>
                </h4>
              </div>
           </div>
           <Activity size={24} className="text-blue-200 opacity-50 animate-pulse relative z-10" />
        </div>
      </div>

      <div className="bg-white rounded-[3rem] lg:rounded-[3.5rem] shadow-2xl overflow-hidden flex flex-col lg:flex-row border border-black/5 lg:h-[860px]">
        <div className="w-full lg:flex-1 h-[350px] lg:h-full relative order-1 lg:order-2 bg-slate-100">
           <div id="map-container" className="w-full h-full z-0 grayscale-[0.1]" />
           
           {/* ETIQUETA GPS ACTIVO - SE OCULTA SI HAY FORMULARIOS ABIERTOS */}
           {!showManualAdd && !editingStopId && (
             <div className="absolute top-6 left-6 right-6 z-[1000] pointer-events-none animate-m3-fade-in">
                <div className="bg-slate-900/90 backdrop-blur-xl px-6 py-4 rounded-3xl shadow-2xl border border-white/10 flex items-center justify-between pointer-events-auto">
                   <div className="flex items-center gap-4">
                      <div className="relative">
                         <div className="w-3 h-3 bg-emerald-400 rounded-full animate-ping absolute" />
                         <div className="w-3 h-3 bg-emerald-500 rounded-full relative" />
                      </div>
                      <div>
                         <span className="text-[10px] font-black text-white uppercase tracking-widest leading-none block">GPS ACTIVO</span>
                         <span className="text-[8px] font-bold text-slate-400 uppercase mt-1">Hoja de ruta dinámica</span>
                      </div>
                   </div>
                   <div className="flex items-center gap-6">
                      <div className="text-right">
                         <p className="text-sm font-black text-white leading-none">{routeStats.km} KM</p>
                         <p className="text-[8px] font-bold text-slate-500 uppercase mt-1">TOTAL</p>
                      </div>
                      <div className="text-right">
                         <p className="text-sm font-black text-emerald-400 leading-none">~{routeStats.time} min</p>
                         <p className="text-[8px] font-bold text-slate-500 uppercase mt-1">ESTIMADO</p>
                      </div>
                   </div>
                </div>
             </div>
           )}

           <div className="absolute bottom-6 left-6 z-[1000] bg-white/80 backdrop-blur-md p-3 rounded-2xl border border-black/5 shadow-xl flex flex-col gap-2 pointer-events-auto">
              <div className="flex items-center gap-2">
                 <div className="w-3 h-3 bg-blue-500 rounded-full" />
                 <span className="text-[8px] font-black uppercase text-slate-600">Por realizar</span>
              </div>
              <div className="flex items-center gap-2">
                 <div className="w-3 h-3 bg-emerald-500 rounded-full" />
                 <span className="text-[8px] font-black uppercase text-slate-600">Realizado</span>
              </div>
              <div className="flex items-center gap-2">
                 <div className="w-3 h-3 bg-rose-500 rounded-full" />
                 <span className="text-[8px] font-black uppercase text-slate-600">No realizado</span>
              </div>
           </div>
        </div>

        <div className="w-full lg:w-[500px] flex flex-col bg-slate-50 order-2 lg:order-1 h-[700px] lg:h-full border-r border-black/5">
          <div className="p-6 lg:p-8 bg-white border-b border-black/5 shrink-0 space-y-6 shadow-sm relative z-20">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
                  <Route size={20} className="text-emerald-600" /> Planificador
                </h3>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setShowManualAdd(!showManualAdd)} className={`p-4 rounded-2xl active:scale-90 transition-all border shadow-sm ${showManualAdd ? 'bg-rose-50 text-rose-600 border-rose-100' : 'bg-blue-50 text-blue-600 border-blue-100'}`}>
                  {showManualAdd ? <X size={20} /> : <Plus size={20} />}
                </button>
                <button onClick={generateFullRoute} disabled={isGenerating} className="p-4 bg-emerald-50 text-emerald-600 rounded-2xl active:scale-90 transition-all border border-emerald-100">
                  <RefreshCw size={20} className={isGenerating ? 'animate-spin' : ''} />
                </button>
              </div>
            </div>

            {showManualAdd && (
              <div className="bg-blue-50 p-5 rounded-[2rem] border-2 border-blue-100 animate-m3-sheet space-y-3">
                 <p className="text-[9px] font-black text-blue-600 uppercase tracking-widest ml-1">Agregar Destino Manual</p>
                 <input type="text" placeholder="Nombre del lugar..." value={newStopForm.name} onChange={e => setNewStopForm({...newStopForm, name: e.target.value})} className="w-full px-5 py-3.5 bg-white border-2 border-transparent focus:border-blue-400 rounded-2xl font-black text-xs outline-none" />
                 <input type="text" placeholder="Dirección..." value={newStopForm.address} onChange={e => setNewStopForm({...newStopForm, address: e.target.value})} className="w-full px-5 py-3.5 bg-white border-2 border-transparent focus:border-blue-400 rounded-2xl font-black text-xs outline-none" />
                 <button onClick={addManualStop} className="w-full py-4 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg">Confirmar Parada</button>
              </div>
            )}

            <div className="bg-slate-50/80 p-5 rounded-[2rem] border border-black/5 shadow-inner space-y-4">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                <CalendarDays size={14} className="text-emerald-500" /> Fecha del Recorrido
              </label>
              <input type="date" value={selectedRouteDate} onChange={(e) => setSelectedRouteDate(e.target.value)} className="w-full px-5 py-4 bg-white border-2 border-transparent focus:border-emerald-500 rounded-2xl font-black text-xs outline-none shadow-sm" />
            </div>

            <div className="flex gap-3">
               <button onClick={optimizeRoute} disabled={routeSheet.length < 2} className="flex-1 py-4 bg-slate-900 text-emerald-400 rounded-2xl font-black text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-3 active:scale-95 disabled:opacity-30 transition-all shadow-xl">
                 <Zap size={16} /> Optimizar Itinerario
               </button>
               <button onClick={() => setRouteSheet([])} className="p-4 bg-rose-50 text-rose-500 rounded-2xl active:scale-95 border border-rose-100"><Trash2 size={20} /></button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4 scrollbar-hide bg-slate-50/50">
            {routeSheet.length > 0 ? (
              routeSheet.map((stop, idx) => (
                <div key={stop.id} draggable onDragStart={(e) => onDragStart(e, idx)} onDragOver={(e) => onDragOver(e, idx)} onDragEnd={onDragEnd} className={`bg-white p-5 rounded-[2.2rem] shadow-sm border transition-all relative overflow-hidden group cursor-grab active:cursor-grabbing ${draggedItemIndex === idx ? 'opacity-40 border-emerald-500 scale-95' : 'border-black/5'} ${stop.status === 'completed' ? 'border-l-8 border-l-emerald-500' : stop.status === 'failed' ? 'border-l-8 border-l-rose-500' : 'border-l-8 border-l-blue-500'}`}>
                  {editingStopId === stop.id ? (
                    <div className="space-y-3 animate-m3-fade-in w-full">
                       <input type="text" value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} className="w-full px-4 py-2 bg-slate-50 rounded-xl font-black text-xs outline-none border border-emerald-100" />
                       <input type="text" value={editForm.address} onChange={e => setEditForm({...editForm, address: e.target.value})} className="w-full px-4 py-2 bg-slate-50 rounded-xl font-black text-xs outline-none border border-emerald-100" />
                       <div className="flex gap-2">
                          <button onClick={saveEdit} className="flex-1 py-2 bg-emerald-600 text-white rounded-xl font-black text-[10px] uppercase">Guardar</button>
                          <button onClick={() => setEditingStopId(null)} className="flex-1 py-2 bg-slate-100 text-slate-500 rounded-xl font-black text-[10px] uppercase">Cerrar</button>
                       </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-5">
                      <div className="flex flex-col items-center gap-2 shrink-0">
                         <GripVertical size={20} className="text-slate-200 group-hover:text-slate-400 transition-colors" />
                         <div className={`w-10 h-10 rounded-2xl flex items-center justify-center font-black text-xs shadow-lg border-b-4 ${stop.status === 'completed' ? 'bg-emerald-600 text-white border-emerald-800' : stop.status === 'failed' ? 'bg-rose-600 text-white border-rose-800' : 'bg-blue-600 text-white border-blue-800'}`}>
                           {idx + 1}
                         </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                           <span className={`text-[7px] font-black px-2 py-0.5 rounded uppercase tracking-widest ${stop.type === 'provider' ? 'bg-blue-50 text-blue-700' : stop.type === 'client' ? 'bg-emerald-50 text-emerald-700' : 'bg-purple-50 text-purple-700'}`}>
                             {stop.type === 'provider' ? 'Retiro' : stop.type === 'client' ? 'Entrega' : 'Manual'}
                           </span>
                           {stop.status === 'completed' && <span className="text-[7px] font-black bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded uppercase">Realizado</span>}
                           {stop.status === 'failed' && <span className="text-[7px] font-black bg-rose-100 text-rose-700 px-2 py-0.5 rounded uppercase">No realizado</span>}
                        </div>
                        <h4 className="text-[12px] font-black text-slate-900 uppercase truncate tracking-tight">{stop.address}</h4>
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter mt-1 line-clamp-1">{stop.name}</p>
                      </div>
                      <div className="flex flex-col gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-all">
                          <button onClick={() => deleteStop(stop.id)} className="p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all"><Trash2 size={16}/></button>
                          <button onClick={() => startEditing(stop)} className="p-2 text-slate-300 hover:text-blue-500 hover:bg-blue-50 rounded-xl transition-all"><Edit3 size={16}/></button>
                      </div>
                    </div>
                  )}
                  {!editingStopId && (
                    <div className="flex gap-2 mt-4 pt-4 border-t border-slate-50 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => toggleStopStatus(stop.id, 'completed')} className={`flex-1 py-2 rounded-xl text-[8px] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all ${stop.status === 'completed' ? 'bg-emerald-600 text-white shadow-lg' : 'bg-slate-100 text-slate-500 hover:bg-emerald-50'}`}>
                           <CheckCircle2 size={14} /> Realizado
                        </button>
                        <button onClick={() => toggleStopStatus(stop.id, 'failed')} className={`flex-1 py-2 rounded-xl text-[8px] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all ${stop.status === 'failed' ? 'bg-rose-600 text-white shadow-lg' : 'bg-slate-100 text-slate-500 hover:bg-emerald-50'}`}>
                           <XCircle size={14} /> No Realizado
                        </button>
                        <button onClick={() => toggleStopStatus(stop.id, 'pending')} className={`px-4 py-2 rounded-xl text-[8px] font-black uppercase transition-all ${stop.status === 'pending' ? 'bg-blue-600 text-white shadow-lg' : 'bg-slate-100 text-slate-400'}`}>Reset</button>
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center opacity-20 py-20">
                <MapPinned size={48} className="mb-4" />
                <p className="text-[10px] font-black uppercase tracking-[0.3em]">No hay destinos asignados</p>
              </div>
            )}
          </div>

          <div className="p-6 bg-white border-t border-black/5 shadow-2xl relative z-20">
             <button onClick={() => { const dests = routeSheet.map(s => encodeURIComponent(s.address)).join('/'); window.open(`https://www.google.com/maps/dir/My+Location/${dests}`, '_blank'); }} disabled={routeSheet.length === 0} className="w-full py-5 bg-emerald-600 text-white rounded-[2rem] font-black text-sm uppercase tracking-[0.2em] shadow-2xl shadow-emerald-500/20 flex items-center justify-center gap-4 active:scale-95 transition-all disabled:opacity-30">
                <Navigation size={22} className="animate-pulse" /> Iniciar Ruta Google Maps
             </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default memo(Dashboard);