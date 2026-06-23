"use client";

import { CalendarDays, MapPin, Check } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { getSlotsLabel } from "@/lib/events-utils";
import type { EventItem } from "@/lib/types";

interface EventModalProps {
  event: EventItem | null;
  onClose: () => void;
  onConfirm: () => void;
}

/** Detalle de un evento + confirmación de asistencia. */
export function EventModal({ event, onClose, onConfirm }: EventModalProps) {
  return (
    <Modal open={!!event} onClose={onClose} zIndex={100}>
      {event && (
        <>
          <div className="flex items-center gap-3 mb-4">
            <div className="bg-red-100 text-red-600 p-3 rounded-2xl">
              <CalendarDays size={28} />
            </div>
            <h3 className="text-2xl font-black text-slate-800 leading-tight pr-8">
              {event.titulo || event.nombre}
            </h3>
          </div>
          <div className="space-y-4 mb-8">
            <div className="flex items-center gap-2 text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100">
              <MapPin size={18} className="text-red-500" />
              <span className="font-medium">
                {event.horario || "Horario a convenir"} - {event.ciudad || "Ubicación central"}
              </span>
            </div>
            <div className="text-xs font-bold bg-blue-100 text-blue-700 px-3 py-2 rounded-full inline-flex w-fit">
              Plazas: {getSlotsLabel(event)}
            </div>
            <p className="text-slate-500 leading-relaxed">
              {event.justification ||
                event.descripcion_detallada ||
                "Ayúdanos en esta actividad. Tu perfil encaja perfectamente con lo que necesitamos."}
            </p>
          </div>
          <button
            onClick={onConfirm}
            className="w-full bg-red-600 text-white py-4 rounded-2xl font-bold text-lg hover:bg-black transition flex items-center justify-center gap-2 shadow-lg shadow-red-200"
          >
            <Check size={24} /> Confirmar Asistencia
          </button>
        </>
      )}
    </Modal>
  );
}
