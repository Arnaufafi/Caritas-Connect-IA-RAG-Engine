import { PackageOpen } from "lucide-react";

const STEPS = [
  {
    title: "Limpia y Clasifica",
    text: "Revisa que los alimentos no estén caducados y la ropa esté en buen estado.",
  },
  {
    title: "Crea la Solicitud",
    text: 'Usa los botones de "Contribuir" para avisar a los voluntarios de qué vas a donar.',
  },
  {
    title: "Entrega el Bulto",
    text: "Un voluntario pasará por tu casa o puedes llevarlo tú mismo a la sede.",
  },
];

/** Tutorial estático de 3 pasos para donar. */
export function DonationTutorial() {
  return (
    <section className="mb-16">
      <h2 className="text-2xl font-bold mb-6 text-slate-800 flex items-center gap-2">
        <PackageOpen className="text-amber-500" /> Tutorial de Donación
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-medium">
        {STEPS.map((step, idx) => (
          <div
            key={idx}
            className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden group hover:border-amber-400 transition-all"
          >
            <div className="absolute -right-4 -top-4 text-9xl font-black text-slate-50 group-hover:text-amber-50 transition-colors">
              {idx + 1}
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2 relative z-10">{step.title}</h3>
            <p className="text-slate-500 relative z-10">{step.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
