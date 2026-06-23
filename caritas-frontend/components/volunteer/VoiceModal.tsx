"use client";

import { Volume2, CalendarDays } from "lucide-react";
import type { SearchRecommendation } from "@/lib/types";

interface VoiceModalProps {
  open: boolean;
  recs: SearchRecommendation[];
  onSelect: (rec: SearchRecommendation) => void;
  onClose: () => void;
}

/** Modal de voz a pantalla completa (accesibilidad para mayores de 65). */
export function VoiceModal({ open, recs, onSelect, onClose }: VoiceModalProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-red-600 z-[200] flex flex-col items-center justify-center p-6 overflow-y-auto animate-in fade-in duration-300">
      <div className="max-w-4xl w-full flex flex-col items-center mt-10">
        <Volume2 className="text-white mb-4 animate-pulse" size={64} />
        <h2 className="text-white text-4xl md:text-6xl font-black mb-12 text-center leading-tight">
          Estas son tus opciones:
        </h2>
        <div className="space-y-6 w-full">
          {recs.map((rec, index) => (
            <button
              key={index}
              onClick={() => onSelect(rec)}
              className="w-full bg-white p-8 md:p-10 rounded-[2rem] flex flex-col gap-4 shadow-2xl hover:scale-[1.02] transition-transform text-left group"
            >
              <span className="text-3xl md:text-5xl font-black text-slate-900 group-hover:text-red-600 transition-colors">
                {rec.nombre || rec.titulo}
              </span>
              <span className="text-xl md:text-2xl font-medium text-slate-500 flex items-center gap-2">
                <CalendarDays size={28} /> {rec.horario || "Horario a convenir"}
              </span>
            </button>
          ))}
        </div>
        <button
          onClick={onClose}
          className="mt-12 text-white/70 hover:text-white text-2xl md:text-3xl font-bold py-6 px-12 rounded-full border-2 border-white/30 hover:border-white transition-all"
        >
          Volver atrás
        </button>
      </div>
    </div>
  );
}
