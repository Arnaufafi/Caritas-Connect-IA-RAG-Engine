import { fetchJson } from "./client";
import type { EventItem } from "@/lib/types";

export interface EventCreateInput {
  titulo: string;
  ciudad: string;
  fecha: string;
  horario: string;
  codigo_postal: string;
  plazas_disponibles: number;
  descripcion_detallada: string;
  id_creador?: string;
}

export interface SubscribeInput {
  id_usuario: string;
  id_evento: string;
  email: string;
  titulo_evento: string;
  ciudad: string;
}

export const getAllEvents = () =>
  fetchJson<{ eventos: EventItem[] }>("/api/events");

export const getMapEvents = () =>
  fetchJson<{ eventos_mapa: EventItem[] }>("/api/events/map");

export const getCityEvents = (ciudad: string) =>
  fetchJson<{ eventos: EventItem[] }>(`/api/events/city/${encodeURIComponent(ciudad)}`);

export const createEvent = (event: EventCreateInput) =>
  fetchJson<{ status: string; evento: EventItem }>("/api/events/create", {
    method: "POST",
    body: event,
  });

export const subscribeToEvent = (input: SubscribeInput) =>
  fetchJson<{ status: string; gcal_link?: string }>("/api/events/subscribe", {
    method: "POST",
    body: input,
  });

export const completeEvent = (id_evento: string) =>
  fetchJson<{ status: string }>("/api/events/complete", {
    method: "POST",
    body: { id_evento },
  });
