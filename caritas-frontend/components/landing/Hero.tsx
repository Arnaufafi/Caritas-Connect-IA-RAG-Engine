"use client";

import { Sparkles } from "lucide-react";
import { DemoLogin } from "@/components/auth/DemoLogin";
import { APP_NAME } from "@/lib/brand";

interface HeroProps {
  onRegister: () => void;
  onLogin: () => void;
  onDemoLogin: (email: string) => void;
}

/** Cabecera de la landing con imagen de fondo, aviso de demo y CTAs. */
export function Hero({ onRegister, onLogin, onDemoLogin }: HeroProps) {
  return (
    <section className="relative z-20 h-[88vh] flex items-center px-8 md:px-20">
      {/* Fondo: recortado en su propio contenedor para no recortar el desplegable. */}
      <div className="absolute inset-0 overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center transition-transform duration-1000 scale-105"
          style={{
            backgroundImage: `url('https://images.pexels.com/photos/6994963/pexels-photo-6994963.jpeg')`,
            filter: "brightness(0.4) contrast(1.1)",
          }}
        ></div>
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#fafafa]"></div>
      </div>

      <div className="relative z-10 max-w-4xl animate-in fade-in slide-in-from-left-8 duration-700">
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-4 py-2 rounded-full border border-white/20 w-fit">
            <Sparkles size={18} className="text-red-400" />
            <span className="text-white text-xs font-black uppercase tracking-[0.2em]">
              IA Social • Tarragona
            </span>
          </div>
          <div className="flex items-center gap-2 bg-amber-400/20 backdrop-blur-md px-4 py-2 rounded-full border border-amber-300/40 w-fit">
            <span className="text-amber-100 text-xs font-black uppercase tracking-[0.15em]">
              🧪 Versión demo · datos de prueba
            </span>
          </div>
        </div>

        <h1 className="text-6xl md:text-8xl font-black mb-6 leading-[0.85] tracking-tighter text-white">
          Comunidad <br />
          <span className="text-red-600">{APP_NAME}</span>
        </h1>

        <p className="text-xl md:text-2xl text-slate-200 mb-8 max-w-2xl font-medium leading-tight">
          Gestión inteligente de ayuda social potenciada por{" "}
          <span className="text-white font-bold border-b-4 border-red-600">
            Inteligencia Artificial.
          </span>
        </p>

        <div className="flex flex-wrap gap-4 mb-6">
          <button
            onClick={onRegister}
            className="px-10 py-5 bg-red-600 rounded-full font-black text-lg text-white hover:bg-red-500 transition-all shadow-[0_15px_40px_-10px_rgba(220,38,38,0.5)] hover:-translate-y-1"
          >
            Registrarme
          </button>
          <button
            onClick={onLogin}
            className="px-10 py-5 bg-white/10 border-2 border-white/30 backdrop-blur-md rounded-full font-black text-lg text-white hover:bg-white hover:text-black transition-all hover:-translate-y-1"
          >
            Entrar
          </button>
        </div>

        <DemoLogin onSelect={onDemoLogin} />
        <p className="text-slate-300 text-sm mt-3 font-medium">
          ¿Solo quieres echar un vistazo? Entra con un perfil ya configurado, sin registrarte.
        </p>
      </div>
    </section>
  );
}
