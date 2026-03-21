"use client";

import React, { useState, useEffect } from 'react'; // He añadido useEffect
import { Heart, Coins, Users, ArrowRight, Save, Undo2, CheckCircle2, Loader2, LogOut } from 'lucide-react';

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
  const [formData, setFormData] = useState<any>(({}));
  const [isCheckingAuth, setIsCheckingAuth] = useState(true); // Escudo antiparpadeo

  // --- ✨ LA LLAVE MAESTRA: Sincronizar sesión al cargar ---
  useEffect(() => {
    const storedUser = localStorage.getItem('caritas_user');
    if (storedUser) {
      const parsedUser = JSON.parse(storedUser);
      setUser(parsedUser);
      setView('dashboard'); // Si hay sesión, vamos directo al panel
    }
    setIsCheckingAuth(false); // Ya hemos comprobado la sesión
  }, []);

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
        setView('dashboard');
      } else {
        alert(data.detail || "Error en la autenticación");
      }
    } catch (err) {
      alert("No se pudo conectar con el servidor");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('caritas_user');
    setUser(null);
    setView('landing');
  };

  const saveProfile = async () => {
    let endpoint = '';
    let payload: any = { id_usuario: user.id_usuario };

    if (selectedRole === 'volunteer') {
      endpoint = '/profiles/volunteer';
      payload = { ...payload, nombre: formData.nombre, ciudad: formData.ciudad, edad: parseInt(formData.edad), descripcion_habilidades: formData.descripcion_habilidades };
    } else if (selectedRole === 'donor') {
      endpoint = '/profiles/donor';
      payload = { ...payload, nombre: formData.nombre, ciudad: formData.ciudad, tipo_donante: formData.tipo_donante || "Particular", descripcion: formData.descripcion, preferencias_donacion: formData.preferencias_donacion?.split(',') || [] };
    } else if (selectedRole === 'beneficiary') {
      endpoint = '/profiles/beneficiary';
      payload = { ...payload, estado_ficha: "Activa", resumen_situacion: formData.resumen_situacion, condiciones_vivienda: formData.condiciones_vivienda };
    }

    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        alert(`¡Perfil de ${ROLE_NAMES[selectedRole]} guardado con éxito!`);
        const currentRoles = user.rol || [];
        const updatedRoles = currentRoles.includes("Pendiente") 
            ? [ROLE_NAMES[selectedRole]] 
            : [...new Set([...currentRoles, ROLE_NAMES[selectedRole]])];
        
        const updatedUser = { ...user, rol: updatedRoles };
        setUser(updatedUser);
        localStorage.setItem('caritas_user', JSON.stringify(updatedUser)); // Actualizamos el storage también
        setView('dashboard');
      } else {
        alert("Error al guardar el perfil");
      }
    } catch (err) {
      alert("Error de conexión al guardar");
    }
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

  // --- 🛡️ Muro de carga para evitar que se vea la landing si ya estás logueado ---
  if (isCheckingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <Loader2 className="animate-spin text-red-600" size={48} />
      </div>
    );
  }

  const Navbar = () => (
    <nav className="flex items-center justify-between px-8 py-4 bg-white border-b border-gray-100 sticky top-0 z-50">
      <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView(user ? 'dashboard' : 'landing')}>
        <Heart className="text-red-600" size={32} fill="currentColor" />
        <span className="text-2xl font-bold text-red-700 tracking-tighter">Cáritas</span>
      </div>
      <div className="flex items-center gap-4">
        {user && (
          <>
            <span className="hidden md:inline text-sm font-medium text-slate-500 bg-slate-50 px-4 py-1.5 rounded-full border border-slate-100">
               👤 {user.email}
            </span>
            <button 
              onClick={handleLogout}
              className="flex items-center gap-2 text-slate-400 hover:text-red-600 font-bold transition-colors text-sm"
            >
              <LogOut size={18}/> Salir
            </button>
          </>
        )}
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-white font-sans text-slate-900">
      <Navbar />

      {view === 'landing' && (
        <section className="relative h-[85vh] flex items-center px-8 md:px-20 bg-gradient-to-r from-[#1a1a1a] via-[#333] to-[#555]">
            <div className="max-w-3xl z-10 text-white">
                <h1 className="text-7xl md:text-8xl font-black mb-6 leading-[0.9] tracking-tighter">
                  Comunidad <br/><span className="text-red-600">Cáritas</span>
                </h1>
                <p className="text-xl md:text-2xl text-slate-300 mb-10 max-w-xl font-medium">
                  La red de ayuda social más grande, ahora potenciada por Inteligencia Artificial.
                </p>
                <div className="flex gap-4">
                    <button onClick={() => { setAuthMode('signup'); setView('auth'); }} className="px-10 py-5 bg-red-600 rounded-full font-black text-xl hover:bg-red-700 transition-all shadow-xl shadow-red-900/20">Registrarme</button>
                    <button onClick={() => { setAuthMode('login'); setView('auth'); }} className="px-10 py-5 bg-white/10 border-2 border-white/20 backdrop-blur-md rounded-full font-black text-xl hover:bg-white hover:text-black transition-all">Entrar</button>
                </div>
            </div>
        </section>
      )}

      {view === 'auth' && (
        <div className="max-w-md mx-auto py-24 px-8">
            <div className="bg-white p-10 rounded-[2.5rem] shadow-2xl border border-gray-100">
                <button onClick={() => setView('landing')} className="mb-6 text-slate-400 font-bold flex items-center gap-1 hover:text-slate-600 transition"><Undo2 size={16}/> Volver</button>
                <h2 className="text-4xl font-black mb-8 tracking-tight">{authMode === 'login' ? 'Hola de nuevo' : 'Crear Cuenta'}</h2>
                <div className="space-y-4">
                    <input type="email" placeholder="Email" className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-4 focus:ring-red-50" onChange={(e) => setFormData({...formData, email: e.target.value})} />
                    <input type="password" placeholder="Password" className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-4 focus:ring-red-50" onChange={(e) => setFormData({...formData, password: e.target.value})} />
                    <button onClick={handleAuth} className="w-full py-5 bg-red-600 text-white rounded-2xl font-black text-xl hover:bg-red-700 transition-all shadow-lg shadow-red-200 mt-4">
                        {authMode === 'login' ? 'Entrar' : 'Registrarme'}
                    </button>
                    <p className="text-center text-sm font-bold text-slate-400 cursor-pointer hover:text-red-600 transition pt-4" onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}>
                      {authMode === 'login' ? '¿No tienes cuenta? Regístrate' : 'Ya tengo cuenta, quiero entrar'}
                    </p>
                </div>
            </div>
        </div>
      )}

      {view === 'dashboard' && (
        <div className="max-w-6xl mx-auto py-20 px-8 text-center animate-in fade-in duration-500">
          <h2 className="text-6xl font-black mb-4 tracking-tighter">Panel de <span className="text-red-600">Acción</span></h2>
          <p className="text-slate-400 mb-16 text-xl font-medium">¿Cómo quieres impactar en el mundo hoy?</p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { id: 'volunteer' as const, title: 'VOLUNTARIADO', icon: <Heart size={48}/>, color: 'hover:border-red-500', desc: 'Ayuda sobre el terreno' },
              { id: 'donor' as const, title: 'DONACIONES', icon: <Coins size={48}/>, color: 'hover:border-amber-500', desc: 'Aporta recursos o fondos' },
              { id: 'beneficiary' as const, title: 'SOLICITAR AYUDA', icon: <Users size={48}/>, color: 'hover:border-blue-500', desc: 'Recibe apoyo de la red' }
            ].map((card) => {
              const hasRole = user?.rol?.includes(ROLE_NAMES[card.id]);
              
              return (
              <div 
                key={card.id}
                onClick={() => handleCardClick(card.id)}
                className={`relative bg-white p-12 rounded-[3rem] border-2 ${hasRole ? 'border-green-400 ring-8 ring-green-50' : 'border-slate-100'} shadow-sm transition-all cursor-pointer group hover:scale-[1.02] ${card.color}`}
              >
                {hasRole && (
                    <div className="absolute top-6 right-6 text-green-500 flex items-center gap-1 text-xs font-black bg-green-50 px-4 py-1.5 rounded-full uppercase tracking-widest">
                        <CheckCircle2 size={14}/> Activo
                    </div>
                )}

                <div className={`w-24 h-24 bg-slate-50 rounded-3xl flex items-center justify-center mx-auto mb-8 transition-all ${hasRole ? 'text-green-500' : 'text-slate-400 group-hover:bg-red-600 group-hover:text-white group-hover:rotate-6'}`}>
                  {card.icon}
                </div>
                <h3 className="text-2xl font-black mb-2 tracking-tight">{card.title}</h3>
                <p className="text-slate-400 text-sm mb-6 font-medium">{card.desc}</p>
                
                <p className={`${hasRole ? 'text-green-500' : 'text-red-600'} text-sm font-black flex items-center justify-center gap-2 uppercase tracking-widest`}>
                    {hasRole ? 'Entrar al Panel' : 'Configurar Perfil'} <ArrowRight size={16}/>
                </p>
              </div>
            )})}
          </div>
        </div>
      )}

      {view === 'profile_form' && (
        <div className="max-w-2xl mx-auto py-16 px-8 animate-in slide-in-from-bottom-8 duration-500">
          <div className="bg-white p-12 rounded-[3rem] shadow-2xl border border-slate-100 relative">
            <button 
                onClick={() => setView('dashboard')} 
                className="absolute top-10 right-10 flex items-center gap-2 text-slate-300 hover:text-red-600 font-bold transition px-4 py-2 bg-slate-50 hover:bg-red-50 rounded-full text-sm"
            >
                <Undo2 size={18}/> Cancelar
            </button>
            
            <h2 className="text-5xl font-black mb-2 text-slate-800 tracking-tighter">
                Ficha <span className="text-red-600">{ROLE_NAMES[selectedRole]}</span>
            </h2>
            <p className="text-slate-400 mb-12 font-medium">Actualiza tus datos para que la IA pueda ayudarte mejor.</p>

            <div className="space-y-6">
              {selectedRole === 'volunteer' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <input placeholder="Nombre completo" className="w-full p-5 bg-slate-50 rounded-[1.5rem] outline-none border border-slate-100 focus:ring-4 focus:ring-red-50" onChange={(e) => setFormData({...formData, nombre: e.target.value})} />
                    <input type="number" placeholder="Edad" className="w-full p-5 bg-slate-50 rounded-[1.5rem] outline-none border border-slate-100 focus:ring-4 focus:ring-red-50" onChange={(e) => setFormData({...formData, edad: e.target.value})} />
                  </div>
                  <input placeholder="Ciudad (Tarragona, Reus...)" className="w-full p-5 bg-slate-50 rounded-[1.5rem] outline-none border border-slate-100 focus:ring-4 focus:ring-red-50" onChange={(e) => setFormData({...formData, ciudad: e.target.value})} />
                  <textarea placeholder="¿Qué sabes hacer? (Idiomas, conducir, apoyo escolar...)" rows={4} className="w-full p-5 bg-slate-50 rounded-[1.5rem] outline-none border border-slate-100 focus:ring-4 focus:ring-red-50" onChange={(e) => setFormData({...formData, descripcion_habilidades: e.target.value})} />
                </>
              )}

              {selectedRole === 'donor' && (
                <>
                  <input placeholder="Nombre o Razón Social" className="w-full p-5 bg-slate-50 rounded-[1.5rem] outline-none border border-slate-100 focus:ring-4 focus:ring-red-50" onChange={(e) => setFormData({...formData, nombre: e.target.value})} />
                  <div className="grid grid-cols-2 gap-4">
                    <select className="p-5 bg-slate-50 rounded-[1.5rem] outline-none border border-slate-100" onChange={(e) => setFormData({...formData, tipo_donante: e.target.value})}>
                        <option value="Particular">Soy Particular</option>
                        <option value="Empresa">Soy Empresa</option>
                    </select>
                    <input placeholder="Ciudad" className="w-full p-5 bg-slate-50 rounded-[1.5rem] outline-none border border-slate-100 focus:ring-4 focus:ring-red-50" onChange={(e) => setFormData({...formData, ciudad: e.target.value})} />
                  </div>
                  <textarea placeholder="Háblanos de ti o de tu empresa..." rows={3} className="w-full p-5 bg-slate-50 rounded-[1.5rem] outline-none border border-slate-100 focus:ring-4 focus:ring-red-50" onChange={(e) => setFormData({...formData, descripcion: e.target.value})} />
                  <input placeholder="Preferencias (Ropa, Comida...) - Separar por comas" className="w-full p-5 bg-slate-50 rounded-[1.5rem] outline-none border border-slate-100 focus:ring-4 focus:ring-red-50" onChange={(e) => setFormData({...formData, preferencias_donacion: e.target.value})} />
                </>
              )}

              {selectedRole === 'beneficiary' && (
                <>
                  <div className="p-5 bg-blue-50 text-blue-700 rounded-2xl text-sm font-bold border border-blue-100 mb-4 italic">
                    💡 Tu privacidad es lo más importante. Estos datos solo los verá tu trabajador social.
                  </div>
                  <textarea placeholder="Situación actual (Contexto familiar, ingresos...)" rows={4} className="w-full p-5 bg-slate-50 rounded-[1.5rem] outline-none border border-slate-100 focus:ring-4 focus:ring-red-50" onChange={(e) => setFormData({...formData, resumen_situacion: e.target.value})} />
                  <textarea placeholder="Vivienda (Alquiler, suministros, espacio...)" rows={3} className="w-full p-5 bg-slate-50 rounded-[1.5rem] outline-none border border-slate-100 focus:ring-4 focus:ring-red-50" onChange={(e) => setFormData({...formData, condiciones_vivienda: e.target.value})} />
                </>
              )}

              <button 
                onClick={saveProfile}
                className="w-full py-6 bg-slate-900 text-white rounded-[1.5rem] font-black text-xl hover:bg-red-600 transition-all flex items-center justify-center gap-3 shadow-xl mt-6"
              >
                <Save size={24}/> ACTIVAR PERFIL
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}