"use client";

import React, { useEffect, useState } from 'react';
import { Heart, ArrowLeft, Loader2, PackageOpen, Truck, Check, AlertCircle, X, Package } from 'lucide-react';

const API_BASE = "http://localhost:8080";

// --- COMPONENTE DE TRACKING VISUAL ---
const TrackingPipeline = ({ estado }: { estado: string }) => {
  const step = estado === 'Pendiente' ? 1 : (estado === 'En Camino' ? 2 : 3);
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

export default function DonorPanel() {
  const [user, setUser] = useState<any>(null);
  const [donorData, setDonorData] = useState<any>(null);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [myDonations, setMyDonations] = useState<any[]>([]); // 👈 ESTADO PARA LAS DONACIONES
  const [isLoading, setIsLoading] = useState(true);

  // Estados para el Modal (Sirve tanto para recogida general como para campaña específica)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState<any>(null);
  const [isCreating, setIsCreating] = useState(false);

  const [form, setForm] = useState({
      tipo_producto: '',
      cantidad: '',
      ciudad: '',
      direccion: '',
      codigo_postal: '', 
      fecha: '',
      horario: '',
      notas: ''
  });

  useEffect(() => {
    const storedUser = localStorage.getItem('caritas_user');
    if (storedUser) {
      const parsedUser = JSON.parse(storedUser);
      setUser(parsedUser);
      fetchInitialData(parsedUser.id_usuario);
      fetchUserActivity(parsedUser.id_usuario); // 👈 CARGAMOS EL TRACKING AL INICIO
    } else {
      window.location.href = '/'; 
    }
  }, []);

  const fetchInitialData = async (userId: string) => {
    try {
      // 1. Perfil del donante
      const profileRes = await fetch(`${API_BASE}/profiles/donor/${userId}`);
      if (profileRes.ok) {
          const profileData = await profileRes.json();
          if (profileData.ciudad) {
              setDonorData(profileData);
              // Autocompletamos ciudad y código postal si existen en el perfil
              setForm(prev => ({ 
                ...prev, 
                ciudad: profileData.ciudad,
                codigo_postal: profileData.codigo_postal || '' 
              }));
          }
      }

      // 2. Recomendaciones IA
      const recRes = await fetch(`${API_BASE}/api/recommendations/donor/${userId}`);
      if (recRes.ok) {
        const recData = await recRes.json();
        if (recData.campanas) setCampaigns(recData.campanas);
      }
    } catch (error) {
      console.error("Error inicializando:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // 👈 NUEVA FUNCIÓN PARA TRAER LAS DONACIONES DEL USUARIO
  const fetchUserActivity = async (userId: string) => {
    try {
        const res = await fetch(`${API_BASE}/api/user/activity/${userId}`);
        if (res.ok) {
            const data = await res.json();
            setMyDonations(data.donaciones || []);
        }
    } catch (e) { console.error(e); }
  };

  const openModal = (campaign: any = null) => {
      setSelectedCampaign(campaign);
      setIsModalOpen(true);
  };

  const closeModal = () => {
      setIsModalOpen(false);
      setSelectedCampaign(null);
      // Limpiamos los campos sensibles pero mantenemos la ubicación para comodidad
      setForm(prev => ({ 
        ...prev, 
        tipo_producto: '', 
        cantidad: '', 
        direccion: '', 
        fecha: '', 
        horario: '', 
        notas: '' 
      }));
  };

  // --- FUNCIÓN MAESTRA: CREAR EVENTO DE RECOGIDA ---
  const handleCreateDonationEvent = async () => {
      if (!form.tipo_producto || !form.direccion || !form.ciudad || !form.codigo_postal) {
          alert("Por favor, rellena los campos obligatorios (Producto, Dirección, Ciudad y Código Postal).");
          return;
      }

      setIsCreating(true);

      const tituloEvento = selectedCampaign 
        ? `📦 RECOGIDA: ${selectedCampaign.titulo}`
        : `📦 RECOGIDA: Donación de ${form.tipo_producto}`;

      const payload = {
          titulo: tituloEvento,
          ciudad: form.ciudad,
          codigo_postal: form.codigo_postal, 
          fecha: form.fecha || "A convenir",
          horario: form.horario || "Todo el día",
          plazas_disponibles: 1,
          id_creador: user.id_usuario, // VITAL PARA QUE APAREZCA EN EL TRACKING
          descripcion_detallada: `EL DONANTE OFRECE: ${form.cantidad} de ${form.tipo_producto}.\n📍 DIRECCIÓN: ${form.direccion}\n📝 NOTAS: ${form.notas}\n\n(Campaña: ${selectedCampaign ? selectedCampaign.titulo : 'General'})`
      };

      try {
          const res = await fetch(`${API_BASE}/api/events/create`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
          });

          if (res.ok) {
              alert("¡Solicitud enviada! Aparecerá en tu seguimiento inmediatamente.");
              closeModal();
              fetchUserActivity(user.id_usuario); // 👈 RECARGAMOS LA LISTA AL INSTANTE
          } else {
              const errorData = await res.json();
              alert(`Error: ${errorData.detail || "No se pudo crear la misión"}`);
          }
      } catch (error) {
          alert("Error de conexión con el servidor.");
      } finally {
          setIsCreating(false);
      }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 pb-20">
      
      {/* --- MODAL UNIFICADO --- */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[150] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl relative animate-in fade-in zoom-in duration-200 max-h-[95vh] overflow-y-auto">
            <button onClick={closeModal} className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 bg-slate-100 p-2 rounded-full transition">
              <X size={20} />
            </button>
            
            <div className="flex items-center gap-3 mb-6">
                <div className="bg-amber-100 text-amber-600 p-3 rounded-2xl">
                    <Truck size={28}/>
                </div>
                <div>
                    <h3 className="text-2xl font-black text-slate-800">Detalles de la Entrega</h3>
                    {selectedCampaign && <p className="text-amber-600 font-bold text-sm uppercase tracking-wider">{selectedCampaign.titulo}</p>}
                </div>
            </div>

            <div className="space-y-4">
                <div className="p-4 bg-blue-50 border border-blue-100 rounded-2xl flex gap-3 text-blue-800 text-sm italic">
                    <AlertCircle size={20} className="shrink-0"/>
                    Al confirmar, un voluntario verá tu aviso para pasar a recoger el bulto.
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <input placeholder="¿Qué donas?" value={form.tipo_producto} onChange={e => setForm({...form, tipo_producto: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:border-amber-400 focus:ring-4 focus:ring-amber-50 outline-none transition-all font-medium" />
                    <input placeholder="Cantidad (ej: 2 bolsas)" value={form.cantidad} onChange={e => setForm({...form, cantidad: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:border-amber-400 focus:ring-4 focus:ring-amber-50 outline-none transition-all" />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                    <input placeholder="Ciudad (ej: Reus)" value={form.ciudad} onChange={e => setForm({...form, ciudad: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:border-amber-400 focus:ring-4 focus:ring-amber-50 outline-none transition-all" />
                    <input placeholder="Código Postal" value={form.codigo_postal} onChange={e => setForm({...form, codigo_postal: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:border-amber-400 focus:ring-4 focus:ring-amber-50 outline-none transition-all" />
                </div>

                <input placeholder="Dirección completa de recogida" value={form.direccion} onChange={e => setForm({...form, direccion: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:border-amber-400 focus:ring-4 focus:ring-amber-50 outline-none transition-all" />

                <div className="grid grid-cols-2 gap-4">
                    <input type="date" value={form.fecha} onChange={e => setForm({...form, fecha: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:border-amber-400 focus:ring-4 focus:ring-amber-50 outline-none transition-all text-slate-600" />
                    <input placeholder="Horario preferido" value={form.horario} onChange={e => setForm({...form, horario: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:border-amber-400 focus:ring-4 focus:ring-amber-50 outline-none transition-all" />
                </div>

                <textarea placeholder="Notas (portal, código, teléfono...)" value={form.notas} onChange={e => setForm({...form, notas: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:border-amber-400 focus:ring-4 focus:ring-amber-50 outline-none transition-all h-20 resize-none" />
            </div>

            <button onClick={handleCreateDonationEvent} disabled={isCreating} className="w-full mt-6 bg-slate-900 text-white py-4 rounded-2xl font-bold text-lg hover:bg-amber-500 transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-xl">
                {isCreating ? <Loader2 className="animate-spin" /> : <Check />} Confirmar y Crear Misión
            </button>
          </div>
        </div>
      )}

      {/* NAVBAR */}
      <nav className="flex items-center justify-between px-8 py-4 bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => window.location.href = '/'}>
          <div className="bg-red-600 p-1.5 rounded-md text-white"><Heart size={24} fill="currentColor"/></div>
          <span className="text-2xl font-bold text-slate-900 tracking-tight">Cáritas</span>
        </div>
        <div className="text-sm font-medium text-slate-500 bg-slate-100 px-4 py-1.5 rounded-full border">👤 {user.email}</div>
      </nav>

      <main className="max-w-6xl mx-auto py-12 px-8">
        <button onClick={() => window.location.href = '/'} className="flex items-center gap-2 text-slate-400 hover:text-amber-600 mb-8 font-bold transition-colors"><ArrowLeft size={20} /> Volver al Menú</button>

        <div className="flex justify-between items-end mb-12">
            <div>
                <h1 className="text-5xl font-black text-slate-900 tracking-tight mb-4">Panel del <span className="text-amber-500">Donante</span></h1>
                <p className="text-xl text-slate-500 max-w-2xl leading-relaxed">Tu solidaridad genera impacto inmediato. Mira cómo puedes ayudar hoy.</p>
            </div>
            <button onClick={() => openModal()} className="bg-amber-500 text-white px-8 py-4 rounded-full font-bold hover:bg-amber-600 transition flex items-center gap-3 shadow-lg shadow-amber-200 text-lg">
                <Truck size={24} /> Solicitar Recogida
            </button>
        </div>

        {/* --- 📦 SEGUIMIENTO DE MIS DONACIONES EN EL PANEL --- */}
        <section className="mb-16">
            <div className="flex items-center gap-3 mb-6">
                <div className="bg-amber-100 text-amber-600 p-2 rounded-xl"><Package size={24}/></div>
                <h2 className="text-2xl font-bold text-slate-800">Seguimiento de mis paquetes</h2>
            </div>
            
            {myDonations.length === 0 ? (
                <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm text-center py-12">
                    <div className="bg-slate-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-3"><Truck className="text-slate-300" size={28}/></div>
                    <p className="text-slate-400 font-medium text-lg">No tienes recogidas en curso.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {myDonations.map((item, idx) => (
                        <div key={idx} className="bg-white p-6 rounded-[1.5rem] border border-slate-200 shadow-sm flex flex-col group hover:border-amber-300 hover:shadow-lg transition-all">
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <span className="font-bold text-slate-800 text-lg block leading-tight mb-1 line-clamp-2 group-hover:text-amber-600 transition-colors">{item.titulo}</span>
                                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">{item.fecha}</span>
                                </div>
                            </div>
                            <div className="mt-auto">
                                <TrackingPipeline estado={item.estado} />
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </section>

        {/* --- TUTORIAL --- */}
        <section className="mb-16">
            <h2 className="text-2xl font-bold mb-6 text-slate-800 flex items-center gap-2"><PackageOpen className="text-amber-500" /> Tutorial de Donación</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-medium">
                <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden group hover:border-amber-400 transition-all">
                    <div className="absolute -right-4 -top-4 text-9xl font-black text-slate-50 group-hover:text-amber-50 transition-colors">1</div>
                    <h3 className="text-xl font-bold text-slate-800 mb-2 relative z-10">Limpia y Clasifica</h3>
                    <p className="text-slate-500 relative z-10">Revisa que los alimentos no estén caducados y la ropa esté en buen estado.</p>
                </div>
                <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden group hover:border-amber-400 transition-all">
                    <div className="absolute -right-4 -top-4 text-9xl font-black text-slate-50 group-hover:text-amber-50 transition-colors">2</div>
                    <h3 className="text-xl font-bold text-slate-800 mb-2 relative z-10">Crea la Solicitud</h3>
                    <p className="text-slate-500 relative z-10">Usa los botones de "Contribuir" para avisar a los voluntarios de qué vas a donar.</p>
                </div>
                <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden group hover:border-amber-400 transition-all">
                    <div className="absolute -right-4 -top-4 text-9xl font-black text-slate-50 group-hover:text-amber-50 transition-colors">3</div>
                    <h3 className="text-xl font-bold text-slate-800 mb-2 relative z-10">Entrega el Bulto</h3>
                    <p className="text-slate-500 relative z-10">Un voluntario pasará por tu casa o puedes llevarlo tú mismo a la sede.</p>
                </div>
            </div>
        </section>

        {/* --- CAMPAÑAS --- */}
        <section>
            <div className="flex items-center gap-3 mb-6">
                <div className="bg-red-100 text-red-600 p-2 rounded-xl"><Heart size={24} fill="currentColor"/></div>
                <h2 className="text-2xl font-bold text-slate-800">Campañas que te necesitan</h2>
            </div>
            
            <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm min-h-[300px]">
                {isLoading ? (
                  <div className="flex flex-col items-center justify-center py-12 text-slate-400 gap-3">
                    <Loader2 className="animate-spin text-amber-500" size={32}/>
                    <p className="text-sm font-medium">Buscando las mejores campañas...</p>
                  </div>
                ) : campaigns.length === 0 ? (
                  <p className="text-center text-slate-400 italic">No hay campañas activas en este momento.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {campaigns.map((camp, index) => (
                        <div key={index} className="flex flex-col p-6 border border-slate-100 bg-slate-50 rounded-2xl hover:border-amber-300 transition-all">
                          <div className="flex justify-between items-start mb-4">
                            <span className="text-slate-800 font-bold text-xl">{camp.titulo}</span>
                            <div className="text-xs font-bold bg-green-100 text-green-700 px-3 py-1 rounded-full border border-green-200">
                              {camp.match_percentage}% Perfil
                            </div>
                          </div>
                          <p className="text-slate-600 text-sm leading-relaxed mb-6 italic">"{camp.justification}"</p>
                          <button 
                            onClick={() => openModal(camp)}
                            className="w-full bg-white border-2 border-slate-200 text-slate-700 py-3 rounded-xl font-bold hover:bg-amber-500 hover:text-white hover:border-amber-500 transition-all shadow-sm"
                          >
                              Contribuir a esta campaña
                          </button>
                        </div>
                      ))}
                  </div>
                )}
            </div>
        </section>
      </main>
    </div>
  );
}