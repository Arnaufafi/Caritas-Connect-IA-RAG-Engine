import { fetchJson } from "./client";
import type {
  VolunteerRecommendation,
  Campaign,
  AssignedObject,
  RecommendedEvent,
  SearchResponse,
} from "@/lib/types";

export const getVolunteerRecommendations = (id: string) =>
  fetchJson<{ eventos?: VolunteerRecommendation[] }>(
    `/api/recommendations/volunteer/${id}`,
  );

export const getDonorRecommendations = (id: string) =>
  fetchJson<{ campanas?: Campaign[] }>(`/api/recommendations/donor/${id}`);

export const getBeneficiaryObjects = (id: string) =>
  fetchJson<{ recursos_asignados?: { objetos?: AssignedObject[] } }>(
    `/api/recommendations/beneficiary/objects/${id}`,
  );

export const getBeneficiaryEvents = (id: string) =>
  fetchJson<{ recursos_asignados?: { eventos?: RecommendedEvent[] } }>(
    `/api/recommendations/beneficiary/events/${id}`,
  );

export const searchVolunteerEvents = (id: string, texto: string) =>
  fetchJson<SearchResponse>(`/api/search/volunteer/${id}`, {
    method: "POST",
    body: { texto },
  });
