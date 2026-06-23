"use client";

import { Heart } from "lucide-react";

interface PasswordGateProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  error: string;
  onBack: () => void;
}

/** Pantalla de acceso al panel de administración. */
export function PasswordGate({ value, onChange, onSubmit, error, onBack }: PasswordGateProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-3xl p-12 border border-slate-100 shadow-2xl text-center">
          <div className="flex justify-center mb-6">
            <Heart className="text-red-600" size={48} fill="currentColor" />
          </div>
          <h1 className="text-4xl font-black tracking-tighter mb-2 text-black">
            Panel de Administración
          </h1>
          <p className="text-slate-400 font-medium mb-8">Ingresa la contraseña para continuar</p>

          <form onSubmit={onSubmit} className="space-y-6">
            <div>
              <input
                type="password"
                placeholder="Contraseña"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-4 focus:ring-red-50 font-bold text-lg"
                autoFocus
              />
              {error && <p className="text-red-600 font-bold mt-2">❌ {error}</p>}
            </div>

            <button
              type="submit"
              className="w-full py-4 bg-red-600 text-white rounded-2xl font-bold hover:bg-red-700 transition-colors"
            >
              Acceder
            </button>
          </form>

          <button
            onClick={onBack}
            className="w-full mt-4 py-3 text-slate-500 hover:text-slate-700 font-bold transition"
          >
            Volver al inicio
          </button>
        </div>
      </div>
    </div>
  );
}
