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

export const getVolunteerRecommendations = (id: string) =>
  invokeRag<{ eventos?: VolunteerRecommendation[] }>({
    action: "volunteer_match",
    volunteer_id: id,
  });

export const getDonorRecommendations = (id: string) =>
  invokeRag<{ campanas?: Campaign[] }>({ action: "donor_match", donor_id: id });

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
