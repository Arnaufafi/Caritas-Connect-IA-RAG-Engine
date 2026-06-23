"use client";

import { Package, Truck } from "lucide-react";
import { TrackingPipeline } from "@/components/TrackingPipeline";
import type { ActivityItem } from "@/lib/types";

/** "Seguimiento de mis paquetes": tarjetas de donaciones con su pipeline. */
export function DonationTrackingGrid({ items }: { items: ActivityItem[] }) {
  return (
    <section className="mb-16">
      <div className="flex items-center gap-3 mb-6">
        <div className="bg-amber-100 text-amber-600 p-2 rounded-xl">
          <Package size={24} />
        </div>
        <h2 className="text-2xl font-bold text-slate-800">Seguimiento de mis paquetes</h2>
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm text-center py-12">
          <div className="bg-slate-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-3">
            <Truck className="text-slate-300" size={28} />
          </div>
          <p className="text-slate-400 font-medium text-lg">No tienes recogidas en curso.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item, idx) => (
            <div
              key={idx}
              className="bg-white p-6 rounded-[1.5rem] border border-slate-200 shadow-sm flex flex-col group hover:border-amber-300 hover:shadow-lg transition-all"
            >
              <div className="flex justify-between items-start mb-4">
                <div>
                  <span className="font-bold text-slate-800 text-lg block leading-tight mb-1 line-clamp-2 group-hover:text-amber-600 transition-colors">
                    {item.titulo}
                  </span>
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    {item.fecha}
                  </span>
                </div>
              </div>
              <div className="mt-auto">
                <TrackingPipeline estado={item.estado} />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
