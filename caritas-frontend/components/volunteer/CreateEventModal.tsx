"use client";

import { Plus, Check, Loader2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";

export interface NewEventForm {
  titulo: string;
  ciudad: string;
  fecha: string;
  horario: string;
  codigo_postal: string;
  plazas_disponibles: number;
  descripcion_detallada: string;
}

interface CreateEventModalProps {
  open: boolean;
  value: NewEventForm;
  onChange: (patch: Partial<NewEventForm>) => void;
  onSubmit: () => void;
  onClose: () => void;
  isCreating: boolean;
}

const inputClass =
  "w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:border-blue-400 focus:ring-4 focus:ring-blue-50 outline-none transition-all";

/** Formulario para publicar un nuevo evento de voluntariado. */
export function CreateEventModal({
  open,
  value,
  onChange,
  onSubmit,
  onClose,
  isCreating,
}: CreateEventModalProps) {
  return (
    <Modal open={open} onClose={onClose} zIndex={150}>
      <div className="flex items-center gap-3 mb-6">
        <div className="bg-blue-100 text-blue-600 p-3 rounded-2xl">
          <Plus size={28} />
        </div>
        <h3 className="text-2xl font-black text-slate-800">Publicar Evento</h3>
      </div>

      <div className="space-y-4">
        <input
          placeholder="Título de la actividad"
          value={value.titulo}
          onChange={(e) => onChange({ titulo: e.target.value })}
          className={`${inputClass} font-medium`}
        />

        <div className="grid grid-cols-2 gap-4">
          <div className="grid grid-cols-2 gap-4">
            <input
              placeholder="Ciudad (ej. Reus)"
              value={value.ciudad}
              onChange={(e) => onChange({ ciudad: e.target.value })}
              className={inputClass}
            />
            <input
              placeholder="Código Postal"
              value={value.codigo_postal}
              onChange={(e) => onChange({ codigo_postal: e.target.value })}
              className={inputClass}
            />
          </div>
          <input
            type="number"
            placeholder="Plazas"
            value={value.plazas_disponibles}
            onChange={(e) => onChange({ plazas_disponibles: parseInt(e.target.value, 10) })}
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <input
            type="date"
            value={value.fecha}
            onChange={(e) => onChange({ fecha: e.target.value })}
            className={`${inputClass} text-slate-600`}
          />
          <input
            placeholder="Hora (ej. 17:00)"
            value={value.horario}
            onChange={(e) => onChange({ horario: e.target.value })}
            className={inputClass}
          />
        </div>

        <textarea
          placeholder="Descripción de la actividad y qué perfil de voluntario se necesita..."
          value={value.descripcion_detallada}
          onChange={(e) => onChange({ descripcion_detallada: e.target.value })}
          className={`${inputClass} h-32 resize-none`}
        />
      </div>

      <button
        onClick={onSubmit}
        disabled={isCreating}
        className="w-full mt-6 bg-slate-900 text-white py-4 rounded-2xl font-bold text-lg hover:bg-blue-600 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
      >
        {isCreating ? <Loader2 className="animate-spin" size={24} /> : <Check size={24} />}
        Publicar y Enviar a la IA
      </button>
    </Modal>
  );
}
