"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Truck } from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import { useDonorData } from "@/hooks/useDonorData";
import { useUserActivity } from "@/hooks/useUserActivity";
import { createEvent } from "@/lib/api/events";
import type { Campaign } from "@/lib/types";

import { Navbar, UserPill } from "@/components/ui/Navbar";
import { BackLink } from "@/components/ui/BackLink";
import { Modal } from "@/components/ui/Modal";
import { PickupForm, type PickupFormState } from "@/components/PickupForm";
import { DonationTrackingGrid } from "@/components/donor/DonationTrackingGrid";
import { DonationTutorial } from "@/components/donor/DonationTutorial";
import { CampaignsSection } from "@/components/donor/CampaignsSection";

const EMPTY_FORM: PickupFormState = {
  tipo_producto: "",
  cantidad: "",
  ciudad: "",
  direccion: "",
  codigo_postal: "",
  fecha: "",
  horario: "",
  notas: "",
};

export default function DonorPanel() {
  const router = useRouter();
  const { user } = useAuth({ redirectIfMissing: true });
  const { donorData, campaigns, isLoading } = useDonorData(user?.id_usuario);
  const { activity, refresh } = useUserActivity(user?.id_usuario);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [form, setForm] = useState<PickupFormState>(EMPTY_FORM);

  // Autocompletar ciudad / código postal desde el perfil del donante.
  useEffect(() => {
    if (donorData) {
      setForm((prev) => ({
        ...prev,
        ciudad: donorData.ciudad ?? prev.ciudad,
        codigo_postal: donorData.codigo_postal ?? prev.codigo_postal,
      }));
    }
  }, [donorData]);

  const openModal = (campaign: Campaign | null = null) => {
    setSelectedCampaign(campaign);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedCampaign(null);
    setForm((prev) => ({
      ...prev,
      tipo_producto: "",
      cantidad: "",
      direccion: "",
      fecha: "",
      horario: "",
      notas: "",
    }));
  };

  const handleCreateDonationEvent = async () => {
    if (!user) return;
    if (!form.tipo_producto || !form.direccion || !form.ciudad || !form.codigo_postal) {
      alert(
        "Por favor, rellena los campos obligatorios (Producto, Dirección, Ciudad y Código Postal).",
      );
      return;
    }
    setIsCreating(true);
    const titulo = selectedCampaign
      ? `📦 RECOGIDA: ${selectedCampaign.titulo}`
      : `📦 RECOGIDA: Donación de ${form.tipo_producto}`;
    try {
      await createEvent({
        titulo,
        ciudad: form.ciudad,
        codigo_postal: form.codigo_postal,
        fecha: form.fecha || "A convenir",
        horario: form.horario || "Todo el día",
        plazas_disponibles: 1,
        id_creador: user.id_usuario,
        descripcion_detallada: `EL DONANTE OFRECE: ${form.cantidad} de ${form.tipo_producto}.\n📍 DIRECCIÓN: ${form.direccion}\n📝 NOTAS: ${form.notas}\n\n(Campaña: ${selectedCampaign ? selectedCampaign.titulo : "General"})`,
      });
      alert("¡Solicitud enviada! Aparecerá en tu seguimiento inmediatamente.");
      closeModal();
      refresh();
    } catch (e) {
      console.error(e);
      alert("Error de conexión con el servidor.");
    } finally {
      setIsCreating(false);
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 pb-20">
      <Modal open={isModalOpen} onClose={closeModal} zIndex={150}>
        <div className="flex items-center gap-3 mb-6">
          <div className="bg-amber-100 text-amber-600 p-3 rounded-2xl">
            <Truck size={28} />
          </div>
          <div>
            <h3 className="text-2xl font-black text-slate-800">Detalles de la Entrega</h3>
            {selectedCampaign && (
              <p className="text-amber-600 font-bold text-sm uppercase tracking-wider">
                {selectedCampaign.titulo}
              </p>
            )}
          </div>
        </div>
        <PickupForm
          accent="amber"
          infoVariant="alert"
          infoText="Al confirmar, un voluntario verá tu aviso para pasar a recoger el bulto."
          value={form}
          onChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
          showProductFields
          submitLabel="Confirmar y Crear Misión"
          isSubmitting={isCreating}
          onSubmit={handleCreateDonationEvent}
        />
      </Modal>

      <Navbar onLogoClick={() => router.push("/")} right={<UserPill email={user.email} />} />

      <main className="max-w-6xl mx-auto py-12 px-8">
        <BackLink onClick={() => router.push("/")} label="Volver al Menú" className="mb-8" />

        <div className="flex justify-between items-end mb-12">
          <div>
            <h1 className="text-5xl font-black text-slate-900 tracking-tight mb-4">
              Panel del <span className="text-amber-500">Donante</span>
            </h1>
            <p className="text-xl text-slate-500 max-w-2xl leading-relaxed">
              Tu solidaridad genera impacto inmediato. Mira cómo puedes ayudar hoy.
            </p>
          </div>
          <button
            onClick={() => openModal()}
            className="bg-amber-500 text-white px-8 py-4 rounded-full font-bold hover:bg-amber-600 transition flex items-center gap-3 shadow-lg shadow-amber-200 text-lg"
          >
            <Truck size={24} /> Solicitar Recogida
          </button>
        </div>

        <DonationTrackingGrid items={activity.donaciones} />
        <DonationTutorial />
        <CampaignsSection campaigns={campaigns} isLoading={isLoading} onContribute={openModal} />
      </main>
    </div>
  );
}
