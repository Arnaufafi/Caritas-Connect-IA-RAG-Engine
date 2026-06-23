import type { ReactNode } from "react";

interface BadgeProps {
  children: ReactNode;
  /** Clases de color/estilo (p. ej. "bg-green-100 text-green-700"). */
  className?: string;
}

/** Pill genérica (match %, plazas, estado…). */
export function Badge({ children, className = "" }: BadgeProps) {
  return (
    <span className={`text-xs font-bold px-3 py-1 rounded-full ${className}`}>
      {children}
    </span>
  );
}
