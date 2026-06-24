"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Heart, LogOut, ArrowLeft } from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import { MOCK_ADMIN_USERS } from "@/lib/admin-mock";
import { APP_NAME } from "@/lib/brand";
import { Spinner } from "@/components/ui/Spinner";
import { PasswordGate } from "@/components/admin/PasswordGate";
import { StatCards } from "@/components/admin/StatCards";
import { AdminTabs, type AdminTab, type AdminAction } from "@/components/admin/AdminTabs";

// TODO (Fase 2): sustituir por autenticación de admin real (Supabase Auth + rol).
const ADMIN_PASSWORD = "1234";

export default function AdminPanel() {
  const router = useRouter();
  const { user, isChecking, logout } = useAuth({ redirectIfMissing: true });

  const [isPasswordVerified, setIsPasswordVerified] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [selectedTab, setSelectedTab] = useState<AdminTab>("users");
  const [searchQuery, setSearchQuery] = useState("");

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput === ADMIN_PASSWORD) {
      setIsPasswordVerified(true);
      setPasswordError("");
    } else {
      setPasswordError("Contraseña incorrecta");
      setPasswordInput("");
    }
  };

  const handleUserAction = (userId: string, action: AdminAction) => {
    // TODO (Fase 2): conectar con el backend para aprobar/rechazar/suspender.
    alert(`Acción "${action}" aplicada al usuario ${userId}`);
  };

  if (isChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size={48} className="text-red-600" />
      </div>
    );
  }
  if (!user) return null;

  if (!isPasswordVerified) {
    return (
      <PasswordGate
        value={passwordInput}
        onChange={setPasswordInput}
        onSubmit={handlePasswordSubmit}
        error={passwordError}
        onBack={() => router.push("/")}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      <nav className="flex items-center justify-between px-8 py-4 bg-white border-b border-gray-100 sticky top-0 z-50 shadow-sm">
        <button
          onClick={() => router.push("/")}
          className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition"
        >
          <Heart className="text-red-600" size={32} fill="currentColor" />
          <span className="text-2xl font-black text-red-700 tracking-tighter">{APP_NAME} Admin</span>
        </button>
        <div className="flex items-center gap-4">
          <span className="text-sm text-slate-500 font-bold">{user.email}</span>
          <button
            onClick={logout}
            className="text-slate-400 hover:text-red-600 font-bold transition-colors flex items-center gap-2"
          >
            <LogOut size={18} /> Salir
          </button>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto py-12 px-8">
        <header className="mb-12">
          <div className="flex items-center gap-3 mb-4">
            <button
              onClick={() => router.push("/")}
              className="flex items-center gap-2 text-slate-400 hover:text-red-600 font-bold transition"
            >
              <ArrowLeft size={20} /> Volver
            </button>
          </div>
          <h1 className="text-6xl font-black tracking-tighter">
            Panel de <span className="text-red-600">Administración</span>
          </h1>
          <p className="text-slate-400 font-medium mt-2">
            Gestión de usuarios, solicitudes y análisis.
          </p>
        </header>

        <StatCards users={MOCK_ADMIN_USERS} />
        <AdminTabs
          users={MOCK_ADMIN_USERS}
          selectedTab={selectedTab}
          onTabChange={setSelectedTab}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onAction={handleUserAction}
        />
      </div>
    </div>
  );
}
