import { supabase } from "@/lib/supabase";
import type { InventoryItem, Sede } from "@/lib/types";

export async function getInventory() {
  const { data } = await supabase.from("inventario_objetos").select("*");
  return { items: (data ?? []) as InventoryItem[] };
}

export async function getSedes() {
  const { data } = await supabase.from("sedes_caritas").select("*");
  return { sedes: (data ?? []) as Sede[] };
}
