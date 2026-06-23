"use client";

import { CheckCircle2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import type { User } from "@/lib/types";

const HARD_CODED_RELIABILITY = 78;

interface ProfileModalProps {
  open: boolean;
  user: User | null;
  onClose: () => void;
  onGoAdmin: () => void;
}

/** Modal "Mi Perfil" accesible desde el navbar del hub. */
export function ProfileModal({ open, user, onClose, onGoAdmin }: ProfileModalProps) {
  if (!user) return null;
  return (
    <Modal open={open} onClose={onClose} closeOnBackdrop closeOnEsc zIndex={60} maxWidth="max-w-md">
      <h3 className="text-3xl font-black tracking-tight mb-8">Mi Perfil</h3>

      <div className="space-y-6 text-sm">
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
          <p className="text-slate-400 font-black uppercase tracking-widest text-[10px] mb-1">Email</p>
          <p className="font-bold text-slate-800 text-base">{user.email || "No disponible"}</p>
        </div>
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
          <p className="text-slate-400 font-black uppercase tracking-widest text-[10px] mb-1">
            ID Usuario
          </p>
          <p className="font-bold font-mono text-xs text-slate-500 break-all">
            {user.id_usuario || "No disponible"}
          </p>
        </div>
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
          <p className="text-slate-400 font-black uppercase tracking-widest text-[10px] mb-1">
            Roles Activos
          </p>
          <p className="font-bold text-slate-800 text-base">
            {Array.isArray(user.rol) && user.rol.length > 0 ? user.rol.join(" • ") : "Sin roles"}
          </p>
        </div>

        <div className="mt-4 p-5 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100 flex items-center justify-between">
          <div>
            <p className="text-emerald-700 font-black uppercase tracking-widest text-[10px] mb-1">
              Fiabilidad Social
            </p>
            <p className="text-3xl font-black text-emerald-600">{HARD_CODED_RELIABILITY}%</p>
          </div>
          <div className="text-emerald-300">
            <CheckCircle2 size={40} />
          </div>
        </div>
      </div>

      <button
        onClick={onGoAdmin}
        className="w-full mt-8 py-5 bg-slate-900 text-white rounded-2xl font-black text-lg hover:bg-red-600 transition-colors shadow-lg"
      >
        Acceder al Admin
      </button>
    </Modal>
  );
}
