import type { EventItem } from "@/lib/types";

type WithSlots = Pick<EventItem, "plazas_disponibles" | "plazas_totales">;

/**
 * Etiqueta "disponibles/totales" de plazas de un evento.
 * Replica la lógica de `_normalize_event` del backend y del cálculo inline que
 * estaba repetido en el panel de voluntario.
 */
export function getSlotsLabel(event: WithSlots | null | undefined): string {
  const disponibles = Number(event?.plazas_disponibles ?? 0) || 0;
  const totales =
    Number(event?.plazas_totales ?? event?.plazas_disponibles ?? 10) || 10;
  return `${disponibles}/${totales}`;
}
