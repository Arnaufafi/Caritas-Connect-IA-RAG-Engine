"use client";

import { Package, CalendarDays, Truck } from "lucide-react";
import { Spinner } from "@/components/ui/Spinner";
import type { AssignedObject, RecommendedEvent } from "@/lib/types";

interface ResourcePanelsProps {
  resources: AssignedObject[];
  events: RecommendedEvent[];
  isLoading: boolean;
  onRequest: (itemName: string) => void;
}

/** Paneles de IA del beneficiario: objetos del almacén + servicios sugeridos. */
export function ResourcePanels({ resources, events, isLoading, onRequest }: ResourcePanelsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-16">
      <div className="bg-white p-8 rounded-[2.5rem] border-2 border-blue-100 shadow-xl flex flex-col h-full overflow-hidden relative">
        <div className="flex items-center gap-3 mb-6 relative z-10">
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center">
            <Package size={28} />
          </div>
          <h2 className="text-2xl font-bold text-slate-800">Sugerencias del Almacén</h2>
        </div>
        {isLoading ? (
          <Spinner className="mx-auto my-10" />
        ) : (
          <div className="space-y-4 relative z-10">
            {resources.map((item, idx) => (
              <div
                key={idx}
                className="p-5 bg-blue-50/30 border border-blue-100 rounded-2xl group hover:bg-white hover:shadow-md transition-all"
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="text-blue-700 font-bold text-lg">{item.nombre}</span>
                  <button
                    onClick={() => onRequest(item.nombre)}
                    className="bg-blue-600 text-white p-2 px-3 rounded-xl hover:bg-slate-900 transition-colors flex items-center gap-2 text-xs font-bold shadow-sm"
                  >
                    <Truck size={14} /> Solicitar Envío
                  </button>
                </div>
                <p className="text-slate-500 text-sm italic leading-relaxed">
                  &quot;{item.justification}&quot;
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white p-8 rounded-[2.5rem] border-2 border-red-50 shadow-xl flex flex-col h-full relative overflow-hidden">
        <div className="flex items-center gap-3 mb-6 relative z-10">
          <div className="w-12 h-12 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center">
            <CalendarDays size={28} />
          </div>
          <h2 className="text-2xl font-bold text-slate-800">Servicios Sugeridos</h2>
        </div>
        {isLoading ? (
          <Spinner className="mx-auto my-10" />
        ) : (
          <div className="space-y-4 relative z-10">
            {events.map((evt, idx) => (
              <div key={idx} className="p-5 bg-red-50/30 border border-red-100 rounded-2xl">
                <span className="text-red-700 font-bold text-lg block mb-1">{evt.titulo}</span>
                <p className="text-slate-500 text-sm leading-relaxed italic">
                  &quot;{evt.justification}&quot;
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
