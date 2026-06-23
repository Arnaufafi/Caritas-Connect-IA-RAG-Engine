"use client";

import { Heart, Search, MapPin } from "lucide-react";
import { LoadingBlock } from "@/components/ui/Spinner";
import { getSlotsLabel } from "@/lib/events-utils";
import type { SearchRecommendation, VolunteerRecommendation } from "@/lib/types";

const panelClass =
  "border border-slate-200 rounded-3xl p-8 bg-white shadow-sm flex flex-col min-h-[300px]";

interface DailyProps {
  recs: VolunteerRecommendation[];
  isLoading: boolean;
  onSelect: (rec: VolunteerRecommendation) => void;
}

/** Panel "Recomendaciones Diarias" (match del perfil con eventos). */
export function DailyRecommendations({ recs, isLoading, onSelect }: DailyProps) {
  return (
    <div className={panelClass}>
      <h2 className="text-xl font-bold mb-6 text-slate-800 flex items-center gap-2">
        <Heart className="text-red-500" size={24} fill="currentColor" /> Recomendaciones Diarias
      </h2>
      {isLoading ? (
        <LoadingBlock message="Analizando tu perfil..." />
      ) : recs.length === 0 ? (
        <div className="flex flex-col items-center justify-center flex-1 text-slate-400">
          <p className="text-sm italic">Sin eventos adaptados hoy.</p>
        </div>
      ) : (
        recs.map((evento, index) => (
          <div
            key={index}
            onClick={() => onSelect(evento)}
            className="flex flex-col py-4 border-b border-slate-100 group cursor-pointer hover:bg-red-50 rounded-lg px-3 transition-colors mb-2"
          >
            <div className="flex justify-between items-center mb-2">
              <span className="text-slate-800 font-bold text-lg group-hover:text-red-600 transition-colors">
                {evento.titulo}
              </span>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 text-xs font-bold bg-blue-100 text-blue-700 px-3 py-1 rounded-full border border-blue-200">
                  {getSlotsLabel(evento)}
                </div>
                <div className="flex items-center gap-1 text-xs font-bold bg-green-100 text-green-700 px-3 py-1 rounded-full border border-green-200">
                  {evento.match_percentage}% Match
                </div>
              </div>
            </div>
            <p className="text-slate-500 text-sm leading-relaxed line-clamp-2">
              {evento.justification}
            </p>
          </div>
        ))
      )}
    </div>
  );
}

interface AssistantProps {
  recs: SearchRecommendation[];
  isSearching: boolean;
  onSelect: (rec: SearchRecommendation) => void;
}

/** Panel "Respuesta del Asistente" (resultados de búsqueda por texto/voz). */
export function AssistantResponse({ recs, isSearching, onSelect }: AssistantProps) {
  return (
    <div className={panelClass}>
      <h2 className="text-xl font-bold mb-6 text-slate-800 flex items-center gap-2">
        <Search className="text-blue-500" size={24} /> Respuesta del Asistente
      </h2>
      {recs.length === 0 && !isSearching ? (
        <div className="flex flex-col items-center justify-center flex-1 text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
          <p className="text-sm italic text-center px-8">
            Escribe un prompt o graba un audio para encontrar actividades específicas.
          </p>
        </div>
      ) : isSearching ? (
        <LoadingBlock message="Cruzando tu solicitud con la IA..." color="text-blue-500" />
      ) : (
        recs.map((rec, index) => (
          <div
            key={index}
            onClick={() => onSelect(rec)}
            className="flex flex-col py-4 border-b border-slate-100 group cursor-pointer hover:bg-blue-50 rounded-lg px-3 transition-colors mb-2"
          >
            <div className="flex justify-between items-center mb-2">
              <span className="text-slate-800 font-bold text-lg group-hover:text-blue-600 transition-colors">
                {rec.nombre || rec.titulo}
              </span>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 text-xs font-bold bg-blue-100 text-blue-700 px-3 py-1 rounded-full border border-blue-200">
                  {getSlotsLabel(rec)}
                </div>
                <div className="flex items-center gap-2 text-slate-600 text-xs bg-white border border-slate-200 px-2 py-1 rounded-full font-medium shadow-sm">
                  {rec.horario} <MapPin size={12} className="text-red-500" fill="#ef4444" />
                </div>
              </div>
            </div>
            <p className="text-slate-500 text-sm leading-relaxed line-clamp-2">
              {rec.justification || "Evento recomendado."}
            </p>
          </div>
        ))
      )}
    </div>
  );
}
