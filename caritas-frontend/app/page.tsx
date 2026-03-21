"use client";

import React, { useState, useEffect } from 'react';
import { 
  Heart, Coins, Users, ArrowRight, Undo2, Loader2, LogOut, 
  Calendar, Package, Truck, Clock, Filter, XCircle, CheckCircle2,
  Facebook, Twitter, Instagram, Mail, Phone, MapPin, 
  ShieldCheck,
  Globe,
  Sparkles
} from 'lucide-react';
import { useRouter } from 'next/navigation';

const API_BASE = "http://localhost:8080";

const ROLE_NAMES: any = {
  volunteer: 'Voluntario',
  donor: 'Donante',
  beneficiary: 'Beneficiario'
};

// --- COMPONENTE DE TRACKING VISUAL ---
const TrackingPipeline = ({ estado }: { estado: string }) => {
  const step = (estado === 'Completado' || estado === 'Entregado') ? 3 : (estado === 'En Camino' ? 2 : 1);
  return (
      <div className="flex items-center justify-between w-full mt-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.05)]">
          <div className={`flex flex-col items-center ${step >= 1 ? 'text-blue-600' : 'text-slate-300'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black ${step >= 1 ? 'bg-blue-100' : 'bg-slate-100'}`}>1</div>
              <span className="text-[9px] font-bold mt-2 uppercase tracking-widest">Recibido</span>
          </div>
          <div className={`flex-1 h-1 mx-2 rounded-full transition-colors duration-500 ${step >= 2 ? 'bg-amber-400' : 'bg-slate-100'}`}></div>
          <div className={`flex flex-col items-center ${step >= 2 ? 'text-amber-600' : 'text-slate-300'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black ${step >= 2 ? 'bg-amber-100' : 'bg-slate-100'}`}>2</div>
              <span className="text-[9px] font-bold mt-2 uppercase tracking-widest">En Camino</span>
          </div>
          <div className={`flex-1 h-1 mx-2 rounded-full transition-colors duration-500 ${step >= 3 ? 'bg-green-500' : 'bg-slate-100'}`}></div>
          <div className={`flex flex-col items-center ${step >= 3 ? 'text-green-600' : 'text-slate-300'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black ${step >= 3 ? 'bg-green-100' : 'bg-slate-100'}`}>3</div>
              <span className="text-[9px] font-bold mt-2 uppercase tracking-widest">Entregado</span>
          </div>
      </div>
  );
};

// --- SECCIONES DEL HISTORIAL ---
const VolunteeringSection = ({ items, onCancel, onComplete, router }: { items: any[], onCancel: any, onComplete: any, router: any }) => {
    if (items.length === 0) return null;
    return (
        <div className="space-y-4">
            <h4 className="flex items-center gap-2 text-red-600 font-black uppercase text-sm tracking-widest mb-4">
                <Clock size={18}/> Voluntariados
            </h4>
            {items.map(item => {
                const isCompleted = item.estado === 'Completado' || item.estado === 'Entregado';
                return (
                <div key={item.id} onClick={() => router.push(`/volunteer?open=${item.id}`)} className={`p-6 bg-white border border-slate-100 rounded-[1.5rem] flex flex-col group/item cursor-pointer transition-all ${isCompleted ? 'opacity-80' : 'hover:border-red-300 hover:shadow-xl'}`}>
                    <div className="flex justify-between items-start">
                        <div>
                            <span className={`font-bold text-lg block leading-tight mb-1 transition-colors ${isCompleted ? 'text-slate-600' : 'text-slate-800 group-hover/item:text-red-600'}`}>{item.titulo}</span>
                            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">{item.fecha} • {item.estado}</span>
                        </div>
                        {!isCompleted && (
                            <button onClick={(e) => { e.stopPropagation(); onCancel(item.id, 'voluntariado'); }} title="Cancelar Asistencia" className="text-slate-300 hover:text-red-500 transition-colors bg-slate-50 hover:bg-red-50 p-2 rounded-full ml-4">
                                <XCircle size={20}/>
                            </button>
                        )}
                    </div>
                    
                    {/* BOTÓN DE COMPLETAR ESTADO DINÁMICO */}
                    {isCompleted ? (
                        <div className="w-full mt-5 bg-slate-50 text-slate-400 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 border border-slate-200">
                            <CheckCircle2 size={18} /> Tarea Finalizada
                        </div>
                    ) : (
                        <button 
                            onClick={(e) => { e.stopPropagation(); onComplete(item.id); }}
                            className="w-full mt-5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 py-3 rounded-xl text-sm font-bold transition-colors flex items-center justify-center gap-2 border border-emerald-200 shadow-sm"
                        >
                            <CheckCircle2 size={18} /> Marcar como Completado
                        </button>
                    )}
                </div>
            )})}
        </div>
    );
};

