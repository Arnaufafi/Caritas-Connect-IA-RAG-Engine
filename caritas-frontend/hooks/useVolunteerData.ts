"use client";

import { useCallback, useEffect, useState } from "react";
import { getVolunteerProfile } from "@/lib/api/profiles";
import { getVolunteerRecommendations } from "@/lib/api/recommendations";
import { getSedes } from "@/lib/api/catalog";
import { getMapEvents, getCityEvents, getAllEvents } from "@/lib/api/events";
import type { EventItem, Sede, VolunteerRecommendation } from "@/lib/types";

export interface VolunteerData {
  ciudad: string;
  edad: number;
}

/** Ejecuta `fn` y aplica el resultado; ignora fallos (cada endpoint es opcional). */
async function safeSet<T>(fn: () => Promise<T>, apply: (data: T) => void) {
  try {
    apply(await fn());
  } catch {
    /* endpoint tolerante a fallos, como el original */
  }
}

/** Carga inicial del panel de voluntario (perfil, recomendaciones, sedes, mapa, eventos). */
export function useVolunteerData(userId: string | undefined) {
  const [volData, setVolData] = useState<VolunteerData | null>(null);
  const [personalRecs, setPersonalRecs] = useState<VolunteerRecommendation[]>([]);
  const [sedes, setSedes] = useState<Sede[]>([]);
  const [mapEvents, setMapEvents] = useState<EventItem[]>([]);
  const [allEvents, setAllEvents] = useState<EventItem[]>([]);
  const [localEvents, setLocalEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadLocalEvents = useCallback(async (ciudad: string) => {
    await safeSet(
      () => getCityEvents(ciudad),
      (data) => {
        if (data.eventos) setLocalEvents(data.eventos);
      },
    );
  }, []);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    (async () => {
      let ciudad = "";
      let edad = 0;
      await safeSet(
        () => getVolunteerProfile(userId),
        (profile) => {
          if (profile.ciudad) ciudad = String(profile.ciudad);
          if (profile.edad) edad = parseInt(String(profile.edad), 10);
        },
      );
      if (cancelled) return;

      setVolData({ ciudad, edad });
      if (ciudad) loadLocalEvents(ciudad);

      await safeSet(
        () => getVolunteerRecommendations(userId),
        (r) => {
          if (r.eventos) setPersonalRecs(r.eventos);
        },
      );
      await safeSet(
        () => getSedes(),
        (s) => {
          if (s.sedes) setSedes(s.sedes);
        },
      );
      await safeSet(
        () => getMapEvents(),
        (m) => {
          if (m.eventos_mapa) setMapEvents(m.eventos_mapa);
        },
      );
      await safeSet(
        () => getAllEvents(),
        (a) => setAllEvents(a.eventos ?? []),
      );

      if (!cancelled) setIsLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [userId, loadLocalEvents]);

  return {
    volData,
    personalRecs,
    sedes,
    mapEvents,
    allEvents,
    localEvents,
    isLoading,
    loadLocalEvents,
  };
}
