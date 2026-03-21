"use client";

import React, { useState, useEffect } from 'react';
import { Heart, Coins, Users, ArrowRight, Undo2, Loader2, LogOut, Calendar, Package, Truck, Clock, Filter, XCircle } from 'lucide-react';

const API_BASE = "http://localhost:8080";

const ROLE_NAMES: any = {
  volunteer: 'Voluntario',
  donor: 'Donante',
  beneficiary: 'Beneficiario'
};

export default function CaritasApp() {
  const [view, setView] = useState<'landing' | 'auth' | 'dashboard' | 'profile_form'>('landing');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [selectedRole, setSelectedRole] = useState<'volunteer' | 'donor' | 'beneficiary' | ''>('');
  
  const [user, setUser] = useState<any>(null);
  const [formData, setFormData] = useState<any>({});
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  const [activity, setActivity] = useState<any>({ voluntariado: [], donaciones: [], solicitudes: [] });
  const [dateRange, setDateRange] = useState({ start: new Date().toISOString().split('T')[0], end: '2099-12-31' });

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  
  // Hardcoded por ahora (luego lo puedes traer del backend)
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

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsProfileModalOpen(false);
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isProfileModalOpen]);

  const fetchUserActivity = async (userId: string) => {
    try {
        const res = await fetch(`${API_BASE}/api/user/activity/${userId}`);
        if (res.ok) setActivity(await res.json());
    } catch (e) { console.error(e); }
  };

  // --- NUEVA FUNCIÓN: CANCELAR ACTIVIDAD ---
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
              fetchUserActivity(user.id_usuario); // Recargamos la lista
          }
      } catch (e) { alert("Error al cancelar"); }
  };

  // (handleAuth, handleLogout, handleCardClick, saveProfile se mantienen igual...)
  const handleAuth = async () => {
    const endpoint = authMode === 'login' ? '/auth/login' : '/auth/signup';
    const body = authMode === 'login' 
      ? { email: formData.email } 
      : { email: formData.email, password: formData.password, rol: ["Pendiente"] };

    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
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
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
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

  const filterByDate = (list: any[]) => {
      return list.filter(item => item.fecha >= dateRange.start && item.fecha <= dateRange.end);
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      <nav className="flex items-center justify-between px-8 py-4 bg-white border-b border-gray-100 sticky top-0 z-50 shadow-sm">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView(user ? 'dashboard' : 'landing')}>
          <Heart className="text-red-600" size={32} fill="currentColor" />
          <span className="text-2xl font-black text-red-700 tracking-tighter">Cáritas</span>
        </div>
        {user && (
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsProfileModalOpen(true)}
              className="hidden md:inline text-sm font-bold text-slate-500 bg-slate-100 px-4 py-2 rounded-full border hover:border-red-300 hover:text-red-600 transition-colors"
              title="Ver perfil"
            >
              👤 {user.email}
            </button>
            <button onClick={handleLogout} className="text-slate-400 hover:text-red-600 font-bold transition-colors flex items-center gap-2"><LogOut size={18}/> Salir</button>
          </div>
        )}
      </nav>

      {/* RENDERIZADO LANDING/AUTH... (Se mantiene igual) */}
      {view === 'landing' && (
        <section className="h-[85vh] flex items-center px-8 md:px-20 bg-slate-900 text-white relative overflow-hidden">
            <div className="max-w-3xl z-10">
                <h1 className="text-8xl font-black mb-6 leading-[0.85] tracking-tighter">Comunidad <br/><span className="text-red-600">Cáritas</span></h1>
                <p className="text-xl text-slate-400 mb-10 max-w-lg">Gestión inteligente de ayuda social potenciada por IA.</p>
                <div className="flex gap-4">
                    <button onClick={() => { setAuthMode('signup'); setView('auth'); }} className="px-10 py-5 bg-red-600 rounded-full font-black text-xl hover:bg-white hover:text-red-600 transition-all">Registrarme</button>
                    <button onClick={() => { setAuthMode('login'); setView('auth'); }} className="px-10 py-5 bg-white/10 border-2 border-white/20 rounded-full font-black text-xl hover:bg-white hover:text-black transition-all">Entrar</button>
                </div>
            </div>
        </section>
      )}

      {view === 'auth' && (
        <div className="max-w-md mx-auto py-24 px-8">
            <div className="bg-white p-10 rounded-[2.5rem] shadow-2xl border border-gray-100">
                <h2 className="text-4xl font-black mb-8 tracking-tight">{authMode === 'login' ? 'Hola' : 'Únete'}</h2>
                <div className="space-y-4">
                    <input type="email" placeholder="Email" className="w-full p-4 bg-slate-50 border rounded-2xl outline-none focus:ring-4 focus:ring-red-50" onChange={(e) => setFormData({...formData, email: e.target.value})} />
                    <input type="password" placeholder="Password" className="w-full p-4 bg-slate-50 border rounded-2xl outline-none focus:ring-4 focus:ring-red-50" onChange={(e) => setFormData({...formData, password: e.target.value})} />
                    <button onClick={handleAuth} className="w-full py-5 bg-red-600 text-white rounded-2xl font-black text-xl shadow-lg mt-4">{authMode === 'login' ? 'Entrar' : 'Registrarme'}</button>
                    <p className="text-center text-sm font-bold text-slate-400 cursor-pointer pt-4" onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}>Cambiar modo</p>
                </div>
            </div>
        </div>
      )}

      {view === 'dashboard' && (
        <div className="max-w-6xl mx-auto py-16 px-8">
          <header className="mb-12">
            <h2 className="text-6xl font-black tracking-tighter mb-2">Panel de <span className="text-red-600">Acción</span></h2>
            <p className="text-slate-400 font-medium">Elige tu rol o revisa tu historial debajo.</p>
          </header>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-20">
            {[
              { id: 'volunteer' as const, title: 'VOLUNTARIADO', icon: <Heart size={48}/>, color: 'hover:border-red-500' },
              { id: 'donor' as const, title: 'DONACIONES', icon: <Coins size={48}/>, color: 'hover:border-amber-500' },
              { id: 'beneficiary' as const, title: 'SOLICITAR AYUDA', icon: <Users size={48}/>, color: 'hover:border-blue-500' }
            ].map((card) => {
              const hasRole = user?.rol?.includes(ROLE_NAMES[card.id]);
              return (
              <div key={card.id} onClick={() => handleCardClick(card.id)} className={`relative bg-white p-10 rounded-[3rem] border-2 ${hasRole ? 'border-green-400 ring-4 ring-green-50' : 'border-slate-100'} shadow-sm transition-all cursor-pointer group hover:scale-[1.02] ${card.color}`}>
                <div className={`w-20 h-20 ${hasRole ? 'bg-green-50 text-green-500' : 'bg-slate-50 text-slate-400'} rounded-3xl flex items-center justify-center mx-auto mb-6 group-hover:bg-red-600 group-hover:text-white transition-all`}>{card.icon}</div>
                <h3 className="text-2xl font-black mb-4 tracking-tight">{card.title}</h3>
                <p className={`${hasRole ? 'text-green-500' : 'text-red-600'} text-sm font-black flex items-center justify-center gap-2 uppercase tracking-tighter`}>{hasRole ? 'Panel Activo' : 'Configurar Perfil'} <ArrowRight size={16}/></p>
              </div>
            )})}
          </div>

          <div className="bg-white rounded-[3rem] p-10 border border-slate-200 shadow-xl overflow-hidden relative">
            <div className="flex flex-col md:flex-row justify-between items-center mb-10 gap-6">
                <div className="flex items-center gap-3">
                    <div className="bg-red-600 p-3 rounded-2xl text-white"><Calendar size={24}/></div>
                    <h3 className="text-3xl font-black tracking-tight">Mi Historial</h3>
                </div>

                <div className="flex items-center gap-4 bg-slate-50 p-2 rounded-2xl border border-slate-200">
                    <Filter size={18} className="text-slate-400 ml-2" />
                    <div className="flex flex-col">
                        <label className="text-[10px] font-black text-slate-400 uppercase ml-1">Desde</label>
                        <input type="date" value={dateRange.start} onChange={(e) => setDateRange({...dateRange, start: e.target.value})} className="bg-transparent font-bold text-sm outline-none" />
                    </div>
                    <div className="w-px h-8 bg-slate-200"></div>
                    <div className="flex flex-col">
                        <label className="text-[10px] font-black text-slate-400 uppercase ml-1">Hasta</label>
                        <input type="date" value={dateRange.end} onChange={(e) => setDateRange({...dateRange, end: e.target.value})} className="bg-transparent font-bold text-sm outline-none" />
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                {/* 1. VOLUNTARIADOS */}
                <div className="space-y-4">
                    <h4 className="flex items-center gap-2 text-red-600 font-black uppercase text-sm mb-6"><Clock size={16}/> Voluntariados</h4>
                    {filterByDate(activity.voluntariado).map(item => (
                        <div key={item.id} className="p-5 bg-slate-50 border border-slate-100 rounded-2xl flex justify-between items-center group/item">
                            <div>
                                <span className="font-bold text-slate-800 block leading-tight">{item.titulo}</span>
                                <span className="text-[10px] text-slate-400 font-black uppercase">{item.fecha}</span>
                            </div>
                            <button onClick={() => handleCancelActivity(item.id, 'voluntariado')} title="Cancelar" className="text-slate-300 hover:text-red-500 transition-colors">
                                <XCircle size={20}/>
                            </button>
                        </div>
                    ))}
                </div>

                {/* 2. DONACIONES */}
                <div className="space-y-4">
                    <h4 className="flex items-center gap-2 text-amber-600 font-black uppercase text-sm mb-6"><Truck size={16}/> Donaciones</h4>
                    {filterByDate(activity.donaciones).map(item => (
                        <div key={item.id} className="p-5 bg-slate-50 border border-slate-100 rounded-2xl flex justify-between items-center group/item">
                            <div>
                                <span className="font-bold text-slate-800 block leading-tight">{item.titulo}</span>
                                <span className="text-[10px] text-slate-400 font-black uppercase">{item.fecha}</span>
                            </div>
                            <button onClick={() => handleCancelActivity(item.id, 'donacion')} title="Cancelar" className="text-slate-300 hover:text-red-500 transition-colors">
                                <XCircle size={20}/>
                            </button>
                        </div>
                    ))}
                </div>

                {/* 3. SOLICITUDES */}
                <div className="space-y-4">
                    <h4 className="flex items-center gap-2 text-blue-600 font-black uppercase text-sm mb-6"><Package size={16}/> Solicitudes</h4>
                    {filterByDate(activity.solicitudes).map(item => (
                        <div key={item.id} className="p-5 bg-slate-50 border border-slate-100 rounded-2xl flex justify-between items-center group/item">
                            <div>
                                <span className="font-bold text-slate-800 block leading-tight">{item.titulo}</span>
                                <span className="text-[10px] text-slate-400 font-black uppercase">{item.fecha}</span>
                            </div>
                            <button onClick={() => handleCancelActivity(item.id, 'solicitud')} title="Cancelar" className="text-slate-300 hover:text-red-500 transition-colors">
                                <XCircle size={20}/>
                            </button>
                        </div>
                    ))}
                </div>
            </div>
          </div>
        </div>
      )}

      {/* FORMULARIOS DE PERFIL... (Se mantiene igual) */}
      {view === 'profile_form' && (
        <div className="max-w-2xl mx-auto py-16 px-8 animate-in slide-in-from-bottom-8 duration-500">
          <div className="bg-white p-12 rounded-[3rem] shadow-2xl border border-slate-100 relative">
            <button onClick={() => setView('dashboard')} className="absolute top-10 right-10 flex items-center gap-2 text-slate-300 hover:text-red-600 font-bold transition px-4 py-2 bg-slate-50 hover:bg-red-50 rounded-full text-sm">
                <Undo2 size={18}/> Cancelar
            </button>
            <h2 className="text-5xl font-black mb-12 tracking-tighter">Ficha <span className="text-red-600">{ROLE_NAMES[selectedRole]}</span></h2>
            <div className="space-y-6">
              {selectedRole === 'volunteer' && (
                <><div className="grid grid-cols-2 gap-4">
                    <input placeholder="Nombre completo" className="w-full p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 focus:ring-4 focus:ring-red-50" onChange={(e) => setFormData({...formData, nombre: e.target.value})} />
                    <input type="number" placeholder="Edad" className="w-full p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 focus:ring-4 focus:ring-red-50" onChange={(e) => setFormData({...formData, edad: e.target.value})} />
                </div>
                <input placeholder="Ciudad" className="w-full p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 focus:ring-4 focus:ring-red-50" onChange={(e) => setFormData({...formData, ciudad: e.target.value})} />
                <textarea placeholder="Habilidades" rows={4} className="w-full p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 focus:ring-4 focus:ring-red-50" onChange={(e) => setFormData({...formData, descripcion_habilidades: e.target.value})} /></>
              )}
              {selectedRole === 'donor' && (
                <><input placeholder="Nombre o Razón Social" className="w-full p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 focus:ring-4 focus:ring-red-50" onChange={(e) => setFormData({...formData, nombre: e.target.value})} />
                <div className="grid grid-cols-2 gap-4">
                    <select className="p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100" onChange={(e) => setFormData({...formData, tipo_donante: e.target.value})}>
                        <option value="Particular">Soy Particular</option>
                        <option value="Empresa">Soy Empresa</option>
                    </select>
                    <input placeholder="Ciudad" className="w-full p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 focus:ring-4 focus:ring-red-50" onChange={(e) => setFormData({...formData, ciudad: e.target.value})} />
                </div>
                <textarea placeholder="Háblanos de ti..." rows={3} className="w-full p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 focus:ring-4 focus:ring-red-50" onChange={(e) => setFormData({...formData, descripcion: e.target.value})} />
                <input placeholder="Preferencias (Ropa, Comida...)" className="w-full p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 focus:ring-4 focus:ring-red-50" onChange={(e) => setFormData({...formData, preferencias_donacion: e.target.value})} /></>
              )}
              {selectedRole === 'beneficiary' && (
                <><div className="p-5 bg-blue-50 text-blue-700 rounded-2xl text-sm font-bold border border-blue-100 mb-4 italic">💡 Tu privacidad es lo más importante.</div>
                <textarea placeholder="Situación actual..." rows={4} className="w-full p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 focus:ring-4 focus:ring-red-50" onChange={(e) => setFormData({...formData, resumen_situacion: e.target.value})} />
                <textarea placeholder="Vivienda..." rows={3} className="w-full p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 focus:ring-4 focus:ring-red-50" onChange={(e) => setFormData({...formData, condiciones_vivienda: e.target.value})} /></>
              )}
              <button onClick={saveProfile} className="w-full py-6 bg-slate-900 text-white rounded-[1.5rem] font-black text-xl hover:bg-red-600 transition-all shadow-xl">ACTIVAR PERFIL</button>
            </div>
          </div>
        </div>
      )}

      {isProfileModalOpen && user && (
        <div
          className="fixed inset-0 bg-black/40 z-[60] flex items-center justify-center px-4"
          onClick={() => setIsProfileModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-3xl p-8 border border-slate-200 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between mb-6">
              <h3 className="text-2xl font-black tracking-tight">Perfil de usuario</h3>
              <button
                onClick={() => setIsProfileModalOpen(false)}
                className="text-slate-400 hover:text-red-600 font-bold"
                title="Cerrar"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-sm">
              <div>
                <p className="text-slate-400 font-bold uppercase text-[11px]">Email</p>
                <p className="font-semibold text-slate-800">{user.email || 'No disponible'}</p>
              </div>

              <div>
                <p className="text-slate-400 font-bold uppercase text-[11px]">ID Usuario</p>
                <p className="font-semibold text-slate-800">{user.id_usuario || 'No disponible'}</p>
              </div>

              <div>
                <p className="text-slate-400 font-bold uppercase text-[11px]">Roles</p>
                <p className="font-semibold text-slate-800">
                  {Array.isArray(user.rol) && user.rol.length > 0 ? user.rol.join(', ') : 'Sin roles'}
                </p>
              </div>

              <div className="mt-2 p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
                <p className="text-emerald-700 font-bold uppercase text-[11px]">Grado de fiabilidad</p>
                <p className="text-2xl font-black text-emerald-700">{HARD_CODED_RELIABILITY}%</p>
              </div>
            </div>

            <button
              onClick={() => {
                setIsProfileModalOpen(false);
                window.location.href = '/admin';
              }}
              className="w-full mt-6 py-3 bg-slate-900 text-white rounded-2xl font-bold hover:bg-red-600 transition-colors"
            >
              📊 Panel de Administración
            </button>
          </div>
        </div>
      )}
    </div>
  );
}