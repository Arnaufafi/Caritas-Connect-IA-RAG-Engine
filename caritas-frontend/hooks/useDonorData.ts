"use client";

import { useEffect, useState } from "react";
import { getDonorProfile } from "@/lib/api/profiles";
import { getDonorRecommendations } from "@/lib/api/recommendations";
import type { Campaign, DonorProfile } from "@/lib/types";

/** Carga el perfil del donante y sus campañas recomendadas. */
export function useDonorData(userId: string | undefined) {
  const [donorData, setDonorData] = useState<DonorProfile | null>(null);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    (async () => {
      try {
        const profile = await getDonorProfile(userId);
        if (!cancelled && profile.ciudad) setDonorData(profile);
      } catch {
        /* perfil opcional */
      }
      try {
        const rec = await getDonorRecommendations(userId);
        if (!cancelled && rec.campanas) setCampaigns(rec.campanas);
      } catch {
        /* recomendaciones opcionales */
      }
      if (!cancelled) setIsLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  return { donorData, campaigns, isLoading };
}
