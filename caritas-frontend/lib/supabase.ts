import { createClient } from "@supabase/supabase-js";

/**
 * Cliente de Supabase para el navegador (anon key, pública).
 * La RLS protege los datos; lo sensible va por RPCs SECURITY DEFINER o por la
 * Edge Function `rag` (service_role).
 */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  // No rompemos el build/prerender si faltan; las llamadas fallarán en runtime
  // (los componentes toleran el error). Recuerda rellenar el .env.local.
  console.warn(
    "[supabase] Falta NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_ANON_KEY",
  );
}

export const supabase = createClient(
  url || "https://placeholder.supabase.co",
  anonKey || "placeholder-anon-key",
  { auth: { persistSession: false } },
);
