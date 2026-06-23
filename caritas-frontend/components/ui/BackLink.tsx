"use client";

import { ArrowLeft } from "lucide-react";

interface BackLinkProps {
  onClick: () => void;
  label?: string;
  className?: string;
}

/** Enlace "Volver" con flecha animada (repetido en los paneles de rol). */
export function BackLink({ onClick, label = "Volver", className = "" }: BackLinkProps) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 text-slate-400 hover:text-red-600 font-bold transition-colors group ${className}`}
    >
      <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
      {label}
    </button>
  );
}
