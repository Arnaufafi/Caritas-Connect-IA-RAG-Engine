import { supabase } from "@/lib/supabase";
import { triggerEmbedding } from "./embed";
import type {
  VolunteerProfile,
  DonorProfile,
  BeneficiaryProfile,
} from "@/lib/types";

export interface VolunteerProfileInput {
  id_usuario: string;
  nombre: string;
  ciudad: string;
  edad: number;
  descripcion_habilidades: string;
}

export interface DonorProfileInput {
  id_usuario: string;
  nombre: string;
  tipo_donante: string;
  ciudad: string;
  descripcion: string;
  preferencias_donacion: string[];
}

export interface BeneficiaryProfileInput {
  id_usuario: string;
  estado_ficha: string;
  resumen_situacion: string;
  condiciones_vivienda: string;
}

interface SaveProfileResponse {
  status: string;
  id: string;
}

// NOTA (demo): los perfiles creados desde la web no llevan `embedding` (no se
// puede calcular MiniLM en el navegador y HF está bloqueado), así que sus
// recomendaciones saldrán vacías. Los usuarios del seed sí tienen vector.

export async function createVolunteerProfile(
  p: VolunteerProfileInput,
): Promise<SaveProfileResponse> {
  const { error } = await supabase.from("voluntarios").upsert({
    id_voluntario: p.id_usuario,
    nombre: p.nombre,
    ciudad: p.ciudad,
    edad: p.edad,
    descripcion_habilidades: p.descripcion_habilidades,
  });
  if (error) throw error;
  await supabase.rpc("set_user_role", { p_id: p.id_usuario, p_role: "Voluntario" });
  triggerEmbedding("voluntarios", p.id_usuario);
  return { status: "OK", id: p.id_usuario };
}

export async function createDonorProfile(
  p: DonorProfileInput,
): Promise<SaveProfileResponse> {
  const { error } = await supabase.from("donantes").upsert({
    id_donante: p.id_usuario,
    nombre: p.nombre,
    tipo_donante: p.tipo_donante,
    ciudad: p.ciudad,
    descripcion: p.descripcion,
    preferencias_donacion: p.preferencias_donacion,
  });
  if (error) throw error;
  await supabase.rpc("set_user_role", { p_id: p.id_usuario, p_role: "Donante" });
  triggerEmbedding("donantes", p.id_usuario);
  return { status: "OK", id: p.id_usuario };
}

export async function createBeneficiaryProfile(
  p: BeneficiaryProfileInput,
): Promise<SaveProfileResponse> {
  const { error } = await supabase.from("beneficiarios").upsert({
    id_beneficiario: p.id_usuario,
    estado_ficha: p.estado_ficha,
    resumen_situacion: p.resumen_situacion,
    condiciones_vivienda: p.condiciones_vivienda,
  });
  if (error) throw error;
  await supabase.rpc("set_user_role", { p_id: p.id_usuario, p_role: "Beneficiario" });
  triggerEmbedding("beneficiarios", p.id_usuario);
  return { status: "OK", id: p.id_usuario };
}

export async function getVolunteerProfile(id: string): Promise<VolunteerProfile> {
  const { data } = await supabase
    .from("voluntarios").select("*").eq("id_voluntario", id).maybeSingle();
  return (data ?? {}) as VolunteerProfile;
}

export async function getDonorProfile(id: string): Promise<DonorProfile> {
  const { data } = await supabase
    .from("donantes").select("*").eq("id_donante", id).maybeSingle();
  return (data ?? {}) as DonorProfile;
}

// `beneficiarios` no es legible por anon (datos confidenciales). El autofill de
// ciudad/CP se omite a propósito; sus recomendaciones se leen vía la función rag.
export async function getBeneficiaryProfile(_id: string): Promise<BeneficiaryProfile> {
  return {} as BeneficiaryProfile;
}
