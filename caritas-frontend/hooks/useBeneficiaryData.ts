"use client";

import { useEffect, useState } from "react";
import { getBeneficiaryProfile } from "@/lib/api/profiles";
import { getBeneficiaryObjects, getBeneficiaryEvents } from "@/lib/api/recommendations";
import { getInventory } from "@/lib/api/catalog";
import type {
  AssignedObject,
  BeneficiaryProfile,
  InventoryItem,
  RecommendedEvent,
} from "@/lib/types";

/** Carga perfil, recursos asignados por IA, servicios sugeridos e inventario. */
export function useBeneficiaryData(userId: string | undefined) {
  const [profile, setProfile] = useState<BeneficiaryProfile | null>(null);
  const [assignedResources, setAssignedResources] = useState<AssignedObject[]>([]);
  const [recommendedEvents, setRecommendedEvents] = useState<RecommendedEvent[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [isLoadingIA, setIsLoadingIA] = useState(true);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    (async () => {
      try {
        const p = await getBeneficiaryProfile(userId);
        if (!cancelled) setProfile(p);
      } catch {
        /* el backend aún no expone este GET; perfil opcional */
      }
      try {
        const inv = await getInventory();
        if (!cancelled) setInventory(inv.items ?? []);
      } catch {
        /* inventario opcional */
      }
      try {
        const objs = await getBeneficiaryObjects(userId);
        if (!cancelled) setAssignedResources(objs.recursos_asignados?.objetos ?? []);
      } catch {
        /* recomendación opcional */
      }
      try {
        const evts = await getBeneficiaryEvents(userId);
        if (!cancelled) setRecommendedEvents(evts.recursos_asignados?.eventos ?? []);
      } catch {
        /* recomendación opcional */
      }
      if (!cancelled) setIsLoadingIA(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  return { profile, assignedResources, recommendedEvents, inventory, isLoadingIA };
}
