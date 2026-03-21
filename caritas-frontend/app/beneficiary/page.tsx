"use client";

import React, { useEffect, useState } from 'react';
import { Heart, Package, CalendarDays, ArrowLeft, Loader2, Sparkles } from 'lucide-react';

export default function BeneficiaryPanel() {
  const [user, setUser] = useState<any>(null);

  // Verificamos si el usuario está logueado al entrar
  useEffect(() => {
    const storedUser = localStorage.getItem('caritas_user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    } else {
      window.location.href = '/'; 
    }
  }, []);

  // Pantalla de carga mientras lee el localStorage
  if (!user) {
      return (
          <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-4">
              <Loader2 className="animate-spin text-blue-600" size={48} />
              <p className="text-slate-500 font-medium">Cargando tu panel...</p>
          </div>
      );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      
      {/* NAVBAR */}
      <nav className="flex items-center justify-between px-8 py-4 bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => window.location.href = '/'}>
          <div className="bg-red-600 p-1.5 rounded-md">
             <Heart className="text-white" size={24} fill="currentColor" />
          </div>
          <span className="text-2xl font-bold text-slate-900 tracking-tight">Cáritas</span>
        </div>
        
        <div className="flex items-center gap-6">
          <span className="text-sm font-medium text-slate-500 bg-slate-100 px-4 py-1.5 rounded-full border border-slate-200">
              👤 {user.email}
          </span>
        </div>
      </nav>

      {/* CONTENIDO PRINCIPAL */}
      <main className="max-w-6xl mx-auto py-12 px-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        
        {/* BOTÓN VOLVER */}
        <button 
            onClick={() => window.location.href = '/'} 
            className="flex items-center gap-2 text-slate-400 hover:text-blue-600 mb-8 font-bold transition-colors"
        >
            <ArrowLeft size={20} /> Volver al Menú Principal
        </button>

        <div className="mb-12">
            <h1 className="text-5xl font-black text-slate-900 tracking-tight mb-4">
                Panel del <span className="text-blue-600">Beneficiario</span>
            </h1>
            <p className="text-xl text-slate-500 max-w-2xl leading-relaxed">
                Estamos preparando esta sección con Inteligencia Artificial. Muy pronto tu trabajador social te asignará recursos y talleres de forma automática basándose en tu ficha.
            </p>
        </div>

        {/* TARJETAS MOCK (EN CONSTRUCCIÓN) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative">
            
            {/* Overlay de En Construcción */}
            <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
                <div className="bg-slate-900/80 backdrop-blur-md text-white px-8 py-4 rounded-full font-black text-2xl flex items-center gap-3 shadow-2xl rotate-2 border border-white/20">
                    <Sparkles className="text-yellow-400" size={28} /> 
                    Cocinando la IA...
                </div>
            </div>

            <div className="bg-white p-10 rounded-3xl border border-slate-200 shadow-sm opacity-50 grayscale-[50%]">
                <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-6">
                    <Package size={32} />
                </div>
                <h2 className="text-2xl font-bold mb-3 text-slate-800">Recursos Asignados</h2>
                <p className="text-slate-500 leading-relaxed mb-6">
                    Aquí verás la ropa, alimentos, o material de almacén que se ha cruzado con tus necesidades actuales.
                </p>
                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-200 w-1/3 rounded-full"></div>
                </div>
            </div>

            <div className="bg-white p-10 rounded-3xl border border-slate-200 shadow-sm opacity-50 grayscale-[50%]">
                <div className="w-16 h-16 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center mb-6">
                    <CalendarDays size={32} />
                </div>
                <h2 className="text-2xl font-bold mb-3 text-slate-800">Talleres Recomendados</h2>
                <p className="text-slate-500 leading-relaxed mb-6">
                    Invitaciones a cursos de formación, ayuda psicológica o eventos que encajen perfectamente con tu perfil.
                </p>
                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-red-200 w-1/2 rounded-full"></div>
                </div>
            </div>

        </div>
      </main>
    </div>
  );
}