# Supabase — Fase 2.1: base de datos + vectores

Esta carpeta contiene el esquema que **sustituye a la vez a DynamoDB (datos) y a
OpenSearch (búsqueda vectorial)** usando un único Postgres con la extensión
`pgvector`.

## Qué incluye

| Migración | Contenido |
|-----------|-----------|
| `migrations/0001_initial_schema.sql` | Extensión `vector`, las 10 tablas, columnas `embedding vector(384)` en las 6 entidades con IA, e índices HNSW (coseno). |
| `migrations/0002_match_functions.sql` | RPC `match_eventos`, `match_campanas`, `match_objetos` — búsqueda kNN que devuelve filas completas en una sola llamada. |

**Decisiones clave**
- **Embeddings**: 384 dimensiones (`paraphrase-multilingual-MiniLM-L12-v2`), distancia **coseno** (`<=>`).
- Tienen vector: `voluntarios`, `donantes`, `beneficiarios`, `eventos`, `campanas_donacion`, `inventario_objetos`.
- `match_*` devuelve `setof <tabla>`: ya no hace falta el doble paso "buscar IDs en OpenSearch → traer items de DynamoDB". Una llamada y listo.
- **Sedes**: columnas renombradas a `snake_case` (el CSV venía en catalán: `CÀRITAS` → `nombre`, `ADREÇA` → `direccion`…). El tipo `Sede` del frontend se ajustará en la Fase 2.4.
- **RLS activado** en las 10 tablas (deny-all). La `anon key` es pública, así que sin RLS cualquiera leería/escribiría todo vía la API REST (incluido el dato confidencial de beneficiarios). Las Edge Functions usan `service_role` y saltan RLS; el seed se hace por SQL Editor / service_role. Las políticas concretas llegan en 2.2/2.4.

## Cómo aplicarlo

### Opción A — Dashboard (lo más rápido para empezar)
1. Crea un proyecto en [supabase.com](https://supabase.com) (plan free).
2. Ve a **SQL Editor** y ejecuta, en orden:
   - el contenido de `migrations/0001_initial_schema.sql`
   - luego `migrations/0002_match_functions.sql`
3. En **Table Editor** verás las 10 tablas. En **Database → Functions**, las 3 `match_*`.

> Si `create extension vector` da error de permisos, actívala antes en
> **Database → Extensions → vector**.

### Opción B — Supabase CLI (reproducible)
```bash
npm i -g supabase
supabase login
supabase link --project-ref <TU_PROJECT_REF>
supabase db push      # aplica migrations/ en orden
```

## Verificación rápida (SQL Editor)
```sql
-- ¿pgvector activo y dimensión correcta?
select '[...384 ceros...]'::vector(384);          -- no debe dar error de dimensión
-- ¿Las funciones existen?
select proname from pg_proc where proname like 'match_%';
```

## Siguientes pasos de la Fase 2
- **2.2 Auth**: enlazar `usuarios.id_usuario` con `auth.users` y añadir **políticas RLS** concretas (la RLS ya está activada en deny-all; las Edge Functions usan la `service_role` key).
- **2.3 Edge Functions**: portar el RAG de `AI_reco/ai_services.py` (generar embedding → `rpc('match_*')` → Groq).
- **2.4**: reapuntar `caritas-frontend/lib/api/client.ts` a Supabase y ajustar el tipo `Sede`.
- **2.5 Seed**: cargar los CSV de `AI_reco/bd_mock/data/` calculando los embeddings.
