"use client";

import React, { useEffect, useState } from 'react';
import { Heart, Package, CalendarDays, ArrowLeft, Loader2, Sparkles, CheckCircle2, Info, Search, Truck, X, ShoppingBag, Check } from 'lucide-react';
import { useRouter } from 'next/navigation';

const API_BASE = "http://localhost:8080";

export default function BeneficiaryPanel() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [benProfile, setBenProfile] = useState<any>(null);
  const [isClient, setIsClient] = useState(false); // Para evitar errores de hidratación

  // Estados de datos
  const [assignedResources, setAssignedResources] = useState<any[]>([]);
  const [recommendedEvents, setRecommendedEvents] = useState<any[]>([]);
  const [fullInventory, setFullInventory] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  
  // Estados para el Modal de Solicitud
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedItemName, setSelectedItemName] = useState("");
  const [isRequesting, setIsRequesting] = useState(false);
  const [isLoadingIA, setIsLoadingIA] = useState(true);

  const [form, setForm] = useState({
      ciudad: '',
      direccion: '',
      codigo_postal: '',
      fecha: '',
      horario: '',
      notas: ''
  });

  useEffect(() => {
    setIsClient(true);
    const storedUser = localStorage.getItem('caritas_user');
    if (storedUser) {
      const parsedUser = JSON.parse(storedUser);
      setUser(parsedUser);
      fetchBeneficiaryData(parsedUser.id_usuario);
      fetchAllInventory();
      fetchProfile(parsedUser.id_usuario);
    } else {
      router.push('/'); 
    }
  }, [router]);

  const fetchProfile = async (userId: string) => {
    try {
        const res = await fetch(`${API_BASE}/profiles/beneficiary/${userId}`);
        if (res.ok) {
            const data = await res.json();
            setBenProfile(data);
            setForm(prev => ({ 
                ...prev, 
                ciudad: data.ciudad || '', 
                codigo_postal: data.codigo_postal || '' 
            }));
        }
    } catch (e) { console.error(e); }
  };

  const fetchBeneficiaryData = async (userId: string) => {
    setIsLoadingIA(true);
    try {
      const resObjs = await fetch(`${API_BASE}/api/recommendations/beneficiary/objects/${userId}`);
      if (resObjs.ok) {
        const data = await resObjs.json();
        setAssignedResources(data.recursos_asignados?.objetos || []);
      }
      const resEvts = await fetch(`${API_BASE}/api/recommendations/beneficiary/events/${userId}`);
      if (resEvts.ok) {
        const data = await resEvts.json();
        setRecommendedEvents(data.recursos_asignados?.eventos || []);
      }
    } catch (error) {
      console.error("Error IA:", error);
    } finally {
      setIsLoadingIA(false);
    }
  };

  const fetchAllInventory = async () => {
      try {
          const res = await fetch(`${API_BASE}/api/inventory`);
          if (res.ok) {
              const data = await res.json();
              setFullInventory(data.items || []);
          }
      } catch (e) { console.error(e); }
  };

  // --- LÓGICA DEL MODAL ---
  const openRequestModal = (itemName: string) => {
      setSelectedItemName(itemName);
      setIsModalOpen(true);
  };

  const closeRequestModal = () => {
      setIsModalOpen(false);
      setSelectedItemName("");
  };

  const handleConfirmRequest = async () => {
    if (!form.direccion || !form.ciudad || !form.codigo_postal) {
        alert("Por favor, completa la dirección, ciudad y código postal.");
        return;
    }

    setIsRequesting(true);
    const payload = {
        titulo: `🚚 ENTREGA URGENTE: ${selectedItemName}`,
        ciudad: form.ciudad,
        codigo_postal: form.codigo_postal,
        fecha: form.fecha || "Lo antes posible",
        horario: form.horario || "Mañana o Tarde",
        plazas_disponibles: 1,
        id_creador: user.id_usuario,
        descripcion_detallada: `MISIÓN SOCIAL: Llevar "${selectedItemName}" al beneficiario (${user.email}). \n📍 Dirección: ${form.direccion} \n📝 Notas: ${form.notas}`
    };

    try {
        const res = await fetch(`${API_BASE}/api/events/create`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            alert("¡Petición enviada! Un voluntario verá el aviso en su panel de misiones.");
            closeRequestModal();
        } else {
            alert("Error al procesar la solicitud.");
        }
    } catch (e) {
        alert("Fallo de conexión.");
    } finally {
        setIsRequesting(false);
    }
  };

  const filteredInventory = fullInventory.filter(item => 
    item.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.categoria?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Evitamos renderizar hasta que estemos en el cliente para no romper la hidratación
  if (!isClient || !user) return null;

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 pb-20" suppressHydrationWarning>
      
      {/* --- MODAL DE SOLICITUD ESTILO FORMULARIO --- */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[150] flex items-center justify-center p-4">
          <div className="bg-white rounded-[2.5rem] p-8 max-w-lg w-full shadow-2xl relative animate-in fade-in zoom-in duration-200 max-h-[95vh] overflow-y-auto">
            <button onClick={closeRequestModal} className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 bg-slate-100 p-2 rounded-full transition">
              <X size={20} />
            </button>
            
            <div className="flex items-center gap-4 mb-6">
                <div className="bg-blue-100 text-blue-600 p-4 rounded-2xl">
                    <Truck size={32}/>
                </div>
                <div>
                    <h3 className="text-2xl font-black text-slate-800 leading-tight">Solicitar Entrega</h3>
                    <p className="text-blue-600 font-bold text-sm uppercase tracking-wide">{selectedItemName}</p>
                </div>
            </div>

            <div className="space-y-4">
                <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl flex gap-3 text-amber-800 text-sm">
                    <Info size={20} className="shrink-0"/>
                    <p className="font-medium italic">Confirma dónde quieres recibir el recurso. Un voluntario se encargará del transporte.</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <input placeholder="Ciudad" value={form.ciudad} onChange={e => setForm({...form, ciudad: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:border-blue-400 focus:ring-4 focus:ring-blue-50 outline-none transition-all font-medium" />
                    <input placeholder="Cód. Postal" value={form.codigo_postal} onChange={e => setForm({...form, codigo_postal: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:border-blue-400 focus:ring-4 focus:ring-blue-50 outline-none transition-all font-medium" />
                </div>
                
                <input placeholder="Dirección completa (Calle, portal, piso...)" value={form.direccion} onChange={e => setForm({...form, direccion: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:border-blue-400 focus:ring-4 focus:ring-blue-50 outline-none transition-all" />

                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                        <label className="text-[10px] uppercase font-bold text-slate-400 ml-2">¿Cuándo?</label>
                        <input type="date" value={form.fecha} onChange={e => setForm({...form, fecha: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:border-blue-400 focus:ring-4 focus:ring-blue-50 outline-none transition-all text-slate-600" />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[10px] uppercase font-bold text-slate-400 ml-2">Horario</label>
                        <input placeholder="Mañanas, tardes..." value={form.horario} onChange={e => setForm({...form, horario: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:border-blue-400 focus:ring-4 focus:ring-blue-50 outline-none transition-all" />
                    </div>
                </div>

                <textarea placeholder="Notas adicionales (Ej: El timbre no funciona, llamadme al móvil...)" value={form.notas} onChange={e => setForm({...form, notas: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:border-blue-400 focus:ring-4 focus:ring-blue-50 outline-none transition-all h-20 resize-none" />
            </div>

            <button onClick={handleConfirmRequest} disabled={isRequesting} className="w-full mt-8 bg-slate-900 text-white py-5 rounded-2xl font-black text-lg hover:bg-blue-600 transition-all flex items-center justify-center gap-3 disabled:opacity-50 shadow-xl">
                {isRequesting ? <Loader2 className="animate-spin" /> : <Check size={24} />} 
                {isRequesting ? "PROCESANDO..." : "SOLICITAR AYUDA"}
            </button>
          </div>
        </div>
      )}

      {/* NAVBAR */}
      <nav className="flex items-center justify-between px-8 py-4 bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => router.push('/')}>
          <div className="bg-red-600 p-1.5 rounded-md text-white"><Heart size={24} fill="currentColor" /></div>
          <span className="text-2xl font-bold text-slate-900 tracking-tight">Cáritas</span>
        </div>
        <div className="text-sm font-medium text-slate-500 bg-slate-100 px-4 py-1.5 rounded-full border border-slate-200">
            👤 {user.email}
        </div>
      </nav>

      <main className="max-w-6xl mx-auto py-12 px-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        
        <button onClick={() => router.push('/')} className="flex items-center gap-2 text-slate-400 hover:text-red-600 mb-8 font-bold transition-colors group">
            <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" /> Volver al Panel
        </button>

        <div className="mb-12">
            <h1 className="text-5xl font-black text-slate-900 tracking-tight mb-4">Mi Ayuda <span className="text-blue-600">Personalizada</span></h1>
            <p className="text-xl text-slate-500 max-w-2xl leading-relaxed flex items-center gap-2 italic">
               <Sparkles className="text-blue-500 shrink-0" size={24}/>
               Recursos seleccionados por IA basándose en tu perfil social.
            </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-16">
            {/* IA: RECURSOS */}
            <div className="bg-white p-8 rounded-[2.5rem] border-2 border-blue-100 shadow-xl flex flex-col h-full overflow-hidden relative">
                <div className="flex items-center gap-3 mb-6 relative z-10">
                    <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center"><Package size={28} /></div>
                    <h2 className="text-2xl font-bold text-slate-800">Sugerencias del Almacén</h2>
                </div>
                {isLoadingIA ? <Loader2 className="animate-spin mx-auto my-10" /> : (
                    <div className="space-y-4 relative z-10">
                        {assignedResources.map((item, idx) => (
                            <div key={idx} className="p-5 bg-blue-50/30 border border-blue-100 rounded-2xl group hover:bg-white hover:shadow-md transition-all">
                                <div className="flex justify-between items-start mb-2">
                                    <span className="text-blue-700 font-bold text-lg">{item.nombre}</span>
                                    <button 
                                        onClick={() => openRequestModal(item.nombre)}
                                        className="bg-blue-600 text-white p-2 px-3 rounded-xl hover:bg-slate-900 transition-colors flex items-center gap-2 text-xs font-bold shadow-sm"
                                    >
                                        <Truck size={14}/> Solicitar Envío
                                    </button>
                                </div>
                                <p className="text-slate-500 text-sm italic leading-relaxed">"{item.justification}"</p>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* IA: SERVICIOS */}
            <div className="bg-white p-8 rounded-[2.5rem] border-2 border-red-50 shadow-xl flex flex-col h-full relative overflow-hidden">
                <div className="flex items-center gap-3 mb-6 relative z-10">
                    <div className="w-12 h-12 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center"><CalendarDays size={28} /></div>
                    <h2 className="text-2xl font-bold text-slate-800">Servicios Sugeridos</h2>
                </div>
                {isLoadingIA ? <Loader2 className="animate-spin mx-auto my-10" /> : (
                    <div className="space-y-4 relative z-10">
                        {recommendedEvents.map((evt, idx) => (
                            <div key={idx} className="p-5 bg-red-50/30 border border-red-100 rounded-2xl">
                                <span className="text-red-700 font-bold text-lg block mb-1">{evt.titulo}</span>
                                <p className="text-slate-500 text-sm leading-relaxed italic">"{evt.justification}"</p>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>

        {/* CATÁLOGO COMPLETO */}
        <section className="bg-slate-900 rounded-[3.5rem] p-10 text-white shadow-2xl border border-white/5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 mb-12">
                <div>
                    <h2 className="text-4xl font-black mb-3 flex items-center gap-4">
                        <ShoppingBag className="text-blue-400" size={36} /> Catálogo de Existencias
                    </h2>
                    <p className="text-slate-400 text-lg">Busca cualquier objeto de nuestro inventario y te lo enviamos.</p>
                </div>
                
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-500" size={24} />
                    <input 
                        type="text"
                        placeholder="¿Qué necesitas? (ropa, muebles, leche...)"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-5 pl-14 pr-6 outline-none focus:ring-2 focus:ring-blue-400 transition-all text-white text-lg placeholder:text-slate-500"
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                {filteredInventory.length === 0 ? (
                    <p className="col-span-full text-center py-20 text-slate-500 italic text-xl border border-dashed border-white/10 rounded-[2rem]">No hemos encontrado resultados...</p>
                ) : (
                    filteredInventory.map((item, idx) => (
                        <div key={idx} className="bg-white/5 border border-white/10 p-8 rounded-[2.5rem] hover:bg-white/10 transition-all flex flex-col justify-between group">
                            <div>
                                <div className="flex justify-between items-start mb-6">
                                    <span className="text-xs font-black text-blue-400 bg-blue-400/10 px-4 py-1.5 rounded-full uppercase tracking-[0.15em]">
                                        {item.categoria || 'General'}
                                    </span>
                                    <span className="text-xs text-slate-500 font-bold bg-white/5 px-3 py-1 rounded-md">Disp: {item.stock || 1}</span>
                                </div>
                                <h3 className="text-2xl font-bold mb-3 group-hover:text-blue-400 transition-colors leading-tight">{item.nombre}</h3>
                                <p className="text-slate-400 text-sm mb-8 line-clamp-3 leading-relaxed">{item.descripcion || "Recurso verificado por nuestro equipo de almacén, disponible para su entrega inmediata."}</p>
                            </div>
                            <button 
                                onClick={() => openRequestModal(item.nombre)}
                                className="w-full py-4 bg-white text-slate-900 rounded-2xl font-black flex items-center justify-center gap-3 hover:bg-blue-400 hover:text-white transition-all transform active:scale-95"
                            >
                                <Truck size={20} /> LO NECESITO
                            </button>
                        </div>
                    ))
                )}
            </div>
        </section>
      </main>
    </div>
  );
}