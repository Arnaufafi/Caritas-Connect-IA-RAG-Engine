"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Clock, Truck, Package, XCircle, CheckCircle2 } from "lucide-react";
import { TrackingPipeline } from "@/components/TrackingPipeline";
import type { ActivityItem, CancelType } from "@/lib/types";

interface SectionConfig {
  title: string;
  icon: ReactNode;
  headerColor: string;
  routePrefix: string;
  emoji?: string;
  showPipeline?: boolean;
  /** Si está definido, se muestra el botón de completar (flujo activo). */
  completeLabel?: string;
  completedBoxLabel: string;
  cancelTipo: CancelType;
  hoverBorder: string;
  hoverText: string;
}

interface ActivitySectionProps {
  config: SectionConfig;
  items: ActivityItem[];
  onCancel: (id: string, tipo: CancelType) => void;
  onComplete: (id: string) => void;
}

const isDone = (estado: string) => estado === "Completado" || estado === "Entregado";

/**
 * Sección genérica del historial. Unifica las tres copias casi idénticas
 * (Voluntariados / Donaciones / Solicitudes) que vivían en el hub.
 */
function ActivitySection({ config, items, onCancel, onComplete }: ActivitySectionProps) {
  const router = useRouter();
  if (items.length === 0) return null;

  return (
    <div className="space-y-4">
      <h4
        className={`flex items-center gap-2 ${config.headerColor} font-black uppercase text-sm tracking-widest mb-4`}
      >
        {config.icon} {config.title}
      </h4>

      {items.map((item) => {
        const completed = isDone(item.estado);
        return (
          <div
            key={item.id}
            onClick={() => router.push(`${config.routePrefix}${item.id}`)}
            className={`p-6 bg-white border border-slate-100 rounded-[1.5rem] flex flex-col group/item cursor-pointer transition-all ${completed ? "opacity-80" : `${config.hoverBorder} hover:shadow-xl`}`}
          >
            <div className="flex justify-between items-start">
              <div>
                <span
                  className={`font-bold text-lg block leading-tight mb-1 transition-colors ${completed ? "text-slate-600" : `text-slate-800 ${config.hoverText}`}`}
                >
                  {config.emoji ? `${config.emoji} ` : ""}
                  {item.titulo}
                </span>
                <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">
                  {item.fecha}
                  {config.showPipeline ? "" : ` • ${item.estado}`}
                </span>
              </div>
              {!completed && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onCancel(item.id, config.cancelTipo);
                  }}
                  title="Cancelar"
                  className="text-slate-300 hover:text-red-500 transition-colors bg-slate-50 hover:bg-red-50 p-2 rounded-full ml-4"
                >
                  <XCircle size={20} />
                </button>
              )}
            </div>

            {config.showPipeline && <TrackingPipeline estado={item.estado} />}

            {completed ? (
              <div className="w-full mt-5 bg-slate-50 text-slate-400 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 border border-slate-200">
                <CheckCircle2 size={18} /> {config.completedBoxLabel}
              </div>
            ) : (
              config.completeLabel && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onComplete(item.id);
                  }}
                  className="w-full mt-5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 py-3 rounded-xl text-sm font-bold transition-colors flex items-center justify-center gap-2 border border-emerald-200 shadow-sm"
                >
                  <CheckCircle2 size={18} /> {config.completeLabel}
                </button>
              )
            )}
          </div>
        );
      })}
    </div>
  );
}

type SectionProps = Omit<ActivitySectionProps, "config">;

export const VolunteeringSection = (props: SectionProps) => (
  <ActivitySection
    {...props}
    config={{
      title: "Voluntariados",
      icon: <Clock size={18} />,
      headerColor: "text-red-600",
      routePrefix: "/volunteer?open=",
      showPipeline: false,
      completeLabel: "Marcar como Completado",
      completedBoxLabel: "Tarea Finalizada",
      cancelTipo: "voluntariado",
      hoverBorder: "hover:border-red-300",
      hoverText: "group-hover/item:text-red-600",
    }}
  />
);

export const DonationsSection = (props: SectionProps) => (
  <ActivitySection
    {...props}
    config={{
      title: "Mis Donaciones",
      icon: <Truck size={18} />,
      headerColor: "text-amber-600",
      routePrefix: "/donor?open=",
      emoji: "📦",
      showPipeline: true,
      completedBoxLabel: "Paquete Entregado",
      cancelTipo: "donacion",
      hoverBorder: "hover:border-amber-300",
      hoverText: "group-hover/item:text-amber-600",
    }}
  />
);

export const RequestsSection = (props: SectionProps) => (
  <ActivitySection
    {...props}
    config={{
      title: "Mis Solicitudes",
      icon: <Package size={18} />,
      headerColor: "text-blue-600",
      routePrefix: "/beneficiary?open=",
      emoji: "🤲",
      showPipeline: true,
      completeLabel: "Marcar como Entregado",
      completedBoxLabel: "Paquete Entregado",
      cancelTipo: "solicitud",
      hoverBorder: "hover:border-blue-300",
      hoverText: "group-hover/item:text-blue-600",
    }}
  />
);
