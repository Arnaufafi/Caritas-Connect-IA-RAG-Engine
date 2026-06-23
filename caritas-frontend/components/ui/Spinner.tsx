import { Loader2 } from "lucide-react";

interface SpinnerProps {
  size?: number;
  className?: string;
}

/** Spinner base (icono Loader2 girando). */
export function Spinner({ size = 24, className = "" }: SpinnerProps) {
  return <Loader2 className={`animate-spin ${className}`} size={size} />;
}

interface LoadingBlockProps {
  message?: string;
  /** Color del spinner (clase Tailwind). */
  color?: string;
}

/** Bloque centrado de carga con mensaje opcional. */
export function LoadingBlock({ message, color = "text-red-500" }: LoadingBlockProps) {
  return (
    <div className="flex flex-col items-center justify-center flex-1 gap-3 py-10 text-slate-400">
      <Spinner size={32} className={color} />
      {message && <p className="text-sm font-medium">{message}</p>}
    </div>
  );
}
