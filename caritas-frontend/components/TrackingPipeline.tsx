interface TrackingPipelineProps {
  estado: string;
}

const STEPS = [
  { label: "Recibido", active: "text-blue-600", dot: "bg-blue-100" },
  { label: "En Camino", active: "text-amber-600", dot: "bg-amber-100" },
  { label: "Entregado", active: "text-green-600", dot: "bg-green-100" },
] as const;

const BARS = ["bg-amber-400", "bg-green-500"] as const;

/**
 * Pipeline visual Recibido → En Camino → Entregado.
 * Fuente única (antes duplicado en el hub y en el panel de donante con
 * lógicas de pasos divergentes; aquí se unifica).
 */
export function TrackingPipeline({ estado }: TrackingPipelineProps) {
  const step =
    estado === "Completado" || estado === "Entregado"
      ? 3
      : estado === "En Camino"
        ? 2
        : 1;

  return (
    <div className="flex items-center justify-between w-full mt-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.05)]">
      {STEPS.map((s, i) => {
        const n = i + 1;
        const reached = step >= n;
        return (
          <div key={s.label} className="contents">
            <div
              className={`flex flex-col items-center ${reached ? s.active : "text-slate-300"}`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black ${reached ? s.dot : "bg-slate-100"}`}
              >
                {n}
              </div>
              <span className="text-[9px] font-bold mt-2 uppercase tracking-widest">
                {s.label}
              </span>
            </div>
            {i < BARS.length && (
              <div
                className={`flex-1 h-1 mx-2 rounded-full transition-colors duration-500 ${step >= n + 1 ? BARS[i] : "bg-slate-100"}`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
