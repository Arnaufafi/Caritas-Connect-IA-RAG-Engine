import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

/**
 * Cliente con la service_role key: salta RLS (las tablas están en deny-all).
 * SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY los inyecta Supabase automáticamente.
 */
export function serviceClient(): SupabaseClient {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );
}

/** Quita los campos pesados/irrelevantes (embedding, texto_busqueda) antes de mandar al LLM. */
export function lite<T extends Record<string, unknown>>(row: T): Partial<T> {
  const { embedding: _e, texto_busqueda: _t, ...rest } = row;
  return rest;
}

export function liteAll<T extends Record<string, unknown>>(
  rows: T[] | null | undefined,
): Partial<T>[] {
  return (rows ?? []).map(lite);
}
