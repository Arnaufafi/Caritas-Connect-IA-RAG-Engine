import { fetchJson } from "./client";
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

export const createVolunteerProfile = (profile: VolunteerProfileInput) =>
  fetchJson<SaveProfileResponse>("/profiles/volunteer", {
    method: "POST",
    body: profile,
  });

export const createDonorProfile = (profile: DonorProfileInput) =>
  fetchJson<SaveProfileResponse>("/profiles/donor", {
    method: "POST",
    body: profile,
  });

export const createBeneficiaryProfile = (profile: BeneficiaryProfileInput) =>
  fetchJson<SaveProfileResponse>("/profiles/beneficiary", {
    method: "POST",
    body: profile,
  });

export const getVolunteerProfile = (id: string) =>
  fetchJson<VolunteerProfile>(`/profiles/volunteer/${id}`);

export const getDonorProfile = (id: string) =>
  fetchJson<DonorProfile>(`/profiles/donor/${id}`);

// NOTA: el backend actual no expone GET /profiles/beneficiary/{id} (404).
// Se mantiene por paridad con el frontend; el llamador tolera el fallo.
export const getBeneficiaryProfile = (id: string) =>
  fetchJson<BeneficiaryProfile>(`/profiles/beneficiary/${id}`);
