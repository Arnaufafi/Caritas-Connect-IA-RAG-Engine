"use client";

import React, { useEffect, useState } from 'react';
import { Heart, Package, CalendarDays, ArrowLeft, Loader2, Sparkles, CheckCircle2, Info } from 'lucide-react';
import { useRouter } from 'next/navigation';

const API_BASE = "http://localhost:8080";

export default function BeneficiaryPanel() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [assignedResources, setAssignedResources] = useState<any[]>([]);
  const [recommendedEvents, setRecommendedEvents] = useState<any[]>([]);
  const [isLoadingIA, setIsLoadingIA] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem('caritas_user');
    if (storedUser) {
      const parsedUser = JSON.parse(storedUser);
      setUser(parsedUser);
      fetchBeneficiaryData(parsedUser.id_usuario);
    } else {
      router.push('/'); 
    }
  }, []);

  const fetchBeneficiaryData = async (userId: string) => {
    setIsLoadingIA(true);
    try {
      // 1. Llamada a la IA para Objetos/Alimentos
      const resObjs = await fetch(`${API_BASE}/api/recommendations/beneficiary/objects/${userId}`);
      if (resObjs.ok) {
        const data = await resObjs.json();
        setAssignedResources(data.recursos_asignados?.objetos || []);
      }

      // 2. Llamada a la IA para Eventos/Servicios
      const resEvts = await fetch(`${API_BASE}/api/recommendations/beneficiary/events/${userId}`);
      if (resEvts.ok) {
        const data = await resEvts.json();
        setRecommendedEvents(data.recursos_asignados?.eventos || []);
      }
    } catch (error) {
      console.error("Error cargando IA de beneficiario:", error);
    } finally {
      setIsLoadingIA(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-4">
        <Loader2 className="animate-spin text-blue-600" size={48} />
        <p className="text-slate-500 font-medium">Verificando sesión...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      
      {/* NAVBAR */}
      <nav className="flex items-center justify-between px-8 py-4 bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => router.push('/')}>
          <div className="bg-red-600 p-1.5 rounded-md text-white">
             <Heart size={24} fill="currentColor" />
          </div>
          <span className="text-2xl font-bold text-slate-900 tracking-tight">Cáritas</span>
        </div>
        <div className="text-sm font-medium text-slate-500 bg-slate-100 px-4 py-1.5 rounded-full border border-slate-200">
            👤 {user.email}
        </div>
      </nav>

      <main className="max-w-6xl mx-auto py-12 px-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        
        {/* BOTÓN VOLVER (Corregido para no perder sesión) */}
        <button 
            onClick={() => router.push('/')} 
            className="flex items-center gap-2 text-slate-400 hover:text-red-600 mb-8 font-bold transition-colors group"
        >
            <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" /> Volver al Panel de Control
        </button>

        <div className="mb-12">
            <h1 className="text-5xl font-black text-slate-900 tracking-tight mb-4">
                Mi Ayuda <span className="text-blue-600">Personalizada</span>
            </h1>
            <p className="text-xl text-slate-500 max-w-2xl leading-relaxed flex items-center gap-2">
               <Sparkles className="text-blue-500 shrink-0" size={24}/>
               Nuestra IA ha analizado tu situación para asignarte los recursos más urgentes de nuestro almacén.
            </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            
            {/* SECCIÓN 1: RECURSOS FÍSICOS */}
            <div className="bg-white p-8 rounded-[2rem] border border-slate-200 shadow-sm flex flex-col h-full">
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center">
                            <Package size={28} />
                        </div>
                        <h2 className="text-2xl font-bold text-slate-800">Recursos de Almacén</h2>
                    </div>
                </div>

                {isLoadingIA ? (
                    <div className="flex-1 flex flex-col items-center justify-center py-10 text-slate-400">
                        <Loader2 className="animate-spin mb-2" />
                        <p className="text-sm">Asignando objetos...</p>
                    </div>
                ) : assignedResources.length === 0 ? (
                    <p className="text-slate-400 italic py-10 text-center bg-slate-50 rounded-2xl border border-dashed">No hay recursos asignados todavía.</p>
                ) : (
                    <div className="space-y-4">
                        {assignedResources.map((item, idx) => (
                            <div key={idx} className="p-5 bg-blue-50/50 border border-blue-100 rounded-2xl">
                                <div className="flex items-center gap-2 text-blue-700 font-bold mb-1">
                                    <CheckCircle2 size={16}/> {item.nombre}
                                </div>
                                <p className="text-slate-600 text-sm italic leading-relaxed">"{item.justification}"</p>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* SECCIÓN 2: SERVICIOS Y TALLERES */}
            <div className="bg-white p-8 rounded-[2rem] border border-slate-200 shadow-sm flex flex-col h-full">
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center">
                            <CalendarDays size={28} />
                        </div>
                        <h2 className="text-2xl font-bold text-slate-800">Servicios Sugeridos</h2>
                    </div>
                </div>

                {isLoadingIA ? (
                    <div className="flex-1 flex flex-col items-center justify-center py-10 text-slate-400">
                        <Loader2 className="animate-spin mb-2" />
                        <p className="text-sm">Analizando talleres...</p>
                    </div>
                ) : recommendedEvents.length === 0 ? (
                    <p className="text-slate-400 italic py-10 text-center bg-slate-50 rounded-2xl border border-dashed">Sin recomendaciones hoy.</p>
                ) : (
                    <div className="space-y-4">
                        {recommendedEvents.map((evt, idx) => (
                            <div key={idx} className="p-5 bg-red-50/50 border border-red-100 rounded-2xl">
                                <div className="flex items-center gap-2 text-red-700 font-bold mb-1">
                                    <Info size={16}/> {evt.titulo}
                                </div>
                                <p className="text-slate-600 text-sm leading-relaxed italic">"{evt.justification}"</p>
                            </div>
                        ))}
                    </div>
                )}
            </div>

        </div>

        <div className="mt-12 p-6 bg-slate-900 rounded-3xl text-white flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4">
                <div className="bg-white/10 p-3 rounded-2xl">
                    <Heart className="text-red-500" fill="currentColor"/>
                </div>
                <div>
                    <h3 className="text-xl font-bold">¿Necesitas ayuda urgente?</h3>
                    <p className="text-slate-400 text-sm">Ponte en contacto con tu trabajador social de referencia.</p>
                </div>
            </div>
            <button className="px-8 py-4 bg-white text-slate-900 rounded-2xl font-bold hover:bg-red-600 hover:text-white transition-all">
                Contactar ahora
            </button>
        </div>
      </main>
    </div>
  );
}