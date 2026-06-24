import { supabase } from "@/lib/supabase";
import { triggerEmbedding } from "./embed";
import { CITY_COORDS } from "@/lib/city-coords";
import { APP_NAME } from "@/lib/brand";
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

function buildGcalLink(titulo: string, ciudad: string): string {
  const text = encodeURIComponent(`❤ Voluntariado ${APP_NAME}: ${titulo}`);
  const details = encodeURIComponent(
    `Gracias por apuntarte como voluntario.\n\nActividad: ${titulo}\nLugar: ${ciudad}`,
  );
  const location = encodeURIComponent(ciudad);
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${text}&details=${details}&location=${location}`;
}

export async function getAllEvents() {
  const { data } = await supabase.from("eventos").select("*");
  return { eventos: (data ?? []) as EventItem[] };
}

export async function getMapEvents() {
  const { data } = await supabase.from("eventos").select("*");
  const eventos_mapa = (data ?? [])
    .filter((e) => typeof e.ciudad === "string" && CITY_COORDS[e.ciudad.trim()])
    .map((e) => {
      const c = CITY_COORDS[(e.ciudad as string).trim()];
      return {
        ...e,
        lat: c.lat + (Math.random() - 0.5) * 0.01,
        lng: c.lng + (Math.random() - 0.5) * 0.01,
      };
    });
  return { eventos_mapa: eventos_mapa as EventItem[] };
}

export async function getCityEvents(ciudad: string) {
  const { data } = await supabase.from("eventos").select("*").ilike("ciudad", ciudad);
  let eventos = (data ?? []) as EventItem[];
  if (eventos.length === 0) {
    // Salvavidas: si no hay eventos en su ciudad, devolvemos hasta 5 cualquiera.
    const { data: all } = await supabase.from("eventos").select("*").limit(5);
    eventos = (all ?? []) as EventItem[];
  } else {
    eventos = eventos.slice(0, 5);
  }
  return { eventos };
}

export async function createEvent(event: EventCreateInput) {
  const id_evento = `evt-${crypto.randomUUID().slice(0, 8)}`;
  const { data, error } = await supabase
    .from("eventos")
    .insert({ ...event, id_evento })
    .select()
    .maybeSingle();
  if (error) throw error;
  triggerEmbedding("eventos", id_evento);
  return { status: "success", evento: (data ?? { ...event, id_evento }) as EventItem };
}

export async function subscribeToEvent(input: SubscribeInput) {
  const { error } = await supabase.from("inscripciones_voluntariado").insert({
    id_inscripcion: crypto.randomUUID(),
    id_voluntario: input.id_usuario,
    id_evento: input.id_evento,
    estado: "Confirmada",
  });
  if (error) throw error;
  // Email de confirmación: stub en el demo. El link de calendario sí se genera.
  return { status: "success", gcal_link: buildGcalLink(input.titulo_evento, input.ciudad) };
}

export async function completeEvent(id_evento: string) {
  const { data, error } = await supabase.rpc("complete_event", { p_id: id_evento });
  if (error) throw error;
  return (data ?? { status: "success" }) as { status: string };
}
