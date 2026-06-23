"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import type { ReactNode } from "react";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  /** Cerrar al hacer clic en el fondo (por defecto, no). */
  closeOnBackdrop?: boolean;
  /** Cerrar al pulsar Escape (por defecto, no). */
  closeOnEsc?: boolean;
  /** z-index del overlay (los modales se apilan a distintas alturas). */
  zIndex?: number;
  /** Clase de ancho máximo de la tarjeta. */
  maxWidth?: string;
  /** Clases extra para la tarjeta. */
  className?: string;
}

/**
 * Shell de modal reutilizable: overlay difuminado + tarjeta blanca + botón de
 * cierre. Sustituye las ~6 copias del mismo markup repartidas por las páginas.
 */
export function Modal({
  open,
  onClose,
  children,
  closeOnBackdrop = false,
  closeOnEsc = false,
  zIndex = 100,
  maxWidth = "max-w-lg",
  className = "",
}: ModalProps) {
  useEffect(() => {
    if (!open || !closeOnEsc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, closeOnEsc, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
      style={{ zIndex }}
      onClick={closeOnBackdrop ? onClose : undefined}
    >
      <div
        className={`bg-white rounded-3xl p-8 ${maxWidth} w-full shadow-2xl relative animate-in fade-in zoom-in duration-200 max-h-[95vh] overflow-y-auto ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 bg-slate-100 p-2 rounded-full transition z-10"
        >
          <X size={20} />
        </button>
        {children}
      </div>
    </div>
  );
}
