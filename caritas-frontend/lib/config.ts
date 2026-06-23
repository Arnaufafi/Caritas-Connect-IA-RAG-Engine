/**
 * Configuración central del cliente.
 *
 * `API_BASE` se lee de la variable pública de Next (`NEXT_PUBLIC_API_BASE`),
 * con fallback al backend local. En la migración a Supabase (Fase 2) basta
 * con reapuntar esta variable / el cliente de `lib/api/client.ts`.
 */
export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8080";
