# Edge Functions — Fase 2.3: el RAG

La función **`rag`** porta los 5 endpoints de IA que antes vivían en
`AI_reco/ai_services.py`. Es un único endpoint que enruta por el campo `action`:

| `action` | Reemplaza a | Devuelve |
|----------|-------------|----------|
| `volunteer_match` | `predict_volunteer_match` | `{ eventos: [...] }` |
| `donor_match` | `predict_donor_campaign_match` | `{ campanas: [...] }` |
| `beneficiary_objects` | `predict_beneficiary_objects` | `{ recursos_asignados: { objetos: [...] } }` |
| `beneficiary_events` | `predict_beneficiary_events` | `{ recursos_asignados: { eventos: [...] } }` |
| `volunteer_search` | `obtener_recomendaciones` | `{ requiere_clarificacion, pregunta_clarificacion, recomendaciones: [...] }` |

**Flujo** (por petición): leer la entidad origen → `rpc('match_*')` (kNN en
pgvector) → Groq (`llama-3.1-8b-instant`, JSON) → respuesta. La búsqueda por
texto genera el embedding al vuelo con Hugging Face; las demás usan el vector ya
almacenado del origen (vía las funciones `*_for_*` de la migración 0003).

## Requisitos previos
- Migraciones `0001`, `0002` y `0003` aplicadas.
- Datos cargados con sus embeddings (**Fase 2.5 — seed**). Sin embeddings, `match_*` devuelve vacío.

## Secrets
`SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` los inyecta Supabase solo. Faltan dos:

```bash
supabase secrets set GROQ_API_KEY=tu_key_de_groq
supabase secrets set HF_TOKEN=tu_token_de_huggingface   # https://huggingface.co/settings/tokens (free)
```

> `HF_TOKEN` solo lo usa `volunteer_search`. Si no lo pones, esa acción hace
> fallback al vector almacenado del voluntario (sigue funcionando, con menos precisión).

## Desplegar
```bash
supabase functions deploy rag
```
No hace falta `--no-verify-jwt`: el frontend manda la `anon key` como `Authorization`
(es un JWT válido) y la función usa la `service_role` internamente para la BD.

## Probar (curl)
```bash
curl -i -X POST "https://<REF>.supabase.co/functions/v1/rag" \
  -H "Authorization: Bearer <ANON_KEY>" \
  -H "Content-Type: application/json" \
  -d '{"action":"volunteer_match","volunteer_id":"vol-pau-1234"}'
```

## Cómo lo llamará el frontend (Fase 2.4)
```ts
const { data } = await supabase.functions.invoke("rag", {
  body: { action: "volunteer_match", volunteer_id },
});
```
`lib/api/recommendations.ts` se reapuntará a estas invocaciones; los componentes no cambian.

## Estructura
```
functions/
├── _shared/
│   ├── cors.ts            # cabeceras CORS + helper json()
│   ├── supabaseClient.ts  # cliente service_role + lite()/liteAll()
│   ├── groq.ts            # callGroqJson()
│   └── embeddings.ts      # embedText() vía Hugging Face (MiniLM multilingüe 384d)
└── rag/
    └── index.ts           # router + 5 handlers + prompts
```
