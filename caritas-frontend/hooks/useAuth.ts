"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@/lib/types";

const STORAGE_KEY = "caritas_user";

interface UseAuthOptions {
  /** Redirige a "/" si no hay sesión (paneles de rol). El hub lo deja en false. */
  redirectIfMissing?: boolean;
}

/**
 * Sesión basada en `localStorage` (auth simulada del hackathon).
 * Centraliza el patrón duplicado en las 5 páginas.
 */
export function useAuth({ redirectIfMissing = false }: UseAuthOptions = {}) {
  const router = useRouter();
  const [user, setUserState] = useState<User | null>(null);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setUserState(JSON.parse(stored) as User);
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    } else if (redirectIfMissing) {
      router.push("/");
    }
    setIsChecking(false);
  }, [redirectIfMissing, router]);

  /** Guarda en estado + localStorage (login, alta de perfil, etc.). */
  const setUser = useCallback((next: User) => {
    setUserState(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setUserState(null);
    router.push("/");
  }, [router]);

  return { user, setUser, isChecking, logout };
}
