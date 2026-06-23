import { API_BASE } from "@/lib/config";

/**
 * Cliente HTTP único de la app. TODO el acceso de datos pasa por aquí, de modo
 * que la migración a Supabase (Fase 2) solo tendrá que tocar este archivo.
 */

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public detail?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface FetchOptions {
  method?: string;
  /** Objeto JS; se serializa a JSON automáticamente. */
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  cache?: RequestCache;
}

export async function fetchJson<T>(
  path: string,
  options: FetchOptions = {},
): Promise<T> {
  const { method = "GET", body, headers = {}, signal, cache } = options;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
    cache,
  });

  if (!res.ok) {
    let detail: unknown;
    try {
      detail = await res.json();
    } catch {
      /* respuesta sin cuerpo JSON */
    }
    throw new ApiError(res.status, `Request to ${path} failed (${res.status})`, detail);
  }

  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}
