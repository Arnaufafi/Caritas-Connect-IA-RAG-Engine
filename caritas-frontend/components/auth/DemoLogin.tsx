"use client";

import { useState } from "react";
import { Eye, ChevronDown } from "lucide-react";
import { DEMO_USERS } from "@/lib/demo-users";

const ROLE_COLOR: Record<string, string> = {
  Voluntario: "bg-red-100 text-red-700",
  Donante: "bg-amber-100 text-amber-700",
  Beneficiario: "bg-blue-100 text-blue-700",
};

/** Botón "Entrar como demo" que despliega usuarios precargados. */
export function DemoLogin({ onSelect }: { onSelect: (email: string) => void }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative w-full max-w-xl">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-center gap-2 px-8 py-5 bg-white/10 border-2 border-white/30 backdrop-blur-md rounded-full font-black text-lg text-white hover:bg-white/20 transition-all"
      >
        <Eye size={20} /> Entrar como demo
        <ChevronDown size={20} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute left-0 right-0 mt-3 bg-white rounded-[1.5rem] shadow-2xl border border-slate-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
          <p className="px-5 pt-4 pb-2 text-xs font-bold text-slate-400 uppercase tracking-widest">
            Elige un perfil para echar un vistazo
          </p>
          {DEMO_USERS.map((u) => (
            <button
              key={u.email}
              onClick={() => onSelect(u.email)}
              className="w-full text-left px-5 py-4 flex gap-3 hover:bg-slate-50 transition-colors border-t border-slate-100"
            >
              <span className="text-3xl shrink-0">{u.emoji}</span>
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-bold text-slate-800">{u.nombre}</span>
                  <span
                    className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${ROLE_COLOR[u.rol] ?? "bg-slate-100 text-slate-600"}`}
                  >
                    {u.rol}
                  </span>
                </div>
                <p className="text-xs text-slate-500 leading-snug">{u.descripcion}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
