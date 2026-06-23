import { fetchJson } from "./client";
import type { InventoryItem, Sede } from "@/lib/types";

export const getInventory = () =>
  fetchJson<{ items: InventoryItem[] }>("/api/inventory");

export const getSedes = () => fetchJson<{ sedes: Sede[] }>("/api/sedes");
