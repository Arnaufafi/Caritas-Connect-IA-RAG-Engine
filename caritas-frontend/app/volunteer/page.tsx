"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import { useVolunteerData } from "@/hooks/useVolunteerData";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import { searchVolunteerEvents } from "@/lib/api/recommendations";
import { subscribeToEvent, createEvent } from "@/lib/api/events";
import { speakText, cancelSpeech } from "@/lib/speech";
import type { EventItem, SearchRecommendation } from "@/lib/types";

import { Navbar, UserPill } from "@/components/ui/Navbar";
import { BackLink } from "@/components/ui/BackLink";
import { EventModal } from "@/components/volunteer/EventModal";
import { CreateEventModal, type NewEventForm } from "@/components/volunteer/CreateEventModal";
import { VoiceModal } from "@/components/volunteer/VoiceModal";
import { SearchBar } from "@/components/volunteer/SearchBar";
import {
  DailyRecommendations,
  AssistantResponse,
} from "@/components/volunteer/RecommendationsPanels";
import { EventsMap } from "@/components/volunteer/EventsMap";
import { AllEventsGrid } from "@/components/volunteer/AllEventsGrid";

const EMPTY_EVENT: NewEventForm = {
  titulo: "",
  ciudad: "",
  fecha: "",
  horario: "",
  codigo_postal: "",
  plazas_disponibles: 10,
  descripcion_detallada: "",
};

export default function VolunteerPanel() {
  const router = useRouter();
  const { user } = useAuth({ redirectIfMissing: true });
  const { volData, personalRecs, sedes, mapEvents, allEvents, localEvents, isLoading, loadLocalEvents } =
    useVolunteerData(user?.id_usuario);

  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchRecs, setSearchRecs] = useState<SearchRecommendation[]>([]);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [newEvent, setNewEvent] = useState<NewEventForm>(EMPTY_EVENT);

  const isSenior = (volData?.edad ?? 0) >= 65;

  const triggerSearch = async (text: string, isVoice = false) => {
    const id = user?.id_usuario;
    if (!text.trim() || !id) return;
    setIsSearching(true);
    setSearchRecs([]);
    try {
      const data = await searchVolunteerEvents(id, text);
      const recs = data.recomendaciones ?? [];
      if (recs.length > 0) {
        setSearchRecs(recs);
        if (isVoice && isSenior) {
          setVoiceModalOpen(true);
          const intro = `He encontrado ${recs.length} opciones para ti. `;
          const opciones = recs
            .map((r, i) => `Opción ${i + 1}: ${r.nombre || r.titulo}.`)
            .join(" ");
          speakText(intro + opciones + " Haz clic en la opción que prefieras en la pantalla.");
        }
      }
    } catch (e) {
      console.error("Error en la IA:", e);
    } finally {
      setIsSearching(false);
    }
  };

  const { isRecording, toggle: toggleRecording } = useSpeechRecognition({
    onResult: (transcript) => {
      setSearchText(transcript);
      triggerSearch(transcript, true);
    },
    onStart: () => setSearchText(""),
  });

  const handleConfirmEvent = async () => {
    if (!selectedEvent || !user) return;
    try {
      const data = await subscribeToEvent({
        id_usuario: user.id_usuario,
        id_evento: selectedEvent.id_evento || "evento_general",
        email: user.email,
        titulo_evento: selectedEvent.titulo || selectedEvent.nombre || "",
        ciudad: volData?.ciudad || "Tarragona",
      });
      alert(
        `¡Inscrito correctamente en: ${selectedEvent.titulo || selectedEvent.nombre}!\n\nRevisa tu bandeja de entrada.`,
      );
      if (isSenior) speakText("Reserva confirmada con éxito. Te hemos enviado un correo.");
      if (data.gcal_link) window.open(data.gcal_link, "_blank");
    } catch (e) {
      console.error("Error confirmando:", e);
      alert("Hubo un problema al procesar tu inscripción.");
    } finally {
      setSelectedEvent(null);
    }
  };

  const handleCreateEvent = async () => {
    if (!newEvent.titulo || !newEvent.ciudad) {
      alert("Por favor, rellena al menos el título y la ciudad.");
      return;
    }
    setIsCreating(true);
    try {
      await createEvent(newEvent);
      alert("¡Evento creado y enviado a la IA con éxito!");
      setIsCreateModalOpen(false);
      setNewEvent(EMPTY_EVENT);
      if (volData?.ciudad && newEvent.ciudad.toLowerCase() === volData.ciudad.toLowerCase()) {
        loadLocalEvents(volData.ciudad);
      }
    } catch (e) {
      console.error(e);
      alert("Error al guardar el evento.");
    } finally {
      setIsCreating(false);
    }
  };

  const selectFromVoiceModal = (evento: SearchRecommendation) => {
    setVoiceModalOpen(false);
    cancelSpeech();
    setSelectedEvent(evento);
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      <EventModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onConfirm={handleConfirmEvent}
      />
      <CreateEventModal
        open={isCreateModalOpen}
        value={newEvent}
        onChange={(patch) => setNewEvent((prev) => ({ ...prev, ...patch }))}
        onSubmit={handleCreateEvent}
        onClose={() => setIsCreateModalOpen(false)}
        isCreating={isCreating}
      />
      <VoiceModal
        open={voiceModalOpen}
        recs={searchRecs}
        onSelect={selectFromVoiceModal}
        onClose={() => {
          setVoiceModalOpen(false);
          cancelSpeech();
        }}
      />

      <Navbar onLogoClick={() => router.push("/")} right={<UserPill email={user.email} />} />

      <main className="max-w-6xl mx-auto py-12 px-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <BackLink onClick={() => router.push("/")} label="Volver al Panel de Control" className="mb-8" />

        <div className="flex justify-between items-end mb-8">
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">Panel de Voluntario</h1>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="bg-red-600 text-white px-6 py-3 rounded-full font-bold hover:bg-red-700 transition flex items-center gap-2 shadow-lg shadow-red-200"
          >
            <Plus size={20} /> Crear Evento
          </button>
        </div>

        <SearchBar
          value={searchText}
          onChange={setSearchText}
          onSearch={() => triggerSearch(searchText, false)}
          onToggleRecording={toggleRecording}
          isRecording={isRecording}
          isSearching={isSearching}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
          <DailyRecommendations recs={personalRecs} isLoading={isLoading} onSelect={setSelectedEvent} />
          <AssistantResponse recs={searchRecs} isSearching={isSearching} onSelect={setSelectedEvent} />
        </div>

        <EventsMap
          ciudad={volData?.ciudad}
          localEvents={localEvents}
          sedes={sedes}
          mapEvents={mapEvents}
          onSelectEvent={setSelectedEvent}
        />

        <AllEventsGrid events={allEvents} onSelect={setSelectedEvent} />
      </main>
    </div>
  );
}
