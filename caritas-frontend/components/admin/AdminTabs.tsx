"use client";

import { Search, Filter, CheckCircle2, XCircle } from "lucide-react";
import type { AdminUser } from "@/lib/admin-mock";

export type AdminTab = "users" | "requests" | "analytics";
export type AdminAction = "approve" | "reject" | "suspend";

interface AdminTabsProps {
  users: AdminUser[];
  selectedTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onAction: (userId: string, action: AdminAction) => void;
}

const TABS: { id: AdminTab; label: string }[] = [
  { id: "users", label: "👥 Usuarios" },
  { id: "requests", label: "📋 Solicitudes" },
  { id: "analytics", label: "📈 Analítica" },
];

const ROLES = ["Voluntario", "Donante", "Beneficiario"] as const;

export function AdminTabs({
  users,
  selectedTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  onAction,
}: AdminTabsProps) {
  const filtered = users.filter(
    (u) =>
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.rol.some((r) => r.toLowerCase().includes(searchQuery.toLowerCase())),
  );
  const pendiente = users.find((u) => u.estado === "pendiente");

  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
      <div className="flex border-b border-slate-100">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`flex-1 py-6 px-8 font-bold uppercase text-sm transition-all ${
              selectedTab === tab.id
                ? "text-red-600 border-b-2 border-red-600"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="p-8">
        {selectedTab === "users" && (
          <div>
            <div className="flex gap-4 mb-8">
              <div className="flex-1 relative">
                <Search className="absolute left-4 top-3 text-slate-400" size={20} />
                <input
                  type="text"
                  placeholder="Buscar usuario por email o rol..."
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-4 focus:ring-red-50"
                />
              </div>
              <button className="px-6 py-3 bg-slate-100 rounded-2xl font-bold text-slate-600 hover:bg-slate-200 transition flex items-center gap-2">
                <Filter size={18} /> Filtros
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    {["Email", "Roles", "Estado", "Fiabilidad", "Actividad", "Acciones"].map((h) => (
                      <th key={h} className="text-left py-4 px-4 font-bold text-slate-500 uppercase text-xs">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((u) => (
                    <tr key={u.id} className="border-b border-slate-50 hover:bg-slate-50 transition">
                      <td className="py-4 px-4 font-bold">{u.email}</td>
                      <td className="py-4 px-4">
                        <div className="flex gap-2">
                          {u.rol.map((r, i) => (
                            <span key={i} className="text-xs font-bold bg-blue-50 text-blue-600 px-3 py-1 rounded-full">
                              {r}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span
                          className={`text-xs font-bold px-3 py-1 rounded-full ${
                            u.estado === "activo" ? "bg-green-50 text-green-600" : "bg-amber-50 text-amber-600"
                          }`}
                        >
                          {u.estado === "activo" ? "✓ Activo" : "⏳ Pendiente"}
                        </span>
                      </td>
                      <td className="py-4 px-4 font-bold text-emerald-600">{u.fiabilidad}%</td>
                      <td className="py-4 px-4 font-bold">{u.actividad}</td>
                      <td className="py-4 px-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => onAction(u.id, "approve")}
                            className="p-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition"
                            title="Aprobar"
                          >
                            <CheckCircle2 size={16} />
                          </button>
                          <button
                            onClick={() => onAction(u.id, "reject")}
                            className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition"
                            title="Rechazar"
                          >
                            <XCircle size={16} />
                          </button>
                          <button
                            onClick={() => onAction(u.id, "suspend")}
                            className="p-2 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 transition"
                            title="Suspender"
                          >
                            ⛔
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {selectedTab === "requests" && (
          <div className="space-y-6">
            {pendiente ? (
              <div className="p-6 bg-amber-50 border border-amber-200 rounded-2xl">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-black text-amber-900">
                      Nueva solicitud de {pendiente.email}
                    </h3>
                    <p className="text-sm text-amber-700 mt-2">
                      Rol: {pendiente.rol.join(", ")} | Fecha: {pendiente.fecha_registro}
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => onAction(pendiente.id, "approve")}
                      className="px-6 py-2 bg-green-600 text-white rounded-lg font-bold hover:bg-green-700 transition"
                    >
                      Aprobar
                    </button>
                    <button
                      onClick={() => onAction(pendiente.id, "reject")}
                      className="px-6 py-2 bg-red-600 text-white rounded-lg font-bold hover:bg-red-700 transition"
                    >
                      Rechazar
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-slate-400 font-bold">✓ No hay solicitudes pendientes</p>
              </div>
            )}
          </div>
        )}

        {selectedTab === "analytics" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-slate-50 p-8 rounded-2xl border border-slate-100">
              <h3 className="text-xl font-black mb-6">Distribución por Rol</h3>
              <div className="space-y-4">
                {ROLES.map((rol) => {
                  const count = users.filter((u) => u.rol.includes(rol)).length;
                  const percentage = users.length > 0 ? Math.round((count / users.length) * 100) : 0;
                  return (
                    <div key={rol}>
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-bold text-slate-700">{rol}</span>
                        <span className="font-black text-red-600">{percentage}%</span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-2">
                        <div className="bg-red-600 h-2 rounded-full" style={{ width: `${percentage}%` }}></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-slate-50 p-8 rounded-2xl border border-slate-100">
              <h3 className="text-xl font-black mb-6">Actividad Reciente</h3>
              <div className="space-y-4">
                {users.slice(0, 5).map((u) => (
                  <div
                    key={u.id}
                    className="flex justify-between items-center p-3 bg-white rounded-lg border border-slate-100"
                  >
                    <span className="font-bold text-sm text-slate-700">{u.email}</span>
                    <span className="text-xs font-black bg-blue-50 text-blue-600 px-3 py-1 rounded-full">
                      {u.actividad} eventos
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
