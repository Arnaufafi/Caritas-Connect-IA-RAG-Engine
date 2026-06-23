"use client";

import { useState } from "react";
import { Calendar, Filter } from "lucide-react";
import { RoleCards } from "./RoleCards";
import {
  VolunteeringSection,
  DonationsSection,
  RequestsSection,
} from "./ActivitySection";
import type { ActivityItem, CancelType, RoleId, User, UserActivity } from "@/lib/types";

interface DashboardProps {
  user: User | null;
  activity: UserActivity;
  onSelectRole: (id: RoleId) => void;
  onCancel: (id: string, tipo: CancelType) => void;
  onComplete: (id: string) => void;
}

/** Vista principal tras login: tarjetas de rol + historial filtrable por fecha. */
export function Dashboard({
  user,
  activity,
  onSelectRole,
  onCancel,
  onComplete,
}: DashboardProps) {
  const [dateRange, setDateRange] = useState({
    start: new Date().toISOString().split("T")[0],
    end: "2099-12-31",
  });

  const inRange = (item: ActivityItem) =>
    item.fecha >= dateRange.start && item.fecha <= dateRange.end;

  const voluntariado = activity.voluntariado.filter(inRange);
  const donaciones = activity.donaciones.filter(inRange);
  const solicitudes = activity.solicitudes.filter(inRange);
  const hasAnyActivity =
    voluntariado.length > 0 || donaciones.length > 0 || solicitudes.length > 0;

  return (
    <div className="max-w-7xl mx-auto py-12 px-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <header className="mb-12">
        <h2 className="text-5xl md:text-6xl font-black tracking-tighter mb-4 text-slate-900">
          Panel de <span className="text-red-600">Acción</span>
        </h2>
        <p className="text-slate-500 font-medium text-lg">
          ¿Cómo quieres impactar en el mundo hoy?
        </p>
      </header>

      <RoleCards user={user} onSelect={onSelectRole} />

      <div className="mb-10">
        <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-6 border-b border-slate-200 pb-6">
          <div className="flex items-center gap-4">
            <div className="bg-slate-900 p-3.5 rounded-[1.25rem] text-white shadow-lg">
              <Calendar size={28} />
            </div>
            <h3 className="text-4xl font-black tracking-tight text-slate-800">Mi Historial</h3>
          </div>
          <div className="flex items-center gap-4 bg-white px-4 py-2.5 rounded-2xl border border-slate-200 shadow-sm">
            <Filter size={20} className="text-slate-400" />
            <div className="flex flex-col">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                Desde
              </label>
              <input
                type="date"
                value={dateRange.start}
                onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                className="bg-transparent font-bold text-sm outline-none cursor-pointer text-slate-700"
              />
            </div>
            <div className="w-px h-8 bg-slate-200 mx-2"></div>
            <div className="flex flex-col">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                Hasta
              </label>
              <input
                type="date"
                value={dateRange.end}
                onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                className="bg-transparent font-bold text-sm outline-none cursor-pointer text-slate-700"
              />
            </div>
          </div>
        </div>

        {hasAnyActivity ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            <VolunteeringSection items={voluntariado} onCancel={onCancel} onComplete={onComplete} />
            <DonationsSection items={donaciones} onCancel={onCancel} onComplete={onComplete} />
            <RequestsSection items={solicitudes} onCancel={onCancel} onComplete={onComplete} />
          </div>
        ) : (
          <div className="py-16 text-center border-2 border-dashed border-slate-200 rounded-[2rem] bg-white">
            <div className="bg-slate-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Calendar size={32} className="text-slate-300" />
            </div>
            <p className="text-slate-500 font-bold text-lg">
              Aún no hay actividad registrada en estas fechas.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