const DonationsSection = ({ items, onCancel, onComplete, router }: { items: any[], onCancel: any, onComplete: any, router: any }) => {
    if (items.length === 0) return null;
    return (
        <div className="space-y-4">
            <h4 className="flex items-center gap-2 text-amber-600 font-black uppercase text-sm tracking-widest mb-4">
                <Truck size={18}/> Mis Donaciones
            </h4>
            {items.map(item => {
                const isCompleted = item.estado === 'Completado' || item.estado === 'Entregado';
                return (
                <div key={item.id} onClick={() => router.push(`/donor?open=${item.id}`)} className={`p-6 bg-white border border-slate-100 rounded-[1.5rem] flex flex-col group/item cursor-pointer transition-all ${isCompleted ? 'opacity-80' : 'hover:border-amber-300 hover:shadow-xl'}`}>
                    <div className="flex justify-between items-start">
                        <div>
                            <span className={`font-bold text-lg block leading-tight mb-1 transition-colors ${isCompleted ? 'text-slate-600' : 'text-slate-800 group-hover/item:text-amber-600'}`}>📦 {item.titulo}</span>
                            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">{item.fecha}</span>
                        </div>
                        {!isCompleted && (
                            <button onClick={(e) => { e.stopPropagation(); onCancel(item.id, 'donacion'); }} title="Cancelar Recogida" className="text-slate-300 hover:text-red-500 transition-colors bg-slate-50 hover:bg-red-50 p-2 rounded-full ml-4">
                                <XCircle size={20}/>
                            </button>
                        )}
                    </div>
                    
                    {/* Pipeline visual. El donante solo mira el estado, no puede marcarlo como completado. */}
                    <TrackingPipeline estado={item.estado} />
                    
                    {/* Mensaje visual extra si ya está entregado */}
                    {isCompleted && (
                        <div className="w-full mt-5 bg-slate-50 text-slate-400 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 border border-slate-200">
                            <CheckCircle2 size={18} /> Paquete Entregado
                        </div>
                    )}
                </div>
            )})}
        </div>
    );
};

const RequestsSection = ({ items, onCancel, onComplete, router }: { items: any[], onCancel: any, onComplete: any, router: any }) => {
    if (items.length === 0) return null;
    return (
        <div className="space-y-4">
            <h4 className="flex items-center gap-2 text-blue-600 font-black uppercase text-sm tracking-widest mb-4">
                <Package size={18}/> Mis Solicitudes
            </h4>
            {items.map(item => {
                const isCompleted = item.estado === 'Completado' || item.estado === 'Entregado';
                return (
                <div key={item.id} onClick={() => router.push(`/beneficiary?open=${item.id}`)} className={`p-6 bg-white border border-slate-100 rounded-[1.5rem] flex flex-col group/item cursor-pointer transition-all ${isCompleted ? 'opacity-80' : 'hover:border-blue-300 hover:shadow-xl'}`}>
                    <div className="flex justify-between items-start">
                        <div>
                            <span className={`font-bold text-lg block leading-tight mb-1 transition-colors ${isCompleted ? 'text-slate-600' : 'text-slate-800 group-hover/item:text-blue-600'}`}>🤲 {item.titulo}</span>
                            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">{item.fecha}</span>
                        </div>
                        {!isCompleted && (
                            <button onClick={(e) => { e.stopPropagation(); onCancel(item.id, 'solicitud'); }} title="Cancelar Solicitud" className="text-slate-300 hover:text-red-500 transition-colors bg-slate-50 hover:bg-red-50 p-2 rounded-full ml-4">
                                <XCircle size={20}/>
                            </button>
                        )}
                    </div>
                    <TrackingPipeline estado={item.estado} />

                    {/* BOTÓN DE COMPLETAR ESTADO DINÁMICO */}
                    {isCompleted ? (
                        <div className="w-full mt-5 bg-slate-50 text-slate-400 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 border border-slate-200">
                            <CheckCircle2 size={18} /> Paquete Entregado
                        </div>
                    ) : (
                        <button 
                            onClick={(e) => { e.stopPropagation(); onComplete(item.id); }}
                            className="w-full mt-5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 py-3 rounded-xl text-sm font-bold transition-colors flex items-center justify-center gap-2 border border-emerald-200 shadow-sm"
                        >
                            <CheckCircle2 size={18} /> Marcar como Entregado
                        </button>
                    )}
                </div>
            )})}
        </div>
    );
};

