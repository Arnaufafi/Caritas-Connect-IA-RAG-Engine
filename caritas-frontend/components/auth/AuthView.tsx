"use client";

import { useState } from "react";
import { Heart, ArrowRight, Undo2 } from "lucide-react";

export type AuthMode = "login" | "signup";

interface AuthViewProps {
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  onSubmit: (email: string, password: string) => void;
  onBack: () => void;
}

/** Pantalla de login / registro (glassmorphism con imagen de fondo). */
export function AuthView({ mode, onModeChange, onSubmit, onBack }: AuthViewProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <div className="relative flex-grow flex items-center justify-center min-h-[90vh] px-6 overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center transition-all duration-1000 scale-105"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?q=80&w=2000&auto=format&fit=crop')`,
          filter: "brightness(0.6)",
        }}
      ></div>

      <div className="relative z-10 w-full max-w-md animate-in fade-in zoom-in-95 duration-500">
        <div className="bg-white/90 backdrop-blur-xl p-10 rounded-[3rem] shadow-[0_20px_50px_rgba(0,0,0,0.3)] border border-white/20">
          <button
            onClick={onBack}
            className="mb-8 flex items-center gap-2 text-slate-400 hover:text-red-600 font-bold transition-colors text-sm group"
          >
            <Undo2 size={16} className="group-hover:-translate-x-1 transition-transform" /> Volver al inicio
          </button>

          <div className="text-center mb-10">
            <div className="bg-red-600 w-16 h-16 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-red-500/40">
              <Heart className="text-white" size={32} fill="currentColor" />
            </div>
            <h2 className="text-4xl font-black text-slate-900 tracking-tight">
              {mode === "login" ? "Bienvenido" : "Crear Cuenta"}
            </h2>
            <p className="text-slate-500 mt-2 font-medium">
              {mode === "login" ? "Accede a tu panel solidario" : "Únete a la red de ayuda"}
            </p>
          </div>

          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase ml-4 tracking-widest">
                Correo Electrónico
              </label>
              <input
                type="email"
                placeholder="ejemplo@correo.com"
                value={email}
                className="w-full p-4 bg-slate-100/50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-red-400 focus:bg-white transition-all font-medium"
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase ml-4 tracking-widest">
                Contraseña
              </label>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                className="w-full p-4 bg-slate-100/50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-red-400 focus:bg-white transition-all font-medium"
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button
              onClick={() => onSubmit(email, password)}
              className="w-full py-5 bg-slate-900 text-white rounded-2xl font-black text-xl shadow-xl hover:bg-red-600 transition-all hover:-translate-y-1 active:scale-95 mt-6 flex items-center justify-center gap-3"
            >
              {mode === "login" ? "Entrar ahora" : "Empezar ya"}
              <ArrowRight size={20} />
            </button>

            <div className="pt-6 text-center">
              <p className="text-sm font-bold text-slate-400">
                {mode === "login" ? "¿Aún no tienes cuenta?" : "¿Ya eres miembro?"}
                <span
                  className="ml-2 text-red-600 cursor-pointer hover:underline"
                  onClick={() => onModeChange(mode === "login" ? "signup" : "login")}
                >
                  {mode === "login" ? "Regístrate" : "Inicia sesión"}
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
