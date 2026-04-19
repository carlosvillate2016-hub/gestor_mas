import React, { useState, useEffect, memo, useRef, useMemo } from 'react';
import { 
  User, Calendar, Clock, CloudSun, Sun, Moon, Cloud, Cloudy, CloudFog,
  CloudDrizzle, CloudRain, CloudSnow, CloudLightning, CloudHail,
  MapPin, Navigation, Route, Trash2, Plus, 
  RefreshCw, ChevronUp, ChevronDown, 
  Activity, MapPinned, DollarSign, Radio, 
  TrendingUp, ChevronRight, ChevronLeft,
  Zap, Timer, Ruler, MousePointer2, GripVertical,
  CalendarDays, ArrowRight, CheckCircle2, XCircle, Edit3, Save, X, AlertTriangle, ExternalLink,
  Play, SearchCheck
} from 'lucide-react';

// Mapeo de códigos WMO de Open-Meteo a íconos + descripción
// Ref: https://open-meteo.com/en/docs (weathercode)
const getWeatherInfo = (code: number | undefined, isDay: boolean = true) => {
  if (code === undefined || code === null) {
    return { Icon: CloudSun, label: 'Clima' };
  }
  if (code === 0) return { Icon: isDay ? Sun : Moon, label: isDay ? 'Despejado' : 'Noche despejada' };
  if (code === 1) return { Icon: isDay ? Sun : Moon, label: 'Mayormente despejado' };
  if (code === 2) return { Icon: CloudSun, label: 'Parcialmente nublado' };
  if (code === 3) return { Icon: Cloudy, label: 'Nublado' };
  if (code === 45 || code === 48) return { Icon: CloudFog, label: 'Niebla' };
  if (code >= 51 && code <= 57) return { Icon: CloudDrizzle, label: 'Llovizna' };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { Icon: CloudRain, label: 'Lluvia' };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { Icon: CloudSnow, label: 'Nieve' };
  if (code === 95) return { Icon: CloudLightning, label: 'Tormenta' };
  if (code === 96 || code === 99) return { Icon: CloudHail, label: 'Tormenta con granizo' };
  return { Icon: CloudSun, label: 'Clima' };
};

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
  const date = new Date();
  const dayName = new Intl.DateTimeFormat('es-AR', { weekday: 'long' }).format(date);
  const dayNum = date.getDate();
  const monthName = new Intl.DateTimeFormat('es-AR', { month: 'long' }).format(date);
  const year = date.getFullYear();
  return `${dayName}, ${dayNum} de ${monthName} de ${year}`;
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
  const [followUpConfig, setFollowUpConfig] = useState({ days: 15, dashboardAlert: true });
  const [showFollowUpBanner, setShowFollowUpBanner] = useState(false);
  
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualName, setManualName] = useState('');
  const [manualAddress, setManualAddress] = useState('');
  
  const mapRef = useRef<any>(null);
  const leafletLoaded = useRef(false);

  useEffect(() => {
    fetch('https://dolarapi.com/v1/dolares/oficial').then(r => r.json()).then(d => setDolarData(d)).catch(e => console.error("Error Dólar:", e));
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const { latitude, longitude } = pos.coords;
        setCurrentPos({ lat: latitude, lng: longitude });
        fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true`).then(r => r.json()).then(d => setWeather(d.current_weather)).catch(e => console.error("Error Clima:", e));
      }, () => {
        setCurrentPos({ lat: -34.6083, lng: -58.4450 });
      });
    }

    // Cargar configuración de seguimiento
    const loadConfig = async () => {
      try {
        const session = JSON.parse(sessionStorage.getItem('gestor_mas_session') || '{}');
        if (!session.admin_id) return;
        const res = await fetch(`./api.php?action=fetch&table=configuracion&admin_id=${session.admin_id}`);
        const data = await res.json();
        const cfg = data.find((c: any) => c.clave === 'followup_settings');
        if (cfg?.valor) {
          const parsed = typeof cfg.valor === 'string' ? JSON.parse(cfg.valor) : cfg.valor;
          setFollowUpConfig(parsed);
          if (parsed.dashboardAlert) setShowFollowUpBanner(true);
        } else {
          setShowFollowUpBanner(true);
        }
      } catch (e) { console.error(e); }
    };
    loadConfig();
  }, []);

  const overdueCount = useMemo(() => {
    if (!followUpConfig.dashboardAlert || clients.length === 0) return 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return clients.filter(client => {
      const rSocial = (client.razon_social || "").trim().toUpperCase();
      const nComercial = (client.nombre_comercial || "").trim().toUpperCase();

      const clientBudgets = budgets
        .filter(b => {
          if (!b.cliente || b.estado === 'Anulado') return false;
          const bCliente = String(b.cliente).trim().toUpperCase();
          return bCliente === rSocial || bCliente === nComercial;
        })
        .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());

      const lastBudget = clientBudgets[0];
      if (!lastBudget || !lastBudget.fecha) return false;

      const lastDate = new Date(lastBudget.fecha + 'T00:00:00');
      const diffTime = today.getTime() - lastDate.getTime();
      const daysSince = Math.floor(diffTime / (1000 * 60 * 60 * 24));

      return daysSince >= followUpConfig.days;
    }).length;
  }, [clients, budgets, followUpConfig]);

  useEffect(() => {
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link'); link.id = 'leaflet-css'; link.rel = 'stylesheet'; link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(link);
    }
    if (!document.getElementById('leaflet-js')) {
      const script = document.createElement('script'); script.id = 'leaflet-js'; script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.onload = () => { leafletLoaded.current = true; initMap(); }; document.head.appendChild(script);
    } else { leafletLoaded.current = true; initMap(); }
  }, []);

  const initMap = () => {
    if (!leafletLoaded.current || !document.getElementById('map-container') || mapRef.current) return;
    const L = (window as any).L;
    const defaultPos: [number, number] = currentPos ? [currentPos.lat, currentPos.lng] : [-34.6083, -58.4450];
    mapRef.current = L.map('map-container', { zoomControl: false, attributionControl: false }).setView(defaultPos, 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(mapRef.current);
  };

  const updateMapMarkers = () => {
    if (!mapRef.current || !leafletLoaded.current) return;
    const L = (window as any).L;
    mapRef.current.eachLayer((layer: any) => { if (layer instanceof L.Marker || layer instanceof L.Polyline) mapRef.current.removeLayer(layer); });
    const points: [number, number][] = [];
    
    if (currentPos) {
      const pos: [number, number] = [currentPos.lat, currentPos.lng]; 
      points.push(pos);
      L.marker(pos, { icon: L.divIcon({ className: 'gps-dot', html: `<div class="w-6 h-6 bg-blue-500 border-4 border-white rounded-full shadow-xl animate-pulse"></div>`, iconSize: [24, 24], iconAnchor: [12, 12] }) }).addTo(mapRef.current);
    }

    routeSheet.forEach((stop, idx) => {
      const pos: [number, number] = [stop.lat, stop.lng]; 
      points.push(pos);
      let color = stop.status === 'completed' ? '#10b981' : stop.status === 'failed' ? '#ef4444' : '#3b82f6';
      L.marker(pos, { icon: L.divIcon({ className: 'stop-marker', html: `<div style="background-color: ${color};" class="w-10 h-10 text-white font-black rounded-2xl border-4 border-white shadow-2xl flex items-center justify-center text-[11px] transform rotate-45 transition-all duration-300"><span class="-rotate-45">${idx + 1}</span></div>`, iconSize: [40, 40], iconAnchor: [20, 20] }) }).addTo(mapRef.current);
    });

    if (points.length > 1) {
      L.polyline(points, { color: '#3b82f6', weight: 4, opacity: 0.4, dashArray: '8, 8' }).addTo(mapRef.current);
      const bounds = L.latLngBounds(points);
      mapRef.current.fitBounds(bounds, { padding: [50, 50] });
    }
  };

  useEffect(() => { updateMapMarkers(); }, [routeSheet, currentPos]);

  const generateAutomaticRoute = () => {
    setIsGenerating(true);
    const todaySales = budgets.filter((b: any) => b.fecha === selectedRouteDate && b.estado === 'Pendiente');
    const todayOrders = orders.filter((o: any) => o.fecha === selectedRouteDate && o.estado === 'Pendiente');

    const providerStops: Stop[] = [];
    const clientStops: Stop[] = [];
    
    todayOrders.forEach(o => {
      providerStops.push({ 
        id: `o-${o.id}`, 
        name: o.proveedor || 'Proveedor', 
        address: (o.proveedor_direccion || 'D/S').toUpperCase(), 
        type: 'provider', 
        status: 'pending', 
        lat: -34.61 - (Math.random() * 0.04),
        lng: -58.44 - (Math.random() * 0.04)
      });
    });

    todaySales.forEach(s => {
      clientStops.push({ 
        id: `s-${s.presupuesto_id || s.id}`, 
        name: (s.nombre_comercial || s.cliente || 'Cliente').toUpperCase(), 
        address: (s.direccion || 'D/S').toUpperCase(), 
        type: 'client', 
        status: 'pending', 
        lat: -34.61 + (Math.random() * 0.04 - 0.02), 
        lng: -58.44 + (Math.random() * 0.04 - 0.02) 
      });
    });

    setTimeout(() => { 
      setRouteSheet([...providerStops, ...clientStops]); 
      setIsGenerating(false); 
    }, 800);
  };

  const startFullNavigation = () => {
    if (routeSheet.length === 0) return;
    const origin = currentPos ? `${currentPos.lat},${currentPos.lng}` : '';
    const destination = encodeURIComponent(routeSheet[routeSheet.length - 1].address);
    const waypoints = routeSheet.slice(0, -1).map(stop => encodeURIComponent(stop.address)).join('|');
    const url = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&waypoints=${waypoints}&travelmode=driving`;
    window.open(url, '_blank');
  };

  const addManualStop = () => {
    if (!manualName || !manualAddress) return;
    const newStop: Stop = {
      id: `manual-${Date.now()}`,
      name: manualName.toUpperCase(),
      address: manualAddress.toUpperCase(),
      type: 'extra',
      status: 'pending',
      lat: (currentPos?.lat || -34.6083) + (Math.random() * 0.01),
      lng: (currentPos?.lng || -58.4450) + (Math.random() * 0.01)
    };
    setRouteSheet([...routeSheet, newStop]);
    setManualName(''); setManualAddress(''); setShowManualForm(false);
  };

  const moveStop = (index: number, direction: 'up' | 'down') => {
    const nextStops = [...routeSheet];
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= nextStops.length) return;
    [nextStops[index], nextStops[target]] = [nextStops[target], nextStops[index]];
    setRouteSheet(nextStops);
  };

  return (
    <div className="flex flex-col gap-6 animate-m3-sheet pb-32 max-w-[1600px] mx-auto w-full px-2 lg:px-4">
      
      {/* BANNER DE SEGUIMIENTO DE CLIENTES */}
      {showFollowUpBanner && overdueCount > 0 && (
        <div className="bg-rose-600 p-6 rounded-[2.5rem] text-white shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6 animate-m3-sheet border-b-4 border-rose-800/30 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10 rotate-12"><SearchCheck size={100} /></div>
          <div className="flex items-center gap-5 relative z-10">
            <div className="p-4 bg-white/20 rounded-3xl backdrop-blur-md shadow-lg border border-white/10">
              <AlertTriangle size={32} className="text-white animate-pulse" />
            </div>
            <div>
              <h3 className="text-xl font-black uppercase tracking-tighter">Atención: Cartera en Mora</h3>
              <p className="text-[10px] font-bold opacity-80 uppercase tracking-widest">Hay {overdueCount} clientes con más de {followUpConfig.days} días sin operaciones.</p>
            </div>
          </div>
          <div className="flex gap-3 relative z-10 w-full md:w-auto">
            <button 
              onClick={onNavigateToFollowUp}
              className="flex-1 md:flex-none px-8 py-4 bg-white text-rose-600 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl active:scale-95 transition-all flex items-center justify-center gap-2"
            >
              Revisar Ahora <ChevronRight size={16} />
            </button>
            <button 
              onClick={() => setShowFollowUpBanner(false)}
              className="p-4 bg-white/10 hover:bg-white/20 rounded-2xl border border-white/10 transition-all"
            >
              <X size={20} />
            </button>
          </div>
        </div>
      )}

      {/* WIDGETS SUPERIORES */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-emerald-600 p-6 rounded-[2.5rem] text-white flex flex-col items-center justify-center text-center min-h-[140px] relative overflow-hidden shadow-xl border-b-4 border-emerald-800/30">
           <User size={70} className="absolute -right-4 -bottom-4 opacity-10 rotate-12" />
           <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60 mb-2">Operario Activo</p>
           <h3 className="text-lg lg:text-xl font-black uppercase truncate leading-tight w-full drop-shadow-md">{userName}</h3>
        </div>

        {(() => {
          const { Icon: WeatherIcon, label: weatherLabel } = getWeatherInfo(weather?.weathercode, weather?.is_day !== 0);
          return (
            <div className="bg-blue-500 p-6 rounded-[2.5rem] text-white flex flex-col items-center justify-center text-center min-h-[140px] relative overflow-hidden shadow-xl border-b-4 border-blue-700/30">
               <WeatherIcon size={70} className="absolute -right-4 -bottom-4 opacity-10 rotate-12" />
               <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60 mb-2">Clima Local</p>
               <div className="flex items-center gap-2">
                 <WeatherIcon size={32} className="drop-shadow-md shrink-0" strokeWidth={2.2} />
                 <h3 className="text-3xl font-black drop-shadow-md">{weather ? `${weather.temperature}°C` : '--°C'}</h3>
               </div>
               {weather && (
                 <p className="text-[9px] font-bold uppercase tracking-wider opacity-80 mt-1 truncate max-w-full">{weatherLabel}</p>
               )}
            </div>
          );
        })()}

        <div className="bg-slate-800 p-6 rounded-[2.5rem] text-white flex flex-col items-center justify-center text-center min-h-[140px] relative overflow-hidden shadow-xl border-b-4 border-slate-950/30">
           <DollarSign size={70} className="absolute -right-4 -bottom-4 opacity-10 rotate-12" />
           <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60 mb-3">Dólar Oficial</p>
           <div className="flex items-center gap-4 w-full justify-center">
              <div className="flex flex-col">
                 <span className="text-[8px] font-black uppercase opacity-40">Compra</span>
                 <span className="text-lg font-black tracking-tight">$ {dolarData?.compra || '---'}</span>
              </div>
              <div className="w-px h-8 bg-white/10" />
              <div className="flex flex-col">
                 <span className="text-[8px] font-black uppercase opacity-40">Venta</span>
                 <span className="text-lg font-black tracking-tight text-emerald-400">$ {dolarData?.venta || '---'}</span>
              </div>
           </div>
        </div>

        <div className="bg-orange-500 p-6 rounded-[2.5rem] text-white flex flex-col items-center justify-center text-center min-h-[140px] relative overflow-hidden shadow-xl border-b-4 border-orange-700/30">
           <CalendarDays size={70} className="absolute -right-4 -bottom-4 opacity-10 rotate-12" />
           <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60 mb-2">Fecha Hoy</p>
           <h3 className="text-[11px] font-black uppercase leading-relaxed max-w-[150px] drop-shadow-md">{getLongDate()}</h3>
        </div>
      </div>

      {/* PLANIFICADOR Y MAPA */}
      <div className="bg-white rounded-[3rem] shadow-2xl overflow-hidden flex flex-col lg:flex-row border border-black/5 lg:h-[750px]">
        
        {/* IZQUIERDA: LISTA DE PARADAS */}
        <div className="w-full lg:w-[450px] bg-slate-50 flex flex-col border-r border-black/5 h-[50vh] lg:h-full">
          <header className="p-6 bg-white border-b space-y-4 shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-600 rounded-xl text-white shadow-lg"><MapPinned size={20}/></div>
                <h2 className="text-sm font-black uppercase tracking-widest text-slate-800">Hoja de Ruta</h2>
              </div>
              <div className="flex gap-2">
                <button onClick={generateAutomaticRoute} disabled={isGenerating} className="p-3 bg-slate-900 text-emerald-400 rounded-2xl hover:scale-105 active:scale-95 transition-all shadow-xl disabled:opacity-50" title="Generar Automático">
                  {isGenerating ? <RefreshCw size={18} className="animate-spin"/> : <Zap size={18}/>}
                </button>
                {routeSheet.length > 0 && (
                  <button onClick={startFullNavigation} className="p-3 bg-blue-600 text-white rounded-2xl hover:scale-105 active:scale-95 transition-all shadow-xl flex items-center gap-2" title="Iniciar Ruta Completa">
                    <Play size={18} fill="currentColor" />
                    <span className="text-[10px] font-black uppercase tracking-widest hidden sm:block">Iniciar Ruta</span>
                  </button>
                )}
              </div>
            </div>
            <div className="flex gap-2">
              <input type="date" value={selectedRouteDate} onChange={e => setSelectedRouteDate(e.target.value)} className="flex-1 px-4 py-3 bg-slate-100 rounded-xl font-black text-[10px] outline-none" />
              <button onClick={() => setShowManualForm(!showManualForm)} className="p-3 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-100 shadow-sm active:scale-90"><Plus size={18}/></button>
            </div>

            {showManualForm && (
              <div className="bg-emerald-50 p-4 rounded-2xl border-2 border-emerald-100 animate-m3-sheet space-y-3">
                 <h4 className="text-[10px] font-black uppercase text-emerald-800 tracking-widest">Añadir Parada Manual</h4>
                 <input value={manualName} onChange={e => setManualName(e.target.value)} placeholder="NOMBRE DEL LUGAR" className="w-full px-4 py-2 text-[10px] font-black uppercase bg-white rounded-lg border-none outline-none" />
                 <input value={manualAddress} onChange={e => setManualAddress(e.target.value)} placeholder="DIRECCIÓN / DESCRIPCIÓN" className="w-full px-4 py-2 text-[10px] font-black uppercase bg-white rounded-lg border-none outline-none" />
                 <div className="flex gap-2">
                    <button onClick={addManualStop} className="flex-1 py-2 bg-emerald-600 text-white text-[10px] font-black uppercase rounded-lg shadow-md">Confirmar</button>
                    <button onClick={() => setShowManualForm(false)} className="px-4 py-2 bg-slate-200 text-slate-600 text-[10px] font-black uppercase rounded-lg">Cerrar</button>
                 </div>
              </div>
            )}
          </header>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-hide">
            {routeSheet.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center opacity-20 p-10"><Route size={64} className="mb-4" /><p className="text-[10px] font-black uppercase tracking-widest leading-relaxed">Sin paradas activas.<br/>Use el rayo para cargar pendientes.</p></div>
            ) : (
              routeSheet.map((stop, idx) => (
                <div key={stop.id} className={`p-4 rounded-[2rem] border-2 transition-all flex gap-4 ${stop.status === 'completed' ? 'bg-emerald-50 border-emerald-100' : stop.status === 'failed' ? 'bg-rose-50 border-rose-100' : 'bg-white border-black/5'}`}>
                  <div className="flex flex-col items-center gap-2">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-xs text-white ${stop.status === 'completed' ? 'bg-emerald-600' : 'bg-blue-600'}`}>{idx + 1}</div>
                    <div className="flex-1 w-px bg-slate-100" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start">
                      <span className={`text-[7px] font-black uppercase px-2 py-0.5 rounded-md ${stop.type === 'provider' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>{stop.type === 'provider' ? 'Compra' : stop.type === 'client' ? 'Venta' : 'Extra'}</span>
                    </div>
                    <h4 className="text-[11px] font-black text-slate-800 uppercase truncate mt-1">{stop.address}</h4>
                    <p className="text-[9px] font-bold text-slate-400 uppercase truncate"><User size={8} className="inline mr-1"/> {stop.name}</p>
                    <div className="flex gap-2 mt-3">
                      <button onClick={() => { const next = [...routeSheet]; next[idx].status = 'completed'; setRouteSheet(next); }} className="flex-1 py-2 bg-emerald-600 text-white rounded-lg text-[8px] font-black uppercase tracking-widest shadow-md flex items-center justify-center gap-1">
                        <CheckCircle2 size={10} /> Visto
                      </button>
                      <button onClick={() => { const next = [...routeSheet]; next[idx].status = 'failed'; setRouteSheet(next); }} className="flex-1 py-2 bg-rose-100 text-rose-600 rounded-lg text-[8px] font-black uppercase tracking-widest">Error</button>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 opacity-40">
                    <button onClick={() => moveStop(idx, 'up')} className="p-1 hover:text-emerald-600"><ChevronUp size={16}/></button>
                    <button onClick={() => moveStop(idx, 'down')} className="p-1 hover:text-emerald-600"><ChevronDown size={16}/></button>
                    <button onClick={() => setRouteSheet(routeSheet.filter((_, i) => i !== idx))} className="p-1 hover:text-rose-600 mt-2"><Trash2 size={16}/></button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* DERECHA: MAPA */}
        <div className="flex-1 relative flex flex-col min-h-[40vh] lg:min-h-0">
          <div id="map-container" className="flex-1 z-0 grayscale-[0.2] contrast-[1.1]" />
          
          <div className="absolute top-4 right-4 z-10 w-48 lg:w-72 space-y-2 pointer-events-none">
             <div className="bg-slate-900/90 backdrop-blur-xl p-3 rounded-[1.5rem] border border-white/10 shadow-2xl pointer-events-auto">
                <div className="flex items-center gap-2 mb-2 text-orange-400">
                   <Radio size={14} className="animate-pulse" />
                   <span className="text-[8px] font-black uppercase tracking-widest">Tránsito en Vivo</span>
                </div>
                <div className="space-y-2">
                   <div className="flex items-center gap-2 bg-white/5 p-2 rounded-xl border border-white/5">
                      <AlertTriangle size={12} className="text-rose-500"/>
                      <p className="text-[8px] font-black text-white uppercase truncate">Alerta en Ruta</p>
                   </div>
                </div>
             </div>
          </div>

          <div className="absolute bottom-4 left-4 right-4 lg:left-auto lg:w-72 z-10">
            <div className="bg-white p-4 rounded-[2rem] shadow-2xl border border-black/5 flex justify-between items-center gap-2">
              <div className="text-center flex-1">
                <div className="flex items-center justify-center gap-1 text-emerald-600 mb-0.5"><Ruler size={12}/><span className="text-[7px] font-black uppercase">Distancia</span></div>
                <h4 className="text-lg font-black text-slate-800 tracking-tighter">-- km</h4>
              </div>
              <div className="w-px h-8 bg-slate-100" />
              <div className="text-center flex-1">
                <div className="flex items-center justify-center gap-1 text-blue-600 mb-0.5"><Timer size={12}/><span className="text-[7px] font-black uppercase">Tiempo</span></div>
                <h4 className="text-lg font-black text-slate-800 tracking-tighter">-- min</h4>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default memo(Dashboard);