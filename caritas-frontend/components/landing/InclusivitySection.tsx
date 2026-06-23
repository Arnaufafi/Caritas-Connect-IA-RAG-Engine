import { ShieldCheck, Users, Globe } from "lucide-react";

/** Sección "Un espacio seguro para todas las personas" (inclusión y género). */
export function InclusivitySection() {
  return (
    <section className="bg-white py-24 px-8 border-t border-slate-100">
      <div className="max-w-7xl mx-auto">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-4xl md:text-5xl font-black text-slate-900 mb-6 tracking-tight">
            Un espacio seguro para <span className="text-red-600">todas las personas</span>
          </h2>
          <p className="text-lg text-slate-500 leading-relaxed">
            Nuestra plataforma está diseñada bajo principios de equidad e inclusión plena.
            Garantizamos un entorno de respeto mutuo donde cada individuo —independientemente de su
            género, origen o situación social— tiene voz, valor y oportunidades.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-slate-50 p-8 rounded-[2rem] border border-slate-100 hover:border-red-200 transition-colors shadow-sm hover:shadow-md">
            <div className="w-14 h-14 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center mb-6">
              <ShieldCheck size={28} />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-3">Protección y Respeto</h3>
            <p className="text-slate-600 leading-relaxed text-sm">
              Tolerancia cero hacia cualquier forma de discriminación o acoso. Protegemos tu
              identidad y velamos por el bienestar físico y emocional de todos nuestros participantes.
            </p>
          </div>
          <div className="bg-slate-50 p-8 rounded-[2rem] border border-slate-100 hover:border-blue-200 transition-colors shadow-sm hover:shadow-md">
            <div className="w-14 h-14 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center mb-6">
              <Users size={28} />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-3">Igualdad Real de Oportunidades</h3>
            <p className="text-slate-600 leading-relaxed text-sm">
              Promovemos activamente la participación equitativa de mujeres, hombres y personas no
              binarias tanto en roles de liderazgo y voluntariado, como en la recepción de ayuda.
            </p>
          </div>
          <div className="bg-slate-50 p-8 rounded-[2rem] border border-slate-100 hover:border-emerald-200 transition-colors shadow-sm hover:shadow-md">
            <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mb-6">
              <Globe size={28} />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-3">Diversidad Transversal</h3>
            <p className="text-slate-600 leading-relaxed text-sm">
              Nuestra red de apoyo se hace más fuerte gracias a la pluralidad. Adaptamos nuestros
              recursos y nuestra IA para evitar sesgos y superar barreras culturales.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