// --- COMPONENTE: INCLUSIÓN SOCIAL Y GÉNERO ---
const InclusivitySection = () => {
  return (
    <section className="bg-white py-24 px-8 border-t border-slate-100">
        <div className="max-w-7xl mx-auto">
            <div className="text-center max-w-3xl mx-auto mb-16">
                <h2 className="text-4xl md:text-5xl font-black text-slate-900 mb-6 tracking-tight">
                    Un espacio seguro para <span className="text-red-600">todas las personas</span>
                </h2>
                <p className="text-lg text-slate-500 leading-relaxed">
                    Nuestra plataforma está diseñada bajo principios de equidad e inclusión plena. Garantizamos un entorno de respeto mutuo donde cada individuo —independientemente de su género, origen o situación social— tiene voz, valor y oportunidades.
                </p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Pilar 1 */}
                <div className="bg-slate-50 p-8 rounded-[2rem] border border-slate-100 hover:border-red-200 transition-colors shadow-sm hover:shadow-md">
                    <div className="w-14 h-14 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center mb-6">
                        <ShieldCheck size={28} />
                    </div>
                    <h3 className="text-xl font-bold text-slate-800 mb-3">Protección y Respeto</h3>
                    <p className="text-slate-600 leading-relaxed text-sm">
                        Tolerancia cero hacia cualquier forma de discriminación o acoso. Protegemos tu identidad y velamos por el bienestar físico y emocional de todos nuestros participantes.
                    </p>
                </div>
                {/* Pilar 2 */}
                <div className="bg-slate-50 p-8 rounded-[2rem] border border-slate-100 hover:border-blue-200 transition-colors shadow-sm hover:shadow-md">
                    <div className="w-14 h-14 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center mb-6">
                        <Users size={28} />
                    </div>
                    <h3 className="text-xl font-bold text-slate-800 mb-3">Igualdad Real de Oportunidades</h3>
                    <p className="text-slate-600 leading-relaxed text-sm">
                        Promovemos activamente la participación equitativa de mujeres, hombres y personas no binarias tanto en roles de liderazgo y voluntariado, como en la recepción de ayuda.
                    </p>
                </div>
                {/* Pilar 3 */}
                <div className="bg-slate-50 p-8 rounded-[2rem] border border-slate-100 hover:border-emerald-200 transition-colors shadow-sm hover:shadow-md">
                    <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mb-6">
                        <Globe size={28} />
                    </div>
                    <h3 className="text-xl font-bold text-slate-800 mb-3">Diversidad Transversal</h3>
                    <p className="text-slate-600 leading-relaxed text-sm">
                        Nuestra red de apoyo se hace más fuerte gracias a la pluralidad. Adaptamos nuestros recursos y nuestra IA para evitar sesgos y superar barreras culturales.
                    </p>
                </div>
            </div>
        </div>
    </section>
  );
};

// --- COMPONENTE INFORMATIVO: MOTIVO PARA COLABORAR ---
const WhyCollaborateSection = () => {
  return (
    <section className="bg-red-600 text-white py-24 px-8 relative overflow-hidden mt-12 border-y border-red-700">
        <div className="max-w-4xl mx-auto text-center relative z-10">
            <Heart size={56} className="mx-auto mb-8 text-red-200 opacity-80" fill="currentColor" />
            <h2 className="text-4xl md:text-6xl font-black mb-8 tracking-tighter">Tu tiempo y recursos cambian vidas.</h2>
            <p className="text-xl md:text-2xl text-red-100 font-medium leading-relaxed max-w-3xl mx-auto">
                Cada día, cientos de familias en nuestra comunidad se enfrentan a situaciones difíciles. 
                No se trata solo de donar cajas o hacer recados, se trata de <strong>devolver la esperanza</strong> y construir una red de solidaridad real impulsada por tecnología y empatía.
            </p>
        </div>
        {/* Elementos decorativos (Background) */}
        <div className="absolute top-[-50%] left-[-10%] w-96 h-96 bg-red-500 rounded-full blur-3xl opacity-40 pointer-events-none"></div>
        <div className="absolute bottom-[-50%] right-[-10%] w-96 h-96 bg-red-800 rounded-full blur-3xl opacity-40 pointer-events-none"></div>
    </section>
  );
};

// --- COMPONENTE FOOTER ---
const Footer = () => {
  return (
    <footer className="bg-slate-900 text-slate-400 py-16 px-8 border-t border-slate-800">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
            <div className="col-span-1 md:col-span-1">
                <div className="flex items-center gap-2 mb-6">
                    <div className="bg-red-600 p-1.5 rounded-lg text-white">
                        <Heart size={20} fill="currentColor" />
                    </div>
                    <span className="text-2xl font-black text-white tracking-tighter">Cáritas</span>
                </div>
                <p className="text-sm leading-relaxed">
                    Plataforma de gestión inteligente apoyada en IA para conectar voluntarios, donantes y personas que necesitan apoyo en nuestra comunidad.
                </p>
            </div>
            
            <div>
                <h4 className="text-white font-bold mb-6 uppercase tracking-widest text-sm">Contacto</h4>
                <ul className="space-y-4 text-sm">
                    <li className="flex items-center gap-3 hover:text-white cursor-pointer transition-colors"><Phone size={16}/> +34 900 111 222</li>
                    <li className="flex items-center gap-3 hover:text-white cursor-pointer transition-colors"><Mail size={16}/> apoyo@caritas-local.org</li>
                    <li className="flex items-center gap-3 hover:text-white cursor-pointer transition-colors"><MapPin size={16}/> Calle de la Esperanza, 12</li>
                </ul>
            </div>

            <div>
                <h4 className="text-white font-bold mb-6 uppercase tracking-widest text-sm">Enlaces Rápidos</h4>
                <ul className="space-y-4 text-sm">
                    <li><a href="#" className="hover:text-white transition-colors">Sobre Nuestra Labor</a></li>
                    <li><a href="#" className="hover:text-white transition-colors">Portal de Transparencia</a></li>
                    <li><a href="#" className="hover:text-white transition-colors">Preguntas Frecuentes</a></li>
                    <li><a href="#" className="hover:text-white transition-colors">Política de Privacidad</a></li>
                </ul>
            </div>

            <div>
                <h4 className="text-white font-bold mb-6 uppercase tracking-widest text-sm">Nuestras Redes</h4>
                <p className="text-sm mb-4">Síguenos para conocer nuestras últimas campañas y casos de éxito.</p>
                <div className="flex gap-3">
                    <a href="#" className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center hover:bg-red-600 hover:text-white transition-colors"><Facebook size={18}/></a>
                    <a href="#" className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center hover:bg-blue-400 hover:text-white transition-colors"><Twitter size={18}/></a>
                    <a href="#" className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center hover:bg-pink-600 hover:text-white transition-colors"><Instagram size={18}/></a>
                </div>
            </div>
        </div>

        <div className="max-w-7xl mx-auto border-t border-slate-800 pt-8 flex flex-col md:flex-row justify-between items-center text-xs">
            <p>© {new Date().getFullYear()} Comunidad Cáritas. Hackathon Edition.</p>
            <p className="mt-4 md:mt-0 flex items-center gap-1">Diseñado con <Heart size={12} className="text-red-500" fill="currentColor"/> para hacer el bien.</p>
        </div>
    </footer>
  );
};

