import { supabase } from "@/lib/supabase";
import type {
  VolunteerRecommendation,
  Campaign,
  AssignedObject,
  RecommendedEvent,
  SearchResponse,
} from "@/lib/types";

/** Invoca la Edge Function `rag` (porta los endpoints de IA). */
async function invokeRag<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("rag", { body });
  if (error) throw error;
  return data as T;
}

/** Orden descendente por match_percentage (el LLM no garantiza el orden). */
function byMatchDesc(
  a: { match_percentage?: number | string },
  b: { match_percentage?: number | string },
) {
  return Number(b.match_percentage ?? 0) - Number(a.match_percentage ?? 0);
}

export async function getVolunteerRecommendations(id: string) {
  const data = await invokeRag<{ eventos?: VolunteerRecommendation[] }>({
    action: "volunteer_match",
    volunteer_id: id,
  });
  data.eventos?.sort(byMatchDesc);
  return data;
}

export async function getDonorRecommendations(id: string) {
  const data = await invokeRag<{ campanas?: Campaign[] }>({
    action: "donor_match",
    donor_id: id,
  });
  data.campanas?.sort(byMatchDesc);
  return data;
}

export const getBeneficiaryObjects = (id: string) =>
  invokeRag<{ recursos_asignados?: { objetos?: AssignedObject[] } }>({
    action: "beneficiary_objects",
    beneficiary_id: id,
  });

export const getBeneficiaryEvents = (id: string) =>
  invokeRag<{ recursos_asignados?: { eventos?: RecommendedEvent[] } }>({
    action: "beneficiary_events",
    beneficiary_id: id,
  });

export const searchVolunteerEvents = (id: string, texto: string) =>
  invokeRag<SearchResponse>({ action: "volunteer_search", volunteer_id: id, texto });
