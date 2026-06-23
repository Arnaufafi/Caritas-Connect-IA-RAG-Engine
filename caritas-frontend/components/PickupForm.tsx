"use client";

import { AlertCircle, Info, Check, Loader2 } from "lucide-react";

export interface PickupFormState {
  tipo_producto?: string;
  cantidad?: string;
  ciudad: string;
  codigo_postal: string;
  direccion: string;
  fecha: string;
  horario: string;
  notas: string;
}

type Accent = "amber" | "blue";

const ACCENT: Record<Accent, string> = {
  amber: "focus:border-amber-400 focus:ring-4 focus:ring-amber-50",
  blue: "focus:border-blue-400 focus:ring-4 focus:ring-blue-50",
};

const BTN_HOVER: Record<Accent, string> = {
  amber: "hover:bg-amber-500",
  blue: "hover:bg-blue-600",
};

const INFO = {
  alert: { box: "bg-blue-50 border-blue-100 text-blue-800 italic", icon: AlertCircle },
  info: { box: "bg-amber-50 border-amber-100 text-amber-800", icon: Info },
} as const;

interface PickupFormProps {
  accent: Accent;
  infoVariant: keyof typeof INFO;
  infoText: string;
  value: PickupFormState;
  onChange: (patch: Partial<PickupFormState>) => void;
  /** Mostrar campos "¿Qué donas?" / cantidad (panel donante). */
  showProductFields?: boolean;
  /** Etiquetas sobre fecha/horario (panel beneficiario). */
  withFieldLabels?: boolean;
  submitLabel: string;
  submittingLabel?: string;
  isSubmitting: boolean;
  onSubmit: () => void;
}

/**
 * Formulario de recogida/entrega compartido entre el panel de donante
 * (recogida) y el de beneficiario (entrega), parametrizado por color y campos.
 */
export function PickupForm({
  accent,
  infoVariant,
  infoText,
  value,
  onChange,
  showProductFields = false,
  withFieldLabels = false,
  submitLabel,
  submittingLabel,
  isSubmitting,
  onSubmit,
}: PickupFormProps) {
  const input = `w-full p-4 bg-slate-50 border border-slate-200 rounded-xl outline-none transition-all ${ACCENT[accent]}`;
  const InfoIcon = INFO[infoVariant].icon;

  return (
    <>
      <div className="space-y-4">
        <div
          className={`p-4 border rounded-2xl flex gap-3 text-sm ${INFO[infoVariant].box}`}
        >
          <InfoIcon size={20} className="shrink-0" />
          <span className="font-medium">{infoText}</span>
        </div>

        {showProductFields && (
          <div className="grid grid-cols-2 gap-4">
            <input
              placeholder="¿Qué donas?"
              value={value.tipo_producto ?? ""}
              onChange={(e) => onChange({ tipo_producto: e.target.value })}
              className={`${input} font-medium`}
            />
            <input
              placeholder="Cantidad (ej: 2 bolsas)"
              value={value.cantidad ?? ""}
              onChange={(e) => onChange({ cantidad: e.target.value })}
              className={input}
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <input
            placeholder="Ciudad"
            value={value.ciudad}
            onChange={(e) => onChange({ ciudad: e.target.value })}
            className={`${input} font-medium`}
          />
          <input
            placeholder="Código Postal"
            value={value.codigo_postal}
            onChange={(e) => onChange({ codigo_postal: e.target.value })}
            className={`${input} font-medium`}
          />
        </div>

        <input
          placeholder="Dirección completa (Calle, portal, piso...)"
          value={value.direccion}
          onChange={(e) => onChange({ direccion: e.target.value })}
          className={input}
        />

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            {withFieldLabels && (
              <label className="text-[10px] uppercase font-bold text-slate-400 ml-2">¿Cuándo?</label>
            )}
            <input
              type="date"
              value={value.fecha}
              onChange={(e) => onChange({ fecha: e.target.value })}
              className={`${input} text-slate-600`}
            />
          </div>
          <div className="space-y-1">
            {withFieldLabels && (
              <label className="text-[10px] uppercase font-bold text-slate-400 ml-2">Horario</label>
            )}
            <input
              placeholder="Horario preferido"
              value={value.horario}
              onChange={(e) => onChange({ horario: e.target.value })}
              className={input}
            />
          </div>
        </div>

        <textarea
          placeholder="Notas (portal, código, teléfono...)"
          value={value.notas}
          onChange={(e) => onChange({ notas: e.target.value })}
          className={`${input} h-20 resize-none`}
        />
      </div>

      <button
        onClick={onSubmit}
        disabled={isSubmitting}
        className={`w-full mt-6 bg-slate-900 text-white py-4 rounded-2xl font-bold text-lg ${BTN_HOVER[accent]} transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-xl`}
      >
        {isSubmitting ? <Loader2 className="animate-spin" size={24} /> : <Check size={24} />}
        {isSubmitting ? (submittingLabel ?? submitLabel) : submitLabel}
      </button>
    </>
  );
}
