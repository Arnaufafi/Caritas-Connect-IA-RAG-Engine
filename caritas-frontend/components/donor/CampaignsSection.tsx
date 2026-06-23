"use client";

import { Heart } from "lucide-react";
import { LoadingBlock } from "@/components/ui/Spinner";
import type { Campaign } from "@/lib/types";

interface CampaignsSectionProps {
  campaigns: Campaign[];
  isLoading: boolean;
  onContribute: (campaign: Campaign) => void;
}

/** Campañas recomendadas al donante por la IA. */
export function CampaignsSection({ campaigns, isLoading, onContribute }: CampaignsSectionProps) {
  return (
    <section>
      <div className="flex items-center gap-3 mb-6">
        <div className="bg-red-100 text-red-600 p-2 rounded-xl">
          <Heart size={24} fill="currentColor" />
        </div>
        <h2 className="text-2xl font-bold text-slate-800">Campañas que te necesitan</h2>
      </div>

      <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm min-h-[300px]">
        {isLoading ? (
          <LoadingBlock message="Buscando las mejores campañas..." color="text-amber-500" />
        ) : campaigns.length === 0 ? (
          <p className="text-center text-slate-400 italic">No hay campañas activas en este momento.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {campaigns.map((camp, index) => (
              <div
                key={index}
                className="flex flex-col p-6 border border-slate-100 bg-slate-50 rounded-2xl hover:border-amber-300 transition-all"
              >
                <div className="flex justify-between items-start mb-4">
                  <span className="text-slate-800 font-bold text-xl">{camp.titulo}</span>
                  <div className="text-xs font-bold bg-green-100 text-green-700 px-3 py-1 rounded-full border border-green-200">
                    {camp.match_percentage}% Perfil
                  </div>
                </div>
                <p className="text-slate-600 text-sm leading-relaxed mb-6 italic">
                  &quot;{camp.justification}&quot;
                </p>
                <button
                  onClick={() => onContribute(camp)}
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
  );
}
