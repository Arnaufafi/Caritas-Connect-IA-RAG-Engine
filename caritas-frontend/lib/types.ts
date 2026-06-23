/**
 * Tipos de dominio de Caritas Connect.
 *
 * El backend actual (mock de DynamoDB) devuelve diccionarios laxos, por eso
 * varias entidades mantienen campos opcionales + una firma de índice para
 * tolerar claves extra. Al migrar a Supabase se podrán endurecer.
 */

export type Role = "Voluntario" | "Donante" | "Beneficiario" | "Pendiente";
export type RoleId = "volunteer" | "donor" | "beneficiary";

export interface User {
  id_usuario: string;
  email: string;
  rol?: string[];
  fecha_registro?: string;
}

export interface VolunteerProfile {
  id_voluntario?: string;
  nombre?: string;
  ciudad?: string;
  edad?: number | string;
  descripcion_habilidades?: string;
  [key: string]: unknown;
}

export interface DonorProfile {
  id_donante?: string;
  nombre?: string;
  tipo_donante?: string;
  ciudad?: string;
  descripcion?: string;
  codigo_postal?: string;
  preferencias_donacion?: string[];
  [key: string]: unknown;
}

export interface BeneficiaryProfile {
  id_beneficiario?: string;
  estado_ficha?: string;
  resumen_situacion?: string;
  condiciones_vivienda?: string;
  ciudad?: string;
  codigo_postal?: string;
  [key: string]: unknown;
}

/** Evento genérico. Se reutiliza para catálogo, mapa y recomendaciones. */
export interface EventItem {
  id_evento?: string;
  titulo?: string;
  nombre?: string; // algunas respuestas de IA usan 'nombre'
  ciudad?: string;
  fecha?: string;
  horario?: string;
  codigo_postal?: string;
  plazas_disponibles?: number | string;
  plazas_totales?: number | string;
  descripcion_detallada?: string;
  id_creador?: string;
  estado?: string;
  lat?: number;
  lng?: number;
  justification?: string; // presente cuando viene del motor de IA
  match_percentage?: number | string;
  [key: string]: unknown;
}

export interface VolunteerRecommendation {
  id_evento?: string;
  titulo?: string;
  match_percentage?: number | string;
  justification?: string;
  horario?: string;
  plazas_disponibles?: number | string;
  plazas_totales?: number | string;
  [key: string]: unknown;
}

export interface SearchRecommendation {
  id_actividad?: string;
  id_evento?: string;
  nombre?: string;
  titulo?: string;
  descripcion_detallada?: string;
  fecha?: string;
  horario?: string;
  justification?: string;
  plazas_disponibles?: number | string;
  plazas_totales?: number | string;
  [key: string]: unknown;
}

export interface SearchResponse {
  requiere_clarificacion?: boolean;
  pregunta_clarificacion?: string;
  recomendaciones?: SearchRecommendation[];
}

export interface Campaign {
  id_campana?: string;
  titulo?: string;
  match_percentage?: number | string;
  justification?: string;
  [key: string]: unknown;
}

export interface AssignedObject {
  id_objeto?: string;
  nombre: string;
  justification?: string;
}

export interface RecommendedEvent {
  id_evento?: string;
  titulo?: string;
  justification?: string;
}

export interface InventoryItem {
  id_objeto?: string;
  nombre: string;
  categoria?: string;
  descripcion?: string;
  stock?: number | string;
  [key: string]: unknown;
}

/** Sede de Cáritas (columnas snake_case del esquema Supabase). */
export interface Sede {
  id_sede?: string;
  nombre?: string;
  direccion?: string;
  codigo_postal?: string;
  poblacio?: string;
  email?: string;
  horario?: string;
  latitud?: number;
  longitud?: number;
  [key: string]: unknown;
}

export interface ActivityItem {
  id: string;
  titulo: string;
  fecha: string;
  tipo?: string;
  estado: string;
}

export interface UserActivity {
  voluntariado: ActivityItem[];
  donaciones: ActivityItem[];
  solicitudes: ActivityItem[];
}

/** Tipo que espera el endpoint de cancelación (`/api/user/activity/cancel`). */
export type CancelType = "voluntariado" | "donacion" | "solicitud";
