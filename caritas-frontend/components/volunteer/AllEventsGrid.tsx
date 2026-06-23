"use client";

import { CalendarDays } from "lucide-react";
import { getSlotsLabel } from "@/lib/events-utils";
import type { EventItem } from "@/lib/types";

interface AllEventsGridProps {
  events: EventItem[];
  onSelect: (event: EventItem) => void;
}

/** Sección oscura "Todos los Eventos Disponibles". */
export function AllEventsGrid({ events, onSelect }: AllEventsGridProps) {
  return (
    <section className="bg-slate-900 rounded-[3.5rem] p-10 text-white shadow-2xl border border-white/5 mt-12 mb-12">
      <div className="flex items-center gap-4 mb-10">
        <CalendarDays className="text-red-300" size={32} />
        <h2 className="text-4xl font-black">Todos los Eventos Disponibles</h2>
      </div>

      {events.length === 0 ? (
        <p className="text-slate-400 text-lg text-center py-12">
          No hay eventos disponibles en este momento.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {events.map((evento, idx) => (
            <div
              key={idx}
              onClick={() => onSelect(evento)}
              className="bg-white/5 border border-white/10 p-8 rounded-[2.5rem] hover:bg-white/10 transition-all flex flex-col justify-between group cursor-pointer"
            >
              <div>
                <div className="flex justify-between items-start mb-6 gap-4">
                  <span className="text-xs font-black text-red-300 bg-red-400/10 px-4 py-1.5 rounded-full uppercase tracking-[0.15em]">
                    {evento.ciudad || "General"}
                  </span>
                  <span className="text-xs font-bold text-blue-200 bg-blue-400/20 px-3 py-1 rounded-md">
                    Plazas: {getSlotsLabel(evento)}
                  </span>
                </div>
                <h3 className="text-2xl font-bold mb-3 group-hover:text-red-300 transition-colors leading-tight">
                  {evento.titulo || "Actividad solidaria"}
                </h3>
                <p className="text-slate-300 text-sm mb-6 line-clamp-3 leading-relaxed">
                  {evento.descripcion_detallada ||
                    evento.justification ||
                    "Evento especial de voluntariado."}
                </p>
                <p className="text-xs text-slate-400 mb-8">
                  {evento.fecha || "Próximamente"} {evento.horario ? `- ${evento.horario}` : ""}
                </p>
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(evento);
                }}
                className="w-full py-4 bg-white text-slate-900 rounded-2xl font-black flex items-center justify-center gap-3 hover:bg-red-400 hover:text-white transition-all"
              >
                <CalendarDays size={20} /> VER DETALLE
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
