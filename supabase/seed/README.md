# Seed — Fase 2.5: cargar datos + embeddings

`seed_supabase.py` lee los CSV de `AI_reco/bd_mock/data/`, calcula los
embeddings **en local** con `sentence-transformers` (MiniLM multilingüe, 384d —
el mismo modelo del RAG) y sube todo a Supabase. **No usa Hugging Face.**

## Requisitos
1. Migraciones `0001`, `0002` y `0003` ya aplicadas.
2. Dependencias:
   ```bash
   pip install supabase sentence-transformers python-dotenv
   ```
   (`sentence-transformers` y `python-dotenv` ya están en el `requirements.txt` raíz.)
3. En tu `.env` (raíz) o entorno:
   ```
   SUPABASE_URL=https://<ref>.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=<service_role key>
   ```
   > La `service_role` key está en Supabase → **Settings → API → Project API keys → `service_role`**.
   > Es secreta (salta RLS); no la pongas nunca en el frontend.

## Ejecutar
```bash
python supabase/seed/seed_supabase.py
```
La primera vez descarga el modelo (~120 MB). Es **idempotente** (`upsert` por PK):
puedes re-ejecutarlo sin duplicar.

## Qué carga
63 sedes · 8 usuarios · 3 voluntarios · 3 donantes · 2 beneficiarios · 23 eventos ·
3 campañas · 20 objetos. Las 6 entidades con IA se guardan con su `embedding`.

## Comprobar que hay vectores (SQL Editor)
```sql
select count(*) filter (where embedding is not null) as con_vector, count(*) total
from eventos;
```

## Probar el RAG ya con datos reales
```bash
curl -i -X POST "https://<REF>.supabase.co/functions/v1/rag" \
  -H "Authorization: Bearer <ANON_KEY>" -H "Content-Type: application/json" \
  -d '{"action":"volunteer_match","volunteer_id":"vol-pau-1234"}'
```
IDs reales para probar: voluntario `vol-pau-1234`, donante `don-hotel-1234`,
beneficiario `ben-familia-1`.

## Sobre la búsqueda por texto sin Hugging Face
Los embeddings del seed son locales (no necesitan HF). La búsqueda en vivo
(`volunteer_search`) sí intentaría HF para vectorizar la consulta; como tu cuenta
está bloqueada y no pondrás `HF_TOKEN`, esa acción usa el **fallback**: recupera
eventos por el vector almacenado del voluntario y deja que Groq filtre según el
texto. Funciona; solo es algo menos preciso para consultas muy específicas.
