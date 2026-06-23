import { Users, CheckCircle2, AlertCircle } from "lucide-react";
import type { AdminUser } from "@/lib/admin-mock";

/** Tarjetas de métricas del panel de administración. */
export function StatCards({ users }: { users: AdminUser[] }) {
  const total = users.length;
  const activos = users.filter((u) => u.estado === "activo").length;
  const pendientes = users.filter((u) => u.estado === "pendiente").length;
  const fiabilidad = total > 0 ? Math.round(users.reduce((acc, u) => acc + u.fiabilidad, 0) / total) : 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
      <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <span className="text-slate-500 font-bold uppercase text-xs">Usuarios Totales</span>
          <Users className="text-blue-500" size={24} />
        </div>
        <p className="text-4xl font-black">{total}</p>
      </div>

      <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <span className="text-slate-500 font-bold uppercase text-xs">Usuarios Activos</span>
          <CheckCircle2 className="text-green-500" size={24} />
        </div>
        <p className="text-4xl font-black text-green-600">{activos}</p>
      </div>

      <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <span className="text-slate-500 font-bold uppercase text-xs">Solicitudes Pendientes</span>
          <AlertCircle className="text-amber-500" size={24} />
        </div>
        <p className="text-4xl font-black text-amber-600">{pendientes}</p>
      </div>

      <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <span className="text-slate-500 font-bold uppercase text-xs">Fiabilidad Promedio</span>
          <span className="text-2xl">📊</span>
        </div>
        <p className="text-4xl font-black text-emerald-600">{fiabilidad}%</p>
      </div>
    </div>
  );
}
