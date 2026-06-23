import { fetchJson } from "./client";
import type { User } from "@/lib/types";

export interface LoginResponse {
  token: string;
  user: User;
}

export interface SignupResponse {
  message: string;
  id_usuario: string;
  user: User;
}

/** Nota: el backend actual no valida la contraseña en login (auth simulada). */
export function login(email: string) {
  return fetchJson<LoginResponse>("/auth/login", {
    method: "POST",
    body: { email },
  });
}

export function signup(email: string, password: string, rol: string[] = ["Pendiente"]) {
  return fetchJson<SignupResponse>("/auth/signup", {
    method: "POST",
    body: { email, password, rol },
  });
}
