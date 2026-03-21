"use client";

import React, { useEffect, useState, useRef } from 'react';
import { Heart, Mic, MapPin, Plus, Loader2, Search, CalendarDays, X, Check, MicOff, Volume2, ArrowLeft } from 'lucide-react'; // Añadido ArrowLeft
import { useRouter } from 'next/navigation'; // Añadido useRouter
import dynamic from 'next/dynamic';
import 'leaflet/dist/leaflet.css';

// --- CONFIGURACIÓN DEL MAPA ---
const MapContainer = dynamic(() => import('react-leaflet').then((mod) => mod.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import('react-leaflet').then((mod) => mod.TileLayer), { ssr: false });
const Marker = dynamic(() => import('react-leaflet').then((mod) => mod.Marker), { ssr: false });
const Popup = dynamic(() => import('react-leaflet').then((mod) => mod.Popup), { ssr: false });

const API_BASE = "http://localhost:8080";

const speakText = (text: string) => {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel(); 
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'es-ES';
    utterance.rate = 0.9; 
    utterance.pitch = 1;
    window.speechSynthesis.speak(utterance);
  }
};

const EventModal = ({ event, onClose, onConfirm }: { event: any, onClose: () => void, onConfirm: () => void }) => {
  if (!event) return null;
  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl relative animate-in fade-in zoom-in duration-200">
        <button onClick={onClose} className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 bg-slate-100 p-2 rounded-full transition">
          <X size={20} />
        </button>
        <div className="flex items-center gap-3 mb-4">
            <div className="bg-red-100 text-red-600 p-3 rounded-2xl">
                <CalendarDays size={28}/>
            </div>
            <h3 className="text-2xl font-black text-slate-800 leading-tight pr-8">{event.titulo || event.nombre}</h3>
        </div>
        <div className="space-y-4 mb-8">
            <div className="flex items-center gap-2 text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100">
                <MapPin size={18} className="text-red-500"/> 
                <span className="font-medium">{event.horario || "Horario a convenir"} - {event.ciudad || "Ubicación central"}</span>
            </div>
            <div className="text-xs font-bold bg-blue-100 text-blue-700 px-3 py-2 rounded-full inline-flex w-fit">
                Plazas: {(Number(event?.plazas_disponibles ?? 0) || 0)}/{(Number(event?.plazas_totales ?? event?.plazas_disponibles ?? 10) || 10)}
            </div>
            <p className="text-slate-500 leading-relaxed">
                {event.justification || event.descripcion_detallada || "Ayúdanos en esta actividad. Tu perfil encaja perfectamente con lo que necesitamos."}
            </p>
        </div>
        <button onClick={onConfirm} className="w-full bg-red-600 text-white py-4 rounded-2xl font-bold text-lg hover:bg-black transition flex items-center justify-center gap-2 shadow-lg shadow-red-200">
            <Check size={24}/> Confirmar Asistencia
        </button>
      </div>
    </div>
  );
};

