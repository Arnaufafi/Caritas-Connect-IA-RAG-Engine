import { supabase } from "@/lib/supabase";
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

/** Login simple por email (sin contraseña), vía RPC SECURITY DEFINER. */
export async function login(email: string): Promise<LoginResponse> {
  const { data, error } = await supabase.rpc("login_by_email", { p_email: email });
  if (error) throw error;
  if (!data) throw new Error("Usuario no encontrado");
  return { token: "demo", user: data as User };
}

export async function signup(
  email: string,
  password: string,
  rol: string[] = ["Pendiente"],
): Promise<SignupResponse> {
  const { data, error } = await supabase.rpc("signup_user", {
    p_email: email,
    p_password: password,
    p_rol: rol,
  });
  if (error) throw error;
  const user = data as User;
  return { message: "OK", id_usuario: user.id_usuario, user };
}
