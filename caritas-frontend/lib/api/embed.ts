import { supabase } from "@/lib/supabase";

/**
 * Dispara (fire-and-forget) el cálculo del embedding de una entidad recién
 * creada, vía la Edge Function `rag`. No bloquea la UI; si falla, el embedding
 * se puede recalcular (la entidad sigue existiendo, solo sin recomendaciones).
 */
export function triggerEmbedding(table: string, id: string) {
  void supabase.functions
    .invoke("rag", { body: { action: "embed_entity", table, id } })
    .catch(() => {
      /* best-effort */
    });
}