export default function VolunteerPanel() {
  const router = useRouter(); // Inicializamos el router
  const [user, setUser] = useState<any>(null);
  const [volData, setVolData] = useState<any>(null); 
  
  const [personalRecs, setPersonalRecs] = useState<any[]>([]);
  const [searchRecs, setSearchRecs] = useState<any[]>([]);
  const [localEvents, setLocalEvents] = useState<any[]>([]);
  const [sedes, setSedes] = useState<any[]>([]);
  const [mapEvents, setMapEvents] = useState<any[]>([]);
  const [allEvents, setAllEvents] = useState<any[]>([]);
  const [orangeIcon, setOrangeIcon] = useState<any>(null);
  
  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [searchText, setSearchText] = useState("");
  
  const [isRecording, setIsRecording] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<any>(null);
  const [voiceModalOpen, setVoiceModalOpen] = useState(false); 

  // --- ESTADOS PARA CREAR EVENTO ---
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [newEvent, setNewEvent] = useState({
      titulo: '', 
      ciudad: '', 
      fecha: '', 
      horario: '', 
      codigo_postal: '',
      plazas_disponibles: 10, 
      descripcion_detallada: ''
  });
  
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    import('leaflet').then((L) => {
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
        iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
      });
      
      setOrangeIcon(new L.Icon({
        iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-orange.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41]
      }));
    });
  }, []);

  useEffect(() => {
    const storedUser = localStorage.getItem('caritas_user');
    let parsedUser: any = null;

    if (storedUser) {
      parsedUser = JSON.parse(storedUser);
      setUser(parsedUser);
      fetchInitialData(parsedUser.id_usuario);
    } else {
      router.push('/'); 
      return;
    }

    if (typeof window !== 'undefined' && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = false;
        recognitionRef.current.interimResults = false;
        recognitionRef.current.lang = 'es-ES'; 

        recognitionRef.current.onresult = (event: any) => {
            const transcript = event.results[0][0].transcript;
            setSearchText(transcript); 
            triggerSearch(transcript, parsedUser?.id_usuario || "", true);
        };

        recognitionRef.current.onerror = (event: any) => {
            console.error("Error reconociendo voz:", event.error);
            setIsRecording(false);
        };

        recognitionRef.current.onend = () => {
            setIsRecording(false);
        };
    }
  }, []);

  const fetchInitialData = async (userId: string) => {
    try {
      let ciudadVoluntario = ""; 
      let edadVoluntario = 0;    
      
      const profileRes = await fetch(`${API_BASE}/profiles/volunteer/${userId}`);
      if (profileRes.ok) {
          const profileData = await profileRes.json();
          if (profileData.ciudad) ciudadVoluntario = profileData.ciudad;
          if (profileData.edad) edadVoluntario = parseInt(profileData.edad, 10); 
      }

      setVolData({ ciudad: ciudadVoluntario, edad: edadVoluntario });
      
      if (ciudadVoluntario) {
          fetchLocalEvents(ciudadVoluntario);
      }

      const recRes = await fetch(`${API_BASE}/api/recommendations/volunteer/${userId}`);
      if (recRes.ok) {
        const recData = await recRes.json();
        if (recData.eventos) setPersonalRecs(recData.eventos);
      }

      const sedesRes = await fetch(`${API_BASE}/api/sedes`);
      if (sedesRes.ok) {
        const sedesData = await sedesRes.json();
        if (sedesData.sedes) setSedes(sedesData.sedes);
      }

      const mapEventsRes = await fetch(`${API_BASE}/api/events/map`);
      if (mapEventsRes.ok) {
          const mapData = await mapEventsRes.json();
          if (mapData.eventos_mapa) setMapEvents(mapData.eventos_mapa);
      }

      // Fetch de todos los eventos disponibles
      const allEventsRes = await fetch(`${API_BASE}/api/events`);
      if (allEventsRes.ok) {
          const allEventsData = await allEventsRes.json();
          const eventsArray = Array.isArray(allEventsData) ? allEventsData : allEventsData.eventos || [];
          setAllEvents(eventsArray);
      }

    } catch (error) {
      console.error("Error inicializando:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchLocalEvents = async (ciudad: string) => {
    try {
      const res = await fetch(`${API_BASE}/api/events/city/${ciudad}`);
      if (res.ok) {
        const data = await res.json();
        if (data.eventos) setLocalEvents(data.eventos);
      }
    } catch (error) {}
  };

  const triggerSearch = async (textToSearch: string, userId: string, isVoice: boolean = false) => {
      if (!textToSearch.trim() || !userId) return;
      
      setIsSearching(true);
      setSearchRecs([]); 
      
      try {
        const res = await fetch(`${API_BASE}/api/search/volunteer/${userId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ texto: textToSearch }) 
        });
        const data = await res.json();
        
        if (data.recomendaciones && data.recomendaciones.length > 0) {
          setSearchRecs(data.recomendaciones);
          
          if (isVoice && volData?.edad >= 65) {
              setVoiceModalOpen(true);
              const intro = `He encontrado ${data.recomendaciones.length} opciones para ti. `;
              const opciones = data.recomendaciones.map((r: any, i: number) => `Opción ${i + 1}: ${r.nombre || r.titulo}.`).join(" ");
              speakText(intro + opciones + " Haz clic en la opción que prefieras en la pantalla.");
          }
        }
      } catch (error) {
        console.error("Error en la IA:", error);
      } finally {
        setIsSearching(false);
      }
  };

  const handleSearchClick = () => {
      triggerSearch(searchText, user?.id_usuario || "", false);
  };

  const toggleRecording = () => {
      if (isRecording) {
          recognitionRef.current?.stop();
          setIsRecording(false);
      } else {
          if(recognitionRef.current) {
              window.speechSynthesis.cancel(); 
              setSearchText(""); 
              recognitionRef.current.start();
              setIsRecording(true);
          } else {
              alert("Tu navegador no soporta búsqueda por voz.");
          }
      }
  };

  const handleConfirmEvent = async () => {
      try {
          const res = await fetch(`${API_BASE}/api/events/subscribe`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                  id_usuario: user.id_usuario,
                  id_evento: selectedEvent.id_evento || "evento_general",
                  email: user.email,
                  titulo_evento: selectedEvent.titulo || selectedEvent.nombre,
                  ciudad: volData?.ciudad || "Tarragona"
              })
          });

          if (res.ok) {
              const data = await res.json();
              alert(`¡Inscrito correctamente en: ${selectedEvent.titulo || selectedEvent.nombre}!\n\nRevisa tu bandeja de entrada.`);
              
              if (volData?.edad >= 65) { 
                  speakText(`Reserva confirmada con éxito. Te hemos enviado un correo.`);
              }

              if (data.gcal_link) {
                  window.open(data.gcal_link, '_blank');
              }
          } else {
              alert("Hubo un problema al procesar tu inscripción.");
          }
      } catch (error) {
          console.error("Error confirmando:", error);
          alert("Error de conexión.");
      } finally {
          setSelectedEvent(null);
      }
  };

  const handleCreateEvent = async () => {
      if (!newEvent.titulo || !newEvent.ciudad) {
          alert("Por favor, rellena al menos el título y la ciudad.");
          return;
      }
      setIsCreating(true);
      try {
          const res = await fetch(`${API_BASE}/api/events/create`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(newEvent)
          });
          
          if (res.ok) {
              alert("¡Evento creado y enviado a la IA con éxito!");
              setIsCreateModalOpen(false);
              setNewEvent({
                    titulo: '', ciudad: '', fecha: '', horario: '', 
                    codigo_postal: '', // Añadido
                    plazas_disponibles: 10, descripcion_detallada: ''
                });
              if (newEvent.ciudad.toLowerCase() === volData?.ciudad?.toLowerCase()) {
                  fetchLocalEvents(volData.ciudad);
              }
          } else {
              alert("Error al guardar el evento.");
          }
      } catch (error) {
          console.error(error);
          alert("Fallo de conexión al crear evento.");
      } finally {
          setIsCreating(false);
      }
  };

  const selectFromVoiceModal = (evento: any) => {
      setVoiceModalOpen(false);
      window.speechSynthesis.cancel(); 
      setSelectedEvent(evento); 
  };

  const getSlotsLabel = (evento: any) => {
      const disponibles = Number(evento?.plazas_disponibles ?? 0) || 0;
      const totales = Number(evento?.plazas_totales ?? evento?.plazas_disponibles ?? 10) || 10;
      return `${disponibles}/${totales}`;
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      
      <EventModal event={selectedEvent} onClose={() => setSelectedEvent(null)} onConfirm={handleConfirmEvent} />

      {/* --- MODAL PARA CREAR EVENTO --- */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[150] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl relative animate-in fade-in zoom-in duration-200">
            <button onClick={() => setIsCreateModalOpen(false)} className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 bg-slate-100 p-2 rounded-full transition">
              <X size={20} />
            </button>
            <div className="flex items-center gap-3 mb-6">
                <div className="bg-blue-100 text-blue-600 p-3 rounded-2xl">
                    <Plus size={28}/>
                </div>
                <h3 className="text-2xl font-black text-slate-800">Publicar Evento</h3>
            </div>
            
            <div className="space-y-4">
                <input 
                    placeholder="Título de la actividad" 
                    value={newEvent.titulo} 
                    onChange={e => setNewEvent({...newEvent, titulo: e.target.value})} 
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:border-blue-400 focus:ring-4 focus:ring-blue-50 outline-none transition-all font-medium" 
                />
                
                <div className="grid grid-cols-2 gap-4">
                    <div className="grid grid-cols-2 gap-4">
                     <input 
                        placeholder="Ciudad (ej. Reus)" 
                        value={newEvent.ciudad} 
                        onChange={e => setNewEvent({...newEvent, ciudad: e.target.value})} 
                        className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:border-blue-400 focus:ring-4 focus:ring-blue-50 outline-none transition-all" 
                    />
                    {/* --- NUEVO CAMPO --- */}
                    <input 
                        placeholder="Código Postal" 
                        value={newEvent.codigo_postal} 
                        onChange={e => setNewEvent({...newEvent, codigo_postal: e.target.value})} 
                        className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:border-blue-400 focus:ring-4 focus:ring-blue-50 outline-none transition-all" 
                    />
                    </div>
                    <input 
                        type="number" 
                        placeholder="Plazas" 
                        value={newEvent.plazas_disponibles} 
                        onChange={e => setNewEvent({...newEvent, plazas_disponibles: parseInt(e.target.value)})} 
                        className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:border-blue-400 focus:ring-4 focus:ring-blue-50 outline-none transition-all" 
                    />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <input 
                        type="date" 
                        value={newEvent.fecha} 
                        onChange={e => setNewEvent({...newEvent, fecha: e.target.value})} 
                        className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:border-blue-400 focus:ring-4 focus:ring-blue-50 outline-none transition-all text-slate-600" 
                    />
                    <input 
                        placeholder="Hora (ej. 17:00)" 
                        value={newEvent.horario} 
                        onChange={e => setNewEvent({...newEvent, horario: e.target.value})} 
                        className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:border-blue-400 focus:ring-4 focus:ring-blue-50 outline-none transition-all" 
                    />
                </div>

                <textarea 
                    placeholder="Descripción de la actividad y qué perfil de voluntario se necesita..." 
                    value={newEvent.descripcion_detallada} 
                    onChange={e => setNewEvent({...newEvent, descripcion_detallada: e.target.value})} 
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:border-blue-400 focus:ring-4 focus:ring-blue-50 outline-none transition-all h-32 resize-none" 
                />
            </div>

            <button 
                onClick={handleCreateEvent} 
                disabled={isCreating} 
                className="w-full mt-6 bg-slate-900 text-white py-4 rounded-2xl font-bold text-lg hover:bg-blue-600 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
            >
                {isCreating ? <Loader2 className="animate-spin" size={24}/> : <Check size={24}/>}
                Publicar y Enviar a la IA
            </button>
          </div>
        </div>
      )}

      {voiceModalOpen && (
        <div className="fixed inset-0 bg-red-600 z-[200] flex flex-col items-center justify-center p-6 overflow-y-auto animate-in fade-in duration-300">
            <div className="max-w-4xl w-full flex flex-col items-center mt-10">
                <Volume2 className="text-white mb-4 animate-pulse" size={64}/>
                <h2 className="text-white text-4xl md:text-6xl font-black mb-12 text-center leading-tight">
                    Estas son tus opciones:
                </h2>
                <div className="space-y-6 w-full">
                    {searchRecs.map((rec, index) => (
                        <button key={index} onClick={() => selectFromVoiceModal(rec)} className="w-full bg-white p-8 md:p-10 rounded-[2rem] flex flex-col gap-4 shadow-2xl hover:scale-[1.02] transition-transform text-left group">
                            <span className="text-3xl md:text-5xl font-black text-slate-900 group-hover:text-red-600 transition-colors">{rec.nombre || rec.titulo}</span>
                            <span className="text-xl md:text-2xl font-medium text-slate-500 flex items-center gap-2">
                                <CalendarDays size={28}/> {rec.horario || "Horario a convenir"}
                            </span>
                        </button>
                    ))}
                </div>
                <button onClick={() => { setVoiceModalOpen(false); window.speechSynthesis.cancel(); }} className="mt-12 text-white/70 hover:text-white text-2xl md:text-3xl font-bold py-6 px-12 rounded-full border-2 border-white/30 hover:border-white transition-all">
                    Volver atrás
                </button>
            </div>
        </div>
      )}

      <nav className="flex items-center justify-between px-8 py-4 bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => router.push('/')}>
          <div className="bg-red-600 p-1.5 rounded-md">
             <Heart className="text-white" size={24} fill="currentColor" />
          </div>
          <span className="text-2xl font-bold text-slate-900 tracking-tight">Cáritas</span>
        </div>
        <div className="flex items-center gap-6">
          {user && <span className="text-sm font-medium text-slate-500 bg-slate-100 px-4 py-1.5 rounded-full border border-slate-200">👤 {user.email}</span>}
        </div>
      </nav>

      <main className="max-w-6xl mx-auto py-12 px-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        
        {/* --- BOTÓN VOLVER ATRÁS (NUEVO) --- */}
        <button 
            onClick={() => router.push('/')} 
            className="flex items-center gap-2 text-slate-400 hover:text-red-600 mb-8 font-bold transition-colors group"
        >
            <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" /> 
            Volver al Panel de Control
        </button>

        <div className="flex justify-between items-end mb-8">
            <h1 className="text-4xl font-black text-slate-900 tracking-tight">Panel de Voluntario</h1>
            <button onClick={() => setIsCreateModalOpen(true)} className="bg-red-600 text-white px-6 py-3 rounded-full font-bold hover:bg-red-700 transition flex items-center gap-2 shadow-lg shadow-red-200">
                <Plus size={20} /> Crear Evento
            </button>
        </div>

        <div className={`bg-white p-4 rounded-3xl flex items-center gap-4 mb-12 border shadow-sm transition-all ${isRecording ? 'border-red-400 ring-4 ring-red-50' : 'border-slate-200 focus-within:border-slate-400 focus-within:ring-4 focus-within:ring-slate-50'}`}>
          <Search className="text-slate-400 ml-3" size={24} />
          <input 
            type="text" 
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearchClick()}
            placeholder={isRecording ? "Escuchando..." : "Ej: Tengo la furgoneta vacía esta tarde..."} 
            className="flex-1 bg-transparent border-none outline-none px-2 text-slate-700 placeholder:text-slate-400 text-lg"
            disabled={isRecording}
          />
          <button onClick={handleSearchClick} disabled={isSearching || isRecording || !searchText.trim()} className="bg-slate-100 text-slate-700 px-6 py-4 rounded-full font-bold hover:bg-slate-200 transition disabled:opacity-50">
            {isSearching ? <Loader2 className="animate-spin" size={20} /> : 'Buscar'}
          </button>
          <button onClick={toggleRecording} disabled={isSearching} className={`${isRecording ? 'bg-red-600 animate-pulse' : 'bg-slate-900 hover:bg-black'} text-white px-6 py-4 rounded-full font-bold transition flex items-center gap-2 shadow-md disabled:opacity-50`}>
            {isRecording ? <MicOff size={20}/> : <Mic size={20} />} 
            <span className="hidden sm:inline">{isRecording ? 'Detener' : 'Voz'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
          <div className="border border-slate-200 rounded-3xl p-8 bg-white shadow-sm flex flex-col min-h-[300px]">
            <h2 className="text-xl font-bold mb-6 text-slate-800 flex items-center gap-2">
                <Heart className="text-red-500" size={24} fill="currentColor"/> Recomendaciones Diarias
            </h2>
            {isLoading ? (
              <div className="flex flex-col items-center justify-center flex-1 text-slate-400 gap-3">
                <Loader2 className="animate-spin text-red-500" size={32}/>
                <p className="text-sm font-medium">Analizando tu perfil...</p>
              </div>
            ) : personalRecs.length === 0 ? (
              <div className="flex flex-col items-center justify-center flex-1 text-slate-400">
                <p className="text-sm italic">Sin eventos adaptados hoy.</p>
              </div>
            ) : (
              personalRecs.map((evento, index) => (
                <div key={index} onClick={() => setSelectedEvent(evento)} className="flex flex-col py-4 border-b border-slate-100 group cursor-pointer hover:bg-red-50 rounded-lg px-3 transition-colors mb-2">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-slate-800 font-bold text-lg group-hover:text-red-600 transition-colors">{evento.titulo}</span>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1 text-xs font-bold bg-blue-100 text-blue-700 px-3 py-1 rounded-full border border-blue-200">
                        {getSlotsLabel(evento)}
                      </div>
                      <div className="flex items-center gap-1 text-xs font-bold bg-green-100 text-green-700 px-3 py-1 rounded-full border border-green-200">
                        {evento.match_percentage}% Match
                      </div>
                    </div>
                  </div>
                  <p className="text-slate-500 text-sm leading-relaxed line-clamp-2">{evento.justification}</p>
                </div>
              ))
            )}
          </div>

          <div className="border border-slate-200 rounded-3xl p-8 bg-white shadow-sm flex flex-col min-h-[300px]">
            <h2 className="text-xl font-bold mb-6 text-slate-800 flex items-center gap-2">
                <Search className="text-blue-500" size={24}/> Respuesta del Asistente
            </h2>
            {searchRecs.length === 0 && !isSearching ? (
               <div className="flex flex-col items-center justify-center flex-1 text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                 <p className="text-sm italic text-center px-8">Escribe un prompt o graba un audio para encontrar actividades específicas.</p>
               </div>
            ) : isSearching ? (
               <div className="flex flex-col items-center justify-center flex-1 text-slate-400 gap-3">
                 <Loader2 className="animate-spin text-blue-500" size={32}/>
                 <p className="text-sm font-medium">Cruzando solicitud con OpenSearch...</p>
               </div>
            ) : (
              searchRecs.map((rec, index) => (
                <div key={index} onClick={() => setSelectedEvent(rec)} className="flex flex-col py-4 border-b border-slate-100 group cursor-pointer hover:bg-blue-50 rounded-lg px-3 transition-colors mb-2">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-slate-800 font-bold text-lg group-hover:text-blue-600 transition-colors">{rec.nombre || rec.titulo}</span>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1 text-xs font-bold bg-blue-100 text-blue-700 px-3 py-1 rounded-full border border-blue-200">
                        {getSlotsLabel(rec)}
                      </div>
                      <div className="flex items-center gap-2 text-slate-600 text-xs bg-white border border-slate-200 px-2 py-1 rounded-full font-medium shadow-sm">
                        {rec.horario} <MapPin size={12} className="text-red-500" fill="#ef4444" />
                      </div>
                    </div>
                  </div>
                  <p className="text-slate-500 text-sm leading-relaxed line-clamp-2">{rec.justification || "Evento recomendado."}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-sm">
            <h2 className="text-2xl font-black mb-2 text-slate-800">Cerca de ti {volData?.ciudad ? `en ${volData.ciudad}` : ""}</h2>
            
            <div className="flex overflow-x-auto gap-4 pb-6 mb-6 no-scrollbar mt-6">
                {localEvents.length === 0 ? (
                    <p className="text-slate-400 italic text-sm">No hay eventos locales para mostrar.</p>
                ) : (
                    localEvents.map((evento, idx) => (
                        <div key={idx} onClick={() => setSelectedEvent(evento)} className="min-w-[280px] bg-slate-50 border border-slate-200 p-5 rounded-2xl hover:border-red-300 hover:shadow-md transition cursor-pointer">
                            <div className="flex items-center justify-between gap-2 mb-3">
                                <div className="flex items-center gap-2 text-red-600 text-sm font-bold">
                                    <CalendarDays size={16}/> {evento.fecha || "Próximamente"}
                                </div>
                                <span className="text-xs font-bold bg-blue-100 text-blue-600 px-2 py-1 rounded-full">
                                  {getSlotsLabel(evento)}
                                </span>
                            </div>
                            <h3 className="font-bold text-slate-800 mb-2 line-clamp-1">{evento.titulo}</h3>
                        </div>
                    ))
                )}
            </div>

            <div className="w-full bg-[#e2e8f0] rounded-2xl h-[450px] overflow-hidden border border-slate-200 relative z-0">
                <MapContainer center={[41.1189, 1.2445]} zoom={9} style={{ height: '100%', width: '100%' }}>
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                    
                    {sedes.map((sede, idx) => {
                        if (sede.LATITUD && sede.LONGITUD) {
                            return (
                                <Marker key={`sede-${idx}`} position={[parseFloat(sede.LATITUD), parseFloat(sede.LONGITUD)]}>
                                    <Popup>
                                        <strong>{sede['CÀRITAS']}</strong><br/>
                                        <span>{sede.ADREÇA}</span>
                                    </Popup>
                                </Marker>
                            )
                        }
                        return null;
                    })}

                    {orangeIcon && mapEvents.map((evento, idx) => {
                        if (evento.lat && evento.lng) {
                            return (
                                <Marker key={`evento-${idx}`} position={[evento.lat, evento.lng]} icon={orangeIcon}>
                                    <Popup>
                                        <div className="min-w-[180px] p-1 font-sans">
                                            <strong className="text-orange-600 block mb-2 border-b border-orange-100 pb-1 text-[13px] uppercase tracking-wide">
                                                🎯 Evento
                                            </strong>
                                            <span className="font-bold text-slate-800 block mb-1 text-sm leading-tight">
                                                {evento.titulo}
                                            </span>
                                            <span className="text-xs text-slate-500 block mb-4">
                                                {evento.fecha || "Próximamente"}
                                            </span>
                                            <button 
                                                onClick={(e) => { e.stopPropagation(); setSelectedEvent(evento); }}
                                                className="text-blue-600 hover:text-blue-800 font-bold text-[13px] hover:underline flex items-center transition-colors"
                                            >
                                                Ver detalles e inscribirme &rarr;
                                            </button>
                                        </div>
                                    </Popup>
                                </Marker>
                            )
                        }
                        return null;
                    })}
                </MapContainer>
            </div>
        </div>

        <section className="bg-slate-900 rounded-[3.5rem] p-10 text-white shadow-2xl border border-white/5 mt-12 mb-12">
          <div className="flex items-center gap-4 mb-10">
            <CalendarDays className="text-red-300" size={32} />
            <h2 className="text-4xl font-black">Todos los Eventos Disponibles</h2>
          </div>

          {allEvents.length === 0 ? (
            <p className="text-slate-400 text-lg text-center py-12">No hay eventos disponibles en este momento.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {allEvents.map((evento, idx) => (
                <div
                  key={idx}
                  onClick={() => setSelectedEvent(evento)}
                  className="bg-white/5 border border-white/10 p-8 rounded-[2.5rem] hover:bg-white/10 transition-all flex flex-col justify-between group cursor-pointer"
                >
                  <div>
                    <div className="flex justify-between items-start mb-6 gap-4">
                      <span className="text-xs font-black text-red-300 bg-red-400/10 px-4 py-1.5 rounded-full uppercase tracking-[0.15em]">
                        {evento.ciudad || 'General'}
                      </span>
                      <span className="text-xs font-bold text-blue-200 bg-blue-400/20 px-3 py-1 rounded-md">
                        Plazas: {getSlotsLabel(evento)}
                      </span>
                    </div>
                    <h3 className="text-2xl font-bold mb-3 group-hover:text-red-300 transition-colors leading-tight">{evento.titulo || 'Actividad solidaria'}</h3>
                    <p className="text-slate-300 text-sm mb-6 line-clamp-3 leading-relaxed">{evento.descripcion_detallada || evento.justification || "Evento especial de voluntariado."}</p>
                    <p className="text-xs text-slate-400 mb-8">{evento.fecha || "Próximamente"} {evento.horario ? `- ${evento.horario}` : ""}</p>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedEvent(evento);
                    }}
                    className="w-full py-4 bg-white text-slate-900 rounded-2xl font-black flex items-center justify-center gap-3 hover:bg-red-400 hover:text-white transition-all"
                  >
                    <CalendarDays size={20} /> VER DETALLE
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}