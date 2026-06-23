"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Truck } from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import { useBeneficiaryData } from "@/hooks/useBeneficiaryData";
import { createEvent } from "@/lib/api/events";

import { Navbar, UserPill } from "@/components/ui/Navbar";
import { BackLink } from "@/components/ui/BackLink";
import { Modal } from "@/components/ui/Modal";
import { PickupForm, type PickupFormState } from "@/components/PickupForm";
import { ResourcePanels } from "@/components/beneficiary/ResourcePanels";
import { InventoryGrid } from "@/components/beneficiary/InventoryGrid";

const EMPTY_FORM: PickupFormState = {
  ciudad: "",
  direccion: "",
  codigo_postal: "",
  fecha: "",
  horario: "",
  notas: "",
};

export default function BeneficiaryPanel() {
  const router = useRouter();
  const { user } = useAuth({ redirectIfMissing: true });
  const { profile, assignedResources, recommendedEvents, inventory, isLoadingIA } =
    useBeneficiaryData(user?.id_usuario);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedItemName, setSelectedItemName] = useState("");
  const [isRequesting, setIsRequesting] = useState(false);
  const [form, setForm] = useState<PickupFormState>(EMPTY_FORM);

  // Autocompletar ciudad / código postal desde la ficha del beneficiario.
  useEffect(() => {
    if (profile) {
      setForm((prev) => ({
        ...prev,
        ciudad: profile.ciudad ?? prev.ciudad,
        codigo_postal: profile.codigo_postal ?? prev.codigo_postal,
      }));
    }
  }, [profile]);

  const openRequestModal = (itemName: string) => {
    setSelectedItemName(itemName);
    setIsModalOpen(true);
  };

  const closeRequestModal = () => {
    setIsModalOpen(false);
    setSelectedItemName("");
  };

  const handleConfirmRequest = async () => {
    if (!user) return;
    if (!form.direccion || !form.ciudad || !form.codigo_postal) {
      alert("Por favor, completa la dirección, ciudad y código postal.");
      return;
    }
    setIsRequesting(true);
    try {
      await createEvent({
        titulo: `🚚 ENTREGA URGENTE: ${selectedItemName}`,
        ciudad: form.ciudad,
        codigo_postal: form.codigo_postal,
        fecha: form.fecha || "Lo antes posible",
        horario: form.horario || "Mañana o Tarde",
        plazas_disponibles: 1,
        id_creador: user.id_usuario,
        descripcion_detallada: `MISIÓN SOCIAL: Llevar "${selectedItemName}" al beneficiario (${user.email}). \n📍 Dirección: ${form.direccion} \n📝 Notas: ${form.notas}`,
      });
      alert("¡Petición enviada! Un voluntario verá el aviso en su panel de misiones.");
      closeRequestModal();
    } catch (e) {
      console.error(e);
      alert("Error al procesar la solicitud.");
    } finally {
      setIsRequesting(false);
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 pb-20">
      <Modal open={isModalOpen} onClose={closeRequestModal} zIndex={150} className="rounded-[2.5rem]">
        <div className="flex items-center gap-4 mb-6">
          <div className="bg-blue-100 text-blue-600 p-4 rounded-2xl">
            <Truck size={32} />
          </div>
          <div>
            <h3 className="text-2xl font-black text-slate-800 leading-tight">Solicitar Entrega</h3>
            <p className="text-blue-600 font-bold text-sm uppercase tracking-wide">{selectedItemName}</p>
          </div>
        </div>
        <PickupForm
          accent="blue"
          infoVariant="info"
          infoText="Confirma dónde quieres recibir el recurso. Un voluntario se encargará del transporte."
          value={form}
          onChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
          withFieldLabels
          submitLabel="SOLICITAR AYUDA"
          submittingLabel="PROCESANDO..."
          isSubmitting={isRequesting}
          onSubmit={handleConfirmRequest}
        />
      </Modal>

      <Navbar onLogoClick={() => router.push("/")} right={<UserPill email={user.email} />} />

      <main className="max-w-6xl mx-auto py-12 px-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <BackLink onClick={() => router.push("/")} label="Volver al Panel" className="mb-8" />

        <div className="mb-12">
          <h1 className="text-5xl font-black text-slate-900 tracking-tight mb-4">
            Mi Ayuda <span className="text-blue-600">Personalizada</span>
          </h1>
          <p className="text-xl text-slate-500 max-w-2xl leading-relaxed flex items-center gap-2 italic">
            <Sparkles className="text-blue-500 shrink-0" size={24} />
            Recursos seleccionados por IA basándose en tu perfil social.
          </p>
        </div>

        <ResourcePanels
          resources={assignedResources}
          events={recommendedEvents}
          isLoading={isLoadingIA}
          onRequest={openRequestModal}
        />

        <InventoryGrid items={inventory} onRequest={openRequestModal} />
      </main>
    </div>
  );
}
