"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import { useUserActivity } from "@/hooks/useUserActivity";
import { login, signup } from "@/lib/api/auth";
import {
  createVolunteerProfile,
  createDonorProfile,
  createBeneficiaryProfile,
} from "@/lib/api/profiles";
import { ROLE_NAMES } from "@/lib/roles";
import type { RoleId, User } from "@/lib/types";

import { Navbar } from "@/components/ui/Navbar";
import { Spinner } from "@/components/ui/Spinner";
import { Hero } from "@/components/landing/Hero";
import { InclusivitySection } from "@/components/landing/InclusivitySection";
import { WhyCollaborateSection } from "@/components/landing/WhyCollaborateSection";
import { Footer } from "@/components/landing/Footer";
import { AuthView, type AuthMode } from "@/components/auth/AuthView";
import { Dashboard } from "@/components/dashboard/Dashboard";
import { ProfileForm } from "@/components/dashboard/ProfileForm";
import { ProfileModal } from "@/components/dashboard/ProfileModal";

type View = "landing" | "auth" | "dashboard" | "profile_form";

export default function CaritasApp() {
  const router = useRouter();
  const { user, setUser, isChecking, logout } = useAuth();
  const { activity, cancel, complete } = useUserActivity(user?.id_usuario);

  const [view, setView] = useState<View>("landing");
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [selectedRole, setSelectedRole] = useState<RoleId | "">("");
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  // Al resolver la sesión inicial, si hay usuario abrimos el dashboard (una vez).
  const didInit = useRef(false);
  useEffect(() => {
    if (isChecking || didInit.current) return;
    didInit.current = true;
    if (user) setView("dashboard");
  }, [isChecking, user]);

  const handleAuth = async (email: string, password: string) => {
    try {
      const data =
        authMode === "login" ? await login(email) : await signup(email, password);
      setUser(data.user);
      setView("dashboard");
    } catch {
      alert("Error de conexión");
    }
  };

  const handleDemoLogin = async (email: string) => {
    try {
      const data = await login(email);
      setUser(data.user);
      setView("dashboard");
    } catch {
      alert("No se pudo entrar con el usuario demo.");
    }
  };

  const handleLogout = () => {
    logout();
    setView("landing");
  };

  const handleSelectRole = (roleId: RoleId) => {
    if (user?.rol?.includes(ROLE_NAMES[roleId])) {
      router.push(`/${roleId}`);
    } else {
      setSelectedRole(roleId);
      setView("profile_form");
    }
  };

  const updateForm = (patch: Record<string, string>) =>
    setFormData((prev) => ({ ...prev, ...patch }));

  const saveProfile = async () => {
    if (!user || !selectedRole) return;
    try {
      if (selectedRole === "volunteer") {
        await createVolunteerProfile({
          id_usuario: user.id_usuario,
          nombre: formData.nombre,
          ciudad: formData.ciudad,
          edad: parseInt(formData.edad, 10),
          descripcion_habilidades: formData.descripcion_habilidades,
        });
      } else if (selectedRole === "donor") {
        await createDonorProfile({
          id_usuario: user.id_usuario,
          nombre: formData.nombre,
          ciudad: formData.ciudad,
          tipo_donante: formData.tipo_donante || "Particular",
          descripcion: formData.descripcion,
          preferencias_donacion: formData.preferencias_donacion?.split(",") ?? [],
        });
      } else {
        await createBeneficiaryProfile({
          id_usuario: user.id_usuario,
          estado_ficha: "Activa",
          resumen_situacion: formData.resumen_situacion,
          condiciones_vivienda: formData.condiciones_vivienda,
        });
      }

      const updatedRoles = [
        ...new Set([...(user.rol ?? []), ROLE_NAMES[selectedRole]]),
      ].filter((r) => r !== "Pendiente");
      setUser({ ...user, rol: updatedRoles } as User);
      setView("dashboard");
    } catch {
      alert("Error al guardar");
    }
  };

  if (isChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size={48} className="text-red-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fafafa] font-sans text-slate-900 flex flex-col">
      <Navbar
        onLogoClick={() => setView(user ? "dashboard" : "landing")}
        right={
          user && (
            <div className="flex items-center gap-4">
              <button
                onClick={() => setIsProfileModalOpen(true)}
                className="hidden md:inline text-sm font-bold text-slate-600 bg-slate-100 px-4 py-2 rounded-full hover:bg-slate-200 transition-colors"
                title="Ver perfil"
              >
                👤 {user.email}
              </button>
              <button
                onClick={handleLogout}
                className="text-slate-400 hover:text-red-600 font-bold transition-colors flex items-center gap-2"
              >
                <LogOut size={18} /> Salir
              </button>
            </div>
          )
        }
      />

      {view === "landing" && (
        <div className="flex flex-col w-full flex-grow">
          <Hero
            onRegister={() => {
              setAuthMode("signup");
              setView("auth");
            }}
            onLogin={() => {
              setAuthMode("login");
              setView("auth");
            }}
            onDemoLogin={handleDemoLogin}
          />
          <InclusivitySection />
        </div>
      )}

      {view === "auth" && (
        <AuthView
          mode={authMode}
          onModeChange={setAuthMode}
          onSubmit={handleAuth}
          onBack={() => setView("landing")}
        />
      )}

      {view === "dashboard" && (
        <div className="w-full flex-grow">
          <Dashboard
            user={user}
            activity={activity}
            onSelectRole={handleSelectRole}
            onCancel={cancel}
            onComplete={complete}
          />
          <InclusivitySection />
          <WhyCollaborateSection />
        </div>
      )}

      {view === "profile_form" && selectedRole && (
        <ProfileForm
          role={selectedRole}
          onChange={updateForm}
          onSave={saveProfile}
          onBack={() => setView("dashboard")}
        />
      )}

      <ProfileModal
        open={isProfileModalOpen}
        user={user}
        onClose={() => setIsProfileModalOpen(false)}
        onGoAdmin={() => {
          setIsProfileModalOpen(false);
          router.push("/admin");
        }}
      />

      <Footer />
    </div>
  );
}
