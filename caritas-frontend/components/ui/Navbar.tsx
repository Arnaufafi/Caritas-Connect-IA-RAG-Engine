"use client";

import { Heart } from "lucide-react";
import type { ReactNode } from "react";
import { APP_NAME } from "@/lib/brand";

interface NavbarProps {
  onLogoClick?: () => void;
  brand?: string;
  /** Contenido del lado derecho (pill de email, logout…). */
  right?: ReactNode;
}

/** Barra superior común: logo de la app + slot derecho configurable. */
export function Navbar({ onLogoClick, brand = APP_NAME, right }: NavbarProps) {
  return (
    <nav className="flex items-center justify-between px-8 py-4 bg-white border-b border-gray-100 sticky top-0 z-50 shadow-sm">
      <div
        className="flex items-center gap-2 cursor-pointer"
        onClick={onLogoClick}
      >
        <div className="bg-red-600 p-1.5 rounded-lg text-white">
          <Heart size={24} fill="currentColor" />
        </div>
        <span className="text-2xl font-black text-slate-900 tracking-tighter">
          {brand}
        </span>
      </div>
      {right}
    </nav>
  );
}

/** Pill con el email del usuario (lado derecho del navbar de los paneles). */
export function UserPill({ email }: { email?: string }) {
  return (
    <span className="text-sm font-medium text-slate-500 bg-slate-100 px-4 py-1.5 rounded-full border border-slate-200">
      👤 {email}
    </span>
  );
}
