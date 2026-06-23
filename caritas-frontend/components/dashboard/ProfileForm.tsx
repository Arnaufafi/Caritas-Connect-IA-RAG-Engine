"use client";

import { Undo2 } from "lucide-react";
import { ROLE_NAMES } from "@/lib/roles";
import type { RoleId } from "@/lib/types";

interface ProfileFormProps {
  role: RoleId;
  /** Campos no controlados: solo se notifican los cambios al padre. */
  onChange: (patch: Record<string, string>) => void;
  onSave: () => void;
  onBack: () => void;
}

/** Formulario de alta de perfil (voluntario / donante / beneficiario). */
export function ProfileForm({ role, onChange, onSave, onBack }: ProfileFormProps) {
  return (
    <div className="max-w-2xl mx-auto py-16 px-8 flex-grow animate-in slide-in-from-bottom-8 duration-500">
      <div className="bg-white p-12 rounded-[3rem] shadow-[0_10px_50px_rgba(0,0,0,0.05)] border border-slate-100 relative">
        <button
          onClick={onBack}
          className="absolute top-10 right-10 flex items-center gap-2 text-slate-400 hover:text-red-600 font-bold transition px-4 py-2 bg-slate-50 hover:bg-red-50 rounded-full text-sm"
        >
          <Undo2 size={18} /> Cancelar
        </button>
        <h2 className="text-5xl font-black mb-12 tracking-tighter text-slate-900">
          Ficha <span className="text-red-600">{ROLE_NAMES[role]}</span>
        </h2>
        <div className="space-y-6">
          {role === "volunteer" && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <input
                  placeholder="Nombre completo"
                  className="w-full p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 focus:border-red-400 focus:ring-4 focus:ring-red-50 transition-all"
                  onChange={(e) => onChange({ nombre: e.target.value })}
                />
                <input
                  type="number"
                  placeholder="Edad"
                  className="w-full p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 focus:border-red-400 focus:ring-4 focus:ring-red-50 transition-all"
                  onChange={(e) => onChange({ edad: e.target.value })}
                />
              </div>
              <input
                placeholder="Ciudad (Ej. Tarragona)"
                className="w-full p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 focus:border-red-400 focus:ring-4 focus:ring-red-50 transition-all"
                onChange={(e) => onChange({ ciudad: e.target.value })}
              />
              <textarea
                placeholder="¿Qué sabes hacer? Habilidades, experiencia..."
                rows={4}
                className="w-full p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 focus:border-red-400 focus:ring-4 focus:ring-red-50 transition-all resize-none"
                onChange={(e) => onChange({ descripcion_habilidades: e.target.value })}
              />
            </>
          )}
          {role === "donor" && (
            <>
              <input
                placeholder="Nombre o Razón Social"
                className="w-full p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 focus:border-amber-400 focus:ring-4 focus:ring-amber-50 transition-all"
                onChange={(e) => onChange({ nombre: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-4">
                <select
                  className="p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 font-medium text-slate-600 focus:border-amber-400 focus:ring-4 focus:ring-amber-50 transition-all"
                  onChange={(e) => onChange({ tipo_donante: e.target.value })}
                >
                  <option value="Particular">Soy Particular</option>
                  <option value="Empresa">Soy Empresa</option>
                </select>
                <input
                  placeholder="Ciudad de recogida"
                  className="w-full p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 focus:border-amber-400 focus:ring-4 focus:ring-amber-50 transition-all"
                  onChange={(e) => onChange({ ciudad: e.target.value })}
                />
              </div>
              <textarea
                placeholder="Háblanos de ti o tu empresa..."
                rows={3}
                className="w-full p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 focus:border-amber-400 focus:ring-4 focus:ring-amber-50 transition-all resize-none"
                onChange={(e) => onChange({ descripcion: e.target.value })}
              />
              <input
                placeholder="¿Qué sueles donar? (Ropa, Comida...)"
                className="w-full p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 focus:border-amber-400 focus:ring-4 focus:ring-amber-50 transition-all"
                onChange={(e) => onChange({ preferencias_donacion: e.target.value })}
              />
            </>
          )}
          {role === "beneficiary" && (
            <>
              <div className="p-5 bg-blue-50 text-blue-800 rounded-2xl text-sm font-medium border border-blue-100 mb-4 flex gap-3">
                <span className="text-xl">🔒</span> Tu privacidad es lo más importante. Estos datos son
                confidenciales y solo los verá tu trabajador social.
              </div>
              <textarea
                placeholder="Describe tu situación familiar y económica..."
                rows={4}
                className="w-full p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 focus:border-blue-400 focus:ring-4 focus:ring-blue-50 transition-all resize-none"
                onChange={(e) => onChange({ resumen_situacion: e.target.value })}
              />
              <textarea
                placeholder="Condiciones de tu vivienda actual..."
                rows={3}
                className="w-full p-5 bg-slate-50 rounded-2xl outline-none border border-slate-100 focus:border-blue-400 focus:ring-4 focus:ring-blue-50 transition-all resize-none"
                onChange={(e) => onChange({ condiciones_vivienda: e.target.value })}
              />
            </>
          )}
          <button
            onClick={onSave}
            className="w-full py-6 bg-slate-900 text-white rounded-2xl font-black text-xl hover:bg-red-600 transition-all shadow-xl hover:shadow-2xl hover:-translate-y-1 mt-4"
          >
            ACTIVAR PERFIL
          </button>
        </div>
      </div>
    </div>
  );
}
