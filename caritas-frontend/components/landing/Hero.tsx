"use client";

import { Sparkles } from "lucide-react";

interface HeroProps {
  onRegister: () => void;
  onLogin: () => void;
}

/** Cabecera de la landing con imagen de fondo y CTAs de registro/login. */
export function Hero({ onRegister, onLogin }: HeroProps) {
  return (
    <section className="relative h-[85vh] flex items-center px-8 md:px-20 overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center transition-transform duration-1000 scale-105"
        style={{
          backgroundImage: `url('https://images.pexels.com/photos/6994963/pexels-photo-6994963.jpeg')`,
          filter: "brightness(0.4) contrast(1.1)",
        }}
      ></div>
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#fafafa]"></div>

      <div className="max-w-4xl z-10 animate-in fade-in slide-in-from-left-8 duration-700">
        <div className="flex items-center gap-3 mb-6 bg-white/10 backdrop-blur-md self-start px-4 py-2 rounded-full border border-white/20 w-fit">
          <Sparkles size={18} className="text-red-400" />
          <span className="text-white text-xs font-black uppercase tracking-[0.2em]">
            IA Social • Tarragona
          </span>
        </div>

        <h1 className="text-7xl md:text-9xl font-black mb-8 leading-[0.85] tracking-tighter text-white">
          Comunidad <br />
          <span className="text-red-600">Cáritas</span>
        </h1>

        <p className="text-xl md:text-3xl text-slate-200 mb-12 max-w-2xl font-medium leading-tight">
          Gestión inteligente de ayuda social potenciada por{" "}
          <span className="text-white font-bold border-b-4 border-red-600">
            Inteligencia Artificial.
          </span>
        </p>

        <div className="flex flex-wrap gap-6">
          <button
            onClick={onRegister}
            className="px-12 py-6 bg-red-600 rounded-full font-black text-xl text-white hover:bg-red-500 transition-all shadow-[0_15px_40px_-10px_rgba(220,38,38,0.5)] hover:-translate-y-1"
          >
            Registrarme
          </button>
          <button
            onClick={onLogin}
            className="px-12 py-6 bg-white/10 border-2 border-white/30 backdrop-blur-md rounded-full font-black text-xl text-white hover:bg-white hover:text-black transition-all hover:-translate-y-1"
          >
            Entrar
          </button>
        </div>
      </div>
    </section>
  );
}