// --- COMPONENTE PRINCIPAL ---
export default function CaritasApp() {
  const router = useRouter();
  const [view, setView] = useState<'landing' | 'auth' | 'dashboard' | 'profile_form'>('landing');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [selectedRole, setSelectedRole] = useState<'volunteer' | 'donor' | 'beneficiary' | ''>('');
  
  const [user, setUser] = useState<any>(null);
  const [formData, setFormData] = useState<any>({});
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  const [activity, setActivity] = useState<any>({ voluntariado: [], donaciones: [], solicitudes: [] });
  const [dateRange, setDateRange] = useState({ start: new Date().toISOString().split('T')[0], end: '2099-12-31' });

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const HARD_CODED_RELIABILITY = 78;
  
  useEffect(() => {
    const storedUser = localStorage.getItem('caritas_user');
    if (storedUser) {
      const parsedUser = JSON.parse(storedUser);
      setUser(parsedUser);
      fetchUserActivity(parsedUser.id_usuario);
      setView('dashboard');
    }
    setIsCheckingAuth(false);
  }, []);

  useEffect(() => {
    if (!isProfileModalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setIsProfileModalOpen(false); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isProfileModalOpen]);

  const fetchUserActivity = async (userId: string) => {
    try {
        const res = await fetch(`${API_BASE}/api/user/activity/${userId}`);
        if (res.ok) setActivity(await res.json());
    } catch (e) { console.error(e); }
  };

  const handleCancelActivity = async (itemId: string, tipo: string) => {
      if (!confirm("¿Seguro que quieres cancelar esta actividad?")) return;
      try {
          const res = await fetch(`${API_BASE}/api/user/activity/cancel`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ user_id: user.id_usuario, item_id: itemId, tipo })
          });
          if (res.ok) {
              alert("Actividad cancelada.");
              fetchUserActivity(user.id_usuario); 
          }
      } catch (e) { alert("Error al cancelar"); }
  };

  const handleCompleteEvent = async (id_evento: string) => {
      if (!confirm("¿Confirmar que esta tarea/paquete ha sido finalizada correctamente?")) return;
      
      try {
          const res = await fetch(`${API_BASE}/api/events/complete`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ id_evento })
          });

          if (res.ok) {
              fetchUserActivity(user.id_usuario); 
          } else {
              alert("Error al actualizar el estado.");
          }
      } catch (error) {
          alert("Error de conexión.");
      }
  };

  const handleAuth = async () => {
    const endpoint = authMode === 'login' ? '/auth/login' : '/auth/signup';
    const body = authMode === 'login' ? { email: formData.email } : { email: formData.email, password: formData.password, rol: ["Pendiente"] };

    try {
      const res = await fetch(`${API_BASE}${endpoint}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json();
      if (res.ok) {
        const loggedUser = data.user || { id_usuario: data.id_usuario, email: formData.email, rol: data.user?.rol || ["Pendiente"] };
        setUser(loggedUser);
        localStorage.setItem('caritas_user', JSON.stringify(loggedUser));
        fetchUserActivity(loggedUser.id_usuario);
        setView('dashboard');
      }
    } catch (err) { alert("Error de conexión"); }
  };

  const handleLogout = () => {
    localStorage.removeItem('caritas_user');
    setUser(null);
    setView('landing');
  };

  const handleCardClick = (roleId: 'volunteer' | 'donor' | 'beneficiary') => {
    const roleName = ROLE_NAMES[roleId];
    if (user?.rol?.includes(roleName)) {
        window.location.href = `/${roleId}`; 
    } else {
        setSelectedRole(roleId);
        setView('profile_form');
    }
  };

  const saveProfile = async () => {
    let payload: any = { id_usuario: user.id_usuario };
    let endpoint = `${API_BASE}/profiles/${selectedRole}`;
    
    if (selectedRole === 'volunteer') payload = { ...payload, nombre: formData.nombre, ciudad: formData.ciudad, edad: parseInt(formData.edad), descripcion_habilidades: formData.descripcion_habilidades };
    else if (selectedRole === 'donor') payload = { ...payload, nombre: formData.nombre, ciudad: formData.ciudad, tipo_donante: formData.tipo_donante || "Particular", descripcion: formData.descripcion, preferencias_donacion: formData.preferencias_donacion?.split(',') || [] };
    else if (selectedRole === 'beneficiary') payload = { ...payload, estado_ficha: "Activa", resumen_situacion: formData.resumen_situacion, condiciones_vivienda: formData.condiciones_vivienda };

    try {
      const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (res.ok) {
        const updatedRoles = [...new Set([...(user.rol || []), ROLE_NAMES[selectedRole]])].filter(r => r !== "Pendiente");
        const updatedUser = { ...user, rol: updatedRoles };
        setUser(updatedUser);
        localStorage.setItem('caritas_user', JSON.stringify(updatedUser));
        setView('dashboard');
      }
    } catch (e) { alert("Error al guardar"); }
  };

  if (isCheckingAuth) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin text-red-600" size={48} /></div>;

  const filterByDate = (list: any[]) => list.filter(item => item.fecha >= dateRange.start && item.fecha <= dateRange.end);

  const filteredVoluntariado = filterByDate(activity.voluntariado);
  const filteredDonaciones = filterByDate(activity.donaciones);
  const filteredSolicitudes = filterByDate(activity.solicitudes);
  const hasAnyActivity = filteredVoluntariado.length > 0 || filteredDonaciones.length > 0 || filteredSolicitudes.length > 0;

  return (
    <div className="min-h-screen bg-[#fafafa] font-sans text-slate-900 flex flex-col">
      <nav className="flex items-center justify-between px-8 py-4 bg-white border-b border-gray-100 sticky top-0 z-50 shadow-sm">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView(user ? 'dashboard' : 'landing')}>
          <div className="bg-red-600 p-1.5 rounded-lg text-white">
            <Heart size={24} fill="currentColor" />
          </div>
          <span className="text-2xl font-black text-slate-900 tracking-tighter">Cáritas</span>
        </div>
        {user && (
          <div className="flex items-center gap-4">
            <button onClick={() => setIsProfileModalOpen(true)} className="hidden md:inline text-sm font-bold text-slate-600 bg-slate-100 px-4 py-2 rounded-full hover:bg-slate-200 transition-colors" title="Ver perfil">
              👤 {user.email}
            </button>
            <button onClick={handleLogout} className="text-slate-400 hover:text-red-600 font-bold transition-colors flex items-center gap-2"><LogOut size={18}/> Salir</button>
          </div>
        )}
      </nav>

      {/* --- VISTA: LANDING (CABECERA CON IMAGEN DE FONDO) --- */}
      {view === 'landing' && (
        <div className="flex flex-col w-full flex-grow">
            <section className="relative h-[85vh] flex items-center px-8 md:px-20 overflow-hidden">
                {/* 1. Imagen de fondo completa */}
                <div 
                    className="absolute inset-0 bg-cover bg-center transition-transform duration-1000 scale-105"
                    style={{ 
                        backgroundImage: `url('https://images.pexels.com/photos/6994963/pexels-photo-6994963.jpeg')`,
                        filter: 'brightness(0.4) contrast(1.1)' 
                    }}
                ></div>

                {/* 2. Overlay de degradado para suavizar la transición hacia abajo */}
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#fafafa]"></div>

                {/* 3. Contenido de texto */}
                <div className="max-w-4xl z-10 animate-in fade-in slide-in-from-left-8 duration-700">
                    <div className="flex items-center gap-3 mb-6 bg-white/10 backdrop-blur-md self-start px-4 py-2 rounded-full border border-white/20 w-fit">
                        <Sparkles size={18} className="text-red-400" />
                        <span className="text-white text-xs font-black uppercase tracking-[0.2em]">IA Social • Tarragona</span>
                    </div>
                    
                    <h1 className="text-7xl md:text-9xl font-black mb-8 leading-[0.85] tracking-tighter text-white">
                        Comunidad <br/><span className="text-red-600">Cáritas</span>
                    </h1>
                    
                    <p className="text-xl md:text-3xl text-slate-200 mb-12 max-w-2xl font-medium leading-tight">
                        Gestión inteligente de ayuda social potenciada por <span className="text-white font-bold border-b-4 border-red-600">Inteligencia Artificial.</span>
                    </p>
                    
                    <div className="flex flex-wrap gap-6">
                        <button 
                            onClick={() => { setAuthMode('signup'); setView('auth'); }} 
                            className="px-12 py-6 bg-red-600 rounded-full font-black text-xl text-white hover:bg-red-500 transition-all shadow-[0_15px_40px_-10px_rgba(220,38,38,0.5)] hover:-translate-y-1"
                        >
                            Registrarme
                        </button>
                        <button 
                            onClick={() => { setAuthMode('login'); setView('auth'); }} 
                            className="px-12 py-6 bg-white/10 border-2 border-white/30 backdrop-blur-md rounded-full font-black text-xl text-white hover:bg-white hover:text-black transition-all hover:-translate-y-1"
                        >
                            Entrar
                        </button>
                    </div>
                </div>
            </section>
            <InclusivitySection />
        </div>
      )}

      {view === 'auth' && (
        <div className="relative flex-grow flex items-center justify-center min-h-[90vh] px-6 overflow-hidden">
            {/* 1. Imagen de Fondo Inmersiva */}
            <div 
                className="absolute inset-0 bg-cover bg-center transition-all duration-1000 scale-105"
                style={{ 
                    backgroundImage: `url('https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?q=80&w=2000&auto=format&fit=crop')`,
                    filter: 'brightness(0.6)'
                }}
            ></div>

            {/* 2. Superposición de Cristal (Glassmorphism) */}
            <div className="relative z-10 w-full max-w-md animate-in fade-in zoom-in-95 duration-500">
                <div className="bg-white/90 backdrop-blur-xl p-10 rounded-[3rem] shadow-[0_20px_50px_rgba(0,0,0,0.3)] border border-white/20">
                    
                    {/* Botón Volver Atrás */}
                    <button 
                        onClick={() => setView('landing')}
                        className="mb-8 flex items-center gap-2 text-slate-400 hover:text-red-600 font-bold transition-colors text-sm group"
                    >
                        <Undo2 size={16} className="group-hover:-translate-x-1 transition-transform"/> Volver al inicio
                    </button>

                    <div className="text-center mb-10">
                        <div className="bg-red-600 w-16 h-16 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-red-500/40">
                            <Heart className="text-white" size={32} fill="currentColor" />
                        </div>
                        <h2 className="text-4xl font-black text-slate-900 tracking-tight">
                            {authMode === 'login' ? 'Bienvenido' : 'Crear Cuenta'}
                        </h2>
                        <p className="text-slate-500 mt-2 font-medium">
                            {authMode === 'login' ? 'Accede a tu panel solidario' : 'Únete a la red de ayuda'}
                        </p>
                    </div>

                    <div className="space-y-4">
                        <div className="space-y-1">
                            <label className="text-[10px] font-black text-slate-400 uppercase ml-4 tracking-widest">Correo Electrónico</label>
                            <input 
                                type="email" 
                                placeholder="ejemplo@correo.com" 
                                className="w-full p-4 bg-slate-100/50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-red-400 focus:bg-white transition-all font-medium" 
                                onChange={(e) => setFormData({...formData, email: e.target.value})} 
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[10px] font-black text-slate-400 uppercase ml-4 tracking-widest">Contraseña</label>
                            <input 
                                type="password" 
                                placeholder="••••••••" 
                                className="w-full p-4 bg-slate-100/50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-red-400 focus:bg-white transition-all font-medium" 
                                onChange={(e) => setFormData({...formData, password: e.target.value})} 
                            />
                        </div>

                        <button 
                            onClick={handleAuth} 
                            className="w-full py-5 bg-slate-900 text-white rounded-2xl font-black text-xl shadow-xl hover:bg-red-600 transition-all hover:-translate-y-1 active:scale-95 mt-6 flex items-center justify-center gap-3"
                        >
                            {authMode === 'login' ? 'Entrar ahora' : 'Empezar ya'}
                            <ArrowRight size={20} />
                        </button>

                        <div className="pt-6 text-center">
                            <p className="text-sm font-bold text-slate-400">
                                {authMode === 'login' ? '¿Aún no tienes cuenta?' : '¿Ya eres miembro?'}
                                <span 
                                    className="ml-2 text-red-600 cursor-pointer hover:underline" 
                                    onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
                                >
                                    {authMode === 'login' ? 'Regístrate' : 'Inicia sesión'}
                                </span>
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
      )}

      {view === 'dashboard' && (
        <div className="w-full flex-grow">
            <div className="max-w-7xl mx-auto py-12 px-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <header className="mb-12">
                <h2 className="text-5xl md:text-6xl font-black tracking-tighter mb-4 text-slate-900">Panel de <span className="text-red-600">Acción</span></h2>
                <p className="text-slate-500 font-medium text-lg">¿Cómo quieres impactar en el mundo hoy?</p>
              </header>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-20">
                {[
                  { id: 'volunteer' as const, title: 'VOLUNTARIADO', desc: 'Únete a la red de ayuda presencial', color: 'bg-red-600', img: 'https://images.pexels.com/photos/6646923/pexels-photo-6646923.jpeg' },
                  { id: 'donor' as const, title: 'DONACIONES', desc: 'Aporta recursos, alimentos o fondos', color: 'bg-amber-500', img: 'https://images.unsplash.com/photo-1532629345422-7515f3d16bb6?q=80&w=800&auto=format&fit=crop' },
                  { id: 'beneficiary' as const, title: 'SOLICITAR AYUDA', desc: 'Recibe apoyo de la comunidad', color: 'bg-blue-600', img: 'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?q=80&w=800&auto=format&fit=crop' }
                ].map((card) => {
                  const hasRole = user?.rol?.includes(ROLE_NAMES[card.id]);
                  return (
                  <div 
                    key={card.id} 
                    onClick={() => handleCardClick(card.id)} 
                    className={`relative h-[320px] rounded-[2.5rem] overflow-hidden shadow-xl group cursor-pointer border-[3px] transition-all duration-300 ${hasRole ? 'border-transparent ring-4 ring-green-400/30' : 'border-transparent hover:border-white'}`}
                  >
                    <div 
                        className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-110"
                        style={{ backgroundImage: `url(${card.img})` }}
                    ></div>
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900/95 via-slate-900/40 to-transparent"></div>
                    {hasRole && (
                        <div className="absolute top-6 right-6 z-20 flex items-center gap-1.5 bg-green-500 text-white px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest shadow-lg backdrop-blur-md border border-white/20">
                            <CheckCircle2 size={14} /> Activo
                        </div>
                    )}
                    <div className="absolute inset-0 p-8 flex flex-col justify-end z-10 text-white">
                        <h3 className="text-3xl font-black mb-2 tracking-tight group-hover:-translate-y-1 transition-transform">{card.title}</h3>
                        <p className="text-slate-300 text-sm font-medium mb-6 line-clamp-2">{card.desc}</p>
                        <div className={`inline-flex items-center self-start gap-2 px-5 py-2.5 rounded-full font-black text-sm uppercase tracking-widest transition-colors ${hasRole ? card.color + ' text-white' : 'bg-white/20 backdrop-blur-md hover:bg-white hover:text-slate-900'}`}>
                            {hasRole ? 'Entrar al Panel' : 'Configurar Perfil'} <ArrowRight size={16}/>
                        </div>
                    </div>
                  </div>
                )})}
              </div>

              <div className="mb-10">
                <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-6 border-b border-slate-200 pb-6">
                    <div className="flex items-center gap-4">
                        <div className="bg-slate-900 p-3.5 rounded-[1.25rem] text-white shadow-lg"><Calendar size={28}/></div>
                        <h3 className="text-4xl font-black tracking-tight text-slate-800">Mi Historial</h3>
                    </div>
                    <div className="flex items-center gap-4 bg-white px-4 py-2.5 rounded-2xl border border-slate-200 shadow-sm">
                        <Filter size={20} className="text-slate-400" />
                        <div className="flex flex-col">
                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Desde</label>
                            <input type="date" value={dateRange.start} onChange={(e) => setDateRange({...dateRange, start: e.target.value})} className="bg-transparent font-bold text-sm outline-none cursor-pointer text-slate-700" />
                        </div>
                        <div className="w-px h-8 bg-slate-200 mx-2"></div>
                        <div className="flex flex-col">
                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Hasta</label>
                            <input type="date" value={dateRange.end} onChange={(e) => setDateRange({...dateRange, end: e.target.value})} className="bg-transparent font-bold text-sm outline-none cursor-pointer text-slate-700" />
                        </div>
                    </div>
                </div>

                {hasAnyActivity ? (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                        <VolunteeringSection items={filteredVoluntariado} onCancel={handleCancelActivity} onComplete={handleCompleteEvent} router={router} />
                        <DonationsSection items={filteredDonaciones} onCancel={handleCancelActivity} onComplete={handleCompleteEvent} router={router} />
                        <RequestsSection items={filteredSolicitudes} onCancel={handleCancelActivity} onComplete={handleCompleteEvent} router={router} />
                    </div>
                ) : (
                    <div className="py-16 text-center border-2 border-dashed border-slate-200 rounded-[2rem] bg-white">
                        <div className="bg-slate-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4"><Calendar size={32} className="text-slate-300"/></div>
                        <p className="text-slate-500 font-bold text-lg">Aún no hay actividad registrada en estas fechas.</p>
                    </div>
                )}
              </div>
            </div>
            <InclusivitySection />
            <WhyCollaborateSection />
        </div>
      )}

      {/* FORMULARIOS DE PERFIL */}
      {view === 'profile_form' && (
        <div className="max-w-2xl mx-auto py-16 px-8 flex-grow animate-in slide-in-from-bottom-8 duration-500">
          <div className="bg-white p-12 rounded-[3rem] shadow-[0_10px_50px_rgba(0,0,0,0.05)] border border-slate-100 relative">
            <button onClick={() => setView('dashboard')} className="absolute top-10 right-10 flex items-center gap-2 text-slate-400 hover:text-red-600 font-bold transition px-4 py-2 bg-slate-50 hover:bg-red-50 rounded-full text-sm">
                <Undo2 size={18}/> Cancelar
            </button>
            <h2 className="text-5xl font-black mb-12 tracking-tighter text-slate-900">Ficha <span className="text-red-600">{ROLE_NAMES[selectedRole]}</span></h2>
            <div className="space-y-6">
              {selectedRole === 'volunteer' && (
                <><div className="grid grid-cols-2 gap-4">
                    <input placeholder="Nombre completo" className="w-full p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 focus:border-red-400 focus:ring-4 focus:ring-red-50 transition-all" onChange={(e) => setFormData({...formData, nombre: e.target.value})} />
                    <input type="number" placeholder="Edad" className="w-full p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 focus:border-red-400 focus:ring-4 focus:ring-red-50 transition-all" onChange={(e) => setFormData({...formData, edad: e.target.value})} />
                </div>
                <input placeholder="Ciudad (Ej. Tarragona)" className="w-full p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 focus:border-red-400 focus:ring-4 focus:ring-red-50 transition-all" onChange={(e) => setFormData({...formData, ciudad: e.target.value})} />
                <textarea placeholder="¿Qué sabes hacer? Habilidades, experiencia..." rows={4} className="w-full p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 focus:border-red-400 focus:ring-4 focus:ring-red-50 transition-all resize-none" onChange={(e) => setFormData({...formData, descripcion_habilidades: e.target.value})} /></>
              )}
              {selectedRole === 'donor' && (
                <><input placeholder="Nombre o Razón Social" className="w-full p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 focus:border-amber-400 focus:ring-4 focus:ring-amber-50 transition-all" onChange={(e) => setFormData({...formData, nombre: e.target.value})} />
                <div className="grid grid-cols-2 gap-4">
                    <select className="p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 font-medium text-slate-600 focus:border-amber-400 focus:ring-4 focus:ring-amber-50 transition-all" onChange={(e) => setFormData({...formData, tipo_donante: e.target.value})}>
                        <option value="Particular">Soy Particular</option>
                        <option value="Empresa">Soy Empresa</option>
                    </select>
                    <input placeholder="Ciudad de recogida" className="w-full p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 focus:border-amber-400 focus:ring-4 focus:ring-amber-50 transition-all" onChange={(e) => setFormData({...formData, ciudad: e.target.value})} />
                </div>
                <textarea placeholder="Háblanos de ti o tu empresa..." rows={3} className="w-full p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 focus:border-amber-400 focus:ring-4 focus:ring-amber-50 transition-all resize-none" onChange={(e) => setFormData({...formData, descripcion: e.target.value})} />
                <input placeholder="¿Qué sueles donar? (Ropa, Comida...)" className="w-full p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 focus:border-amber-400 focus:ring-4 focus:ring-amber-50 transition-all" onChange={(e) => setFormData({...formData, preferencias_donacion: e.target.value})} /></>
              )}
              {selectedRole === 'beneficiary' && (
                <><div className="p-5 bg-blue-50 text-blue-800 rounded-2xl text-sm font-medium border border-blue-100 mb-4 flex gap-3">
                    <span className="text-xl">🔒</span> Tu privacidad es lo más importante. Estos datos son confidenciales y solo los verá tu trabajador social.
                </div>
                <textarea placeholder="Describe tu situación familiar y económica..." rows={4} className="w-full p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 focus:border-blue-400 focus:ring-4 focus:ring-blue-50 transition-all resize-none" onChange={(e) => setFormData({...formData, resumen_situacion: e.target.value})} />
                <textarea placeholder="Condiciones de tu vivienda actual..." rows={3} className="w-full p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 focus:border-blue-400 focus:ring-4 focus:ring-blue-50 transition-all resize-none" onChange={(e) => setFormData({...formData, condiciones_vivienda: e.target.value})} /></>
              )}
              <button onClick={saveProfile} className="w-full py-6 bg-slate-900 text-white rounded-2xl font-black text-xl hover:bg-red-600 transition-all shadow-xl hover:shadow-2xl hover:-translate-y-1 mt-4">ACTIVAR PERFIL</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PERFIL USUARIO */}
      {isProfileModalOpen && user && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center px-4 animate-in fade-in duration-200" onClick={() => setIsProfileModalOpen(false)}>
          <div className="w-full max-w-md bg-white rounded-[2.5rem] p-10 shadow-2xl relative" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setIsProfileModalOpen(false)} className="absolute top-8 right-8 text-slate-400 hover:text-red-600 font-bold bg-slate-100 p-2 rounded-full transition-colors">
                <XCircle size={20}/>
            </button>
            <h3 className="text-3xl font-black tracking-tight mb-8">Mi Perfil</h3>
            
            <div className="space-y-6 text-sm">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <p className="text-slate-400 font-black uppercase tracking-widest text-[10px] mb-1">Email</p>
                <p className="font-bold text-slate-800 text-base">{user.email || 'No disponible'}</p>
              </div>
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <p className="text-slate-400 font-black uppercase tracking-widest text-[10px] mb-1">ID Usuario</p>
                <p className="font-bold text-slate-800 font-mono text-xs text-slate-500 break-all">{user.id_usuario || 'No disponible'}</p>
              </div>
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <p className="text-slate-400 font-black uppercase tracking-widest text-[10px] mb-1">Roles Activos</p>
                <p className="font-bold text-slate-800 text-base">{Array.isArray(user.rol) && user.rol.length > 0 ? user.rol.join(' • ') : 'Sin roles'}</p>
              </div>
              
              {/* Fiabilidad destacada */}
              <div className="mt-4 p-5 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100 flex items-center justify-between">
                <div>
                    <p className="text-emerald-700 font-black uppercase tracking-widest text-[10px] mb-1">Fiabilidad Social</p>
                    <p className="text-3xl font-black text-emerald-600">{HARD_CODED_RELIABILITY}%</p>
                </div>
                <div className="text-emerald-300">
                    <CheckCircle2 size={40} />
                </div>
              </div>
            </div>
            
            <button onClick={() => { setIsProfileModalOpen(false); window.location.href = '/admin'; }} className="w-full mt-8 py-5 bg-slate-900 text-white rounded-2xl font-black text-lg hover:bg-red-600 transition-colors shadow-lg">
              Acceder al Admin
            </button>
          </div>
        </div>
      )}

      {/* FOOTER GLOBAL */}
      <Footer />
    </div>
  );
}