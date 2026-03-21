"use client";

import React, { useState } from 'react';
import { Heart, Coins, Users, LogIn, UserPlus, ArrowRight, Plus, Save, Undo2, CheckCircle2 } from 'lucide-react';

const API_BASE = "http://localhost:8080";

// Mapeo interno de roles para el frontend
const ROLE_NAMES: any = {
  volunteer: 'Voluntario',
  donor: 'Donante',
  beneficiary: 'Beneficiario'
};

export default function CáritasApp() {
  const [view, setView] = useState<'landing' | 'auth' | 'dashboard' | 'profile_form'>('landing');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [selectedRole, setSelectedRole] = useState<'volunteer' | 'donor' | 'beneficiary' | ''>('');
  
  const [user, setUser] = useState<any>(null);
  const [formData, setFormData] = useState<any>({});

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
        setUser(data.user || { id_usuario: data.id_usuario, email: formData.email, rol: data.user?.rol || ["Pendiente"] });
        localStorage.setItem('caritas_user', JSON.stringify(loggedUser));
        setView('dashboard');
      } else {
        alert(data.detail || "Error en la autenticación");
      }
    } catch (err) {
      alert("No se pudo conectar con el servidor del chef");
    }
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
        
        // Actualizar los roles en el frontend al instante sin hacer otro fetch
        const currentRoles = user.rol || [];
        const updatedRoles = currentRoles.includes("Pendiente") 
            ? [ROLE_NAMES[selectedRole]] 
            : [...new Set([...currentRoles, ROLE_NAMES[selectedRole]])]; // Set evita duplicados
        
        setUser({ ...user, rol: updatedRoles });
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
    
    // Si ya tiene el rol guardado, le enviamos a su panel correspondiente
    if (user?.rol?.includes(roleName)) {
        if (roleId === 'volunteer') {
            window.location.href = '/volunteer'; // <-- ¡Magia! Nos lleva a la nueva página
        } else {
            alert(`Accediendo al panel exclusivo de ${roleName}... (Aún en construcción)`);
        }
    } else {
        // Si no tiene el rol, le abrimos el formulario para que lo complete
        setSelectedRole(roleId);
        setView('profile_form');
    }
  };

  const Navbar = () => (
    <nav className="flex items-center justify-between px-8 py-4 bg-white border-b border-gray-100 sticky top-0 z-50">
      <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView('landing')}>
        <Heart className="text-red-600" size={32} fill="currentColor" />
        <span className="text-2xl font-bold text-red-700">Cáritas</span>
      </div>
      <div className="flex items-center gap-6">
        {user && <span className="text-sm font-medium text-slate-600 bg-slate-100 px-4 py-1 rounded-full border border-slate-200">👤 {user.email}</span>}
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-white font-sans text-slate-900">
      <Navbar />

      {view === 'landing' && (
        <section className="relative h-[80vh] flex items-center px-8 md:px-20 bg-gradient-to-r from-[#2a2a2a] via-[#4a4a4a] to-[#d1d5db]">
            <div className="max-w-2xl z-10 text-white">
                <h1 className="text-7xl font-black mb-6 leading-tight">Comunidad <br/><span className="text-red-600">Cáritas</span></h1>
                <div className="flex gap-4">
                    <button onClick={() => { setAuthMode('signup'); setView('auth'); }} className="px-8 py-4 bg-red-600 rounded-full font-bold text-xl hover:bg-red-700 transition">Registrarte</button>
                    <button onClick={() => { setAuthMode('login'); setView('auth'); }} className="px-8 py-4 bg-white/10 border-2 border-white rounded-full font-bold text-xl hover:bg-white hover:text-black transition">Entrar</button>
                </div>
            </div>
        </section>
      )}

      {view === 'auth' && (
        <div className="max-w-md mx-auto py-20 px-8">
            <div className="bg-white p-10 rounded-3xl shadow-2xl border border-gray-100">
                <h2 className="text-3xl font-bold mb-8 text-center">{authMode === 'login' ? 'Bienvenido' : 'Nueva Cuenta'}</h2>
                <div className="space-y-4">
                    <input type="email" placeholder="Email" className="w-full p-4 bg-slate-50 rounded-xl" onChange={(e) => setFormData({...formData, email: e.target.value})} />
                    <input type="password" placeholder="Password" className="w-full p-4 bg-slate-50 rounded-xl" onChange={(e) => setFormData({...formData, password: e.target.value})} />
                    <button onClick={handleAuth} className="w-full py-4 bg-red-600 text-white rounded-xl font-bold text-lg hover:bg-red-700 transition">
                        {authMode === 'login' ? 'Entrar' : 'Registrarme'}
                    </button>
                    <p className="text-center text-sm text-slate-400 cursor-pointer" onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}>Cambiar modo</p>
                </div>
            </div>
        </div>
      )}

      {view === 'dashboard' && (
        <div className="max-w-6xl mx-auto py-20 px-8 text-center">
          <h2 className="text-5xl font-black mb-4 tracking-tight">Panel de <span className="text-red-600">Control</span></h2>
          <p className="text-slate-400 mb-12 text-xl">Selecciona un rol para completarlo o accede a tu panel</p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { id: 'volunteer' as const, title: 'VOLUNTARIADO', icon: <Heart size={40}/>, color: 'hover:border-red-500' },
              { id: 'donor' as const, title: 'DONACIONES', icon: <Coins size={40}/>, color: 'hover:border-amber-500' },
              { id: 'beneficiary' as const, title: 'BENEFICIARIO', icon: <Users size={40}/>, color: 'hover:border-blue-500' }
            ].map((card) => {
              const hasRole = user?.rol?.includes(ROLE_NAMES[card.id]);
              
              return (
              <div 
                key={card.id}
                onClick={() => handleCardClick(card.id)}
                className={`relative bg-white p-12 rounded-3xl border-2 ${hasRole ? 'border-green-400' : 'border-slate-100'} shadow-sm transition-all cursor-pointer group ${card.color}`}
              >
                {/* Indicador visual si ya tiene el rol completado */}
                {hasRole && (
                    <div className="absolute top-4 right-4 text-green-500 flex items-center gap-1 text-sm font-bold bg-green-50 px-3 py-1 rounded-full">
                        <CheckCircle2 size={16}/> Activo
                    </div>
                )}

                <div className={`w-20 h-20 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-6 transition-all ${hasRole ? 'text-green-500 group-hover:bg-green-500 group-hover:text-white' : 'text-slate-400 group-hover:bg-red-600 group-hover:text-white'}`}>
                  {card.icon}
                </div>
                <h3 className="text-xl font-black mb-2">{card.title}</h3>
                
                <p className={`${hasRole ? 'text-green-500' : 'text-red-600'} text-sm font-bold flex items-center justify-center gap-2`}>
                    {hasRole ? 'Acceder al Panel' : 'Configurar Perfil'} <ArrowRight size={14}/>
                </p>
              </div>
            )})}
          </div>
        </div>
      )}

      {view === 'profile_form' && (
        <div className="max-w-2xl mx-auto py-16 px-8">
          <div className="bg-white p-10 rounded-3xl shadow-2xl border border-slate-100 relative">
            
            {/* BOTÓN VOLVER PROMINENTE */}
            <button 
                onClick={() => setView('dashboard')} 
                className="absolute top-10 right-10 flex items-center gap-2 text-slate-400 hover:text-red-600 font-bold transition px-4 py-2 bg-slate-50 hover:bg-red-50 rounded-full"
            >
                <Undo2 size={18}/> Volver
            </button>
            
            <h2 className="text-4xl font-black mb-2 text-slate-800 uppercase italic mt-4">
                Ficha de <span className="text-red-600">{ROLE_NAMES[selectedRole]}</span>
            </h2>
            <p className="text-slate-400 mb-10">Por favor, introduce los datos para actualizar tu perfil en la red de Cáritas.</p>

            <div className="space-y-6">
              
              {selectedRole === 'volunteer' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <input placeholder="Nombre completo" className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-red-200" onChange={(e) => setFormData({...formData, nombre: e.target.value})} />
                    <input type="number" placeholder="Edad" className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-red-200" onChange={(e) => setFormData({...formData, edad: e.target.value})} />
                  </div>
                  <input placeholder="Ciudad (Tarragona, Reus...)" className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-red-200" onChange={(e) => setFormData({...formData, ciudad: e.target.value})} />
                  <textarea placeholder="Descripción de tus habilidades (Idiomas, conducción, paciencia...)" rows={4} className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-red-200" onChange={(e) => setFormData({...formData, descripcion_habilidades: e.target.value})} />
                </>
              )}

              {selectedRole === 'donor' && (
                <>
                  <input placeholder="Nombre o Razón Social" className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-red-200" onChange={(e) => setFormData({...formData, nombre: e.target.value})} />
                  <div className="grid grid-cols-2 gap-4">
                    <select className="p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-red-200" onChange={(e) => setFormData({...formData, tipo_donante: e.target.value})}>
                        <option value="Particular">Particular</option>
                        <option value="Empresa">Empresa</option>
                    </select>
                    <input placeholder="Ciudad" className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-red-200" onChange={(e) => setFormData({...formData, ciudad: e.target.value})} />
                  </div>
                  <textarea placeholder="Descripción (A qué te dedicas o qué sueles donar)" rows={3} className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-red-200" onChange={(e) => setFormData({...formData, descripcion: e.target.value})} />
                  <input placeholder="Preferencias (Ropa, Alimentos, Dinero...) - Separar por comas" className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-red-200" onChange={(e) => setFormData({...formData, preferencias_donacion: e.target.value})} />
                </>
              )}

              {selectedRole === 'beneficiary' && (
                <>
                  <div className="p-4 bg-amber-50 text-amber-700 rounded-2xl text-sm border border-amber-100 mb-4">
                    <b>Nota:</b> Tu ficha se guardará inicialmente con estado "En Valoración".
                  </div>
                  <textarea placeholder="Resumen de tu situación (Contexto familiar, ingresos...)" rows={4} className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-red-200" onChange={(e) => setFormData({...formData, resumen_situacion: e.target.value})} />
                  <textarea placeholder="Condiciones de vivienda (Alquiler, suministros, espacio...)" rows={3} className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-red-200" onChange={(e) => setFormData({...formData, condiciones_vivienda: e.target.value})} />
                </>
              )}

              <button 
                onClick={saveProfile}
                className="w-full py-5 bg-red-600 text-white rounded-3xl font-black text-xl hover:bg-black transition flex items-center justify-center gap-3 shadow-xl shadow-red-200"
              >
                <Save size={24}/> GUARDAR Y ACTIVAR ROL
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}