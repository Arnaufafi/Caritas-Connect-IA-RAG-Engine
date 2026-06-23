import { Heart } from "lucide-react";

/** Banner rojo "Tu tiempo y recursos cambian vidas". */
export function WhyCollaborateSection() {
  return (
    <section className="bg-red-600 text-white py-24 px-8 relative overflow-hidden mt-12 border-y border-red-700">
      <div className="max-w-4xl mx-auto text-center relative z-10">
        <Heart size={56} className="mx-auto mb-8 text-red-200 opacity-80" fill="currentColor" />
        <h2 className="text-4xl md:text-6xl font-black mb-8 tracking-tighter">
          Tu tiempo y recursos cambian vidas.
        </h2>
        <p className="text-xl md:text-2xl text-red-100 font-medium leading-relaxed max-w-3xl mx-auto">
          Cada día, cientos de familias en nuestra comunidad se enfrentan a situaciones difíciles. No
          se trata solo de donar cajas o hacer recados, se trata de{" "}
          <strong>devolver la esperanza</strong> y construir una red de solidaridad real impulsada por
          tecnología y empatía.
        </p>
      </div>
      <div className="absolute top-[-50%] left-[-10%] w-96 h-96 bg-red-500 rounded-full blur-3xl opacity-40 pointer-events-none"></div>
      <div className="absolute bottom-[-50%] right-[-10%] w-96 h-96 bg-red-800 rounded-full blur-3xl opacity-40 pointer-events-none"></div>
    </section>
  );
}
