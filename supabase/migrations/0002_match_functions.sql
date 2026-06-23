-- =====================================================================
-- Caritas Connect · Fase 2.1 — Funciones RPC de búsqueda vectorial (kNN)
-- Reemplazan la búsqueda de OpenSearch + el fetch posterior a DynamoDB:
-- ahora una sola llamada devuelve las filas completas ordenadas por
-- similitud coseno. Se invocan desde las Edge Functions (Fase 2.3) con
-- supabase.rpc('match_eventos', { query_embedding, match_count }).
-- =====================================================================

-- Eventos afines a un vector (voluntario, beneficiario o texto de búsqueda).
create or replace function match_eventos(
  query_embedding vector(384),
  match_count int default 5
)
returns setof eventos
language sql
stable
as $$
  select *
  from eventos
  where embedding is not null
  order by embedding <=> query_embedding
  limit greatest(match_count, 1);
$$;

-- Campañas afines a un vector (donante).
create or replace function match_campanas(
  query_embedding vector(384),
  match_count int default 5
)
returns setof campanas_donacion
language sql
stable
as $$
  select *
  from campanas_donacion
  where embedding is not null
  order by embedding <=> query_embedding
  limit greatest(match_count, 1);
$$;

-- Objetos del almacén afines a un vector (beneficiario).
create or replace function match_objetos(
  query_embedding vector(384),
  match_count int default 3
)
returns setof inventario_objetos
language sql
stable
as $$
  select *
  from inventario_objetos
  where embedding is not null
  order by embedding <=> query_embedding
  limit greatest(match_count, 1);
$$;
