-- =====================================================================
-- Caritas Connect · Fase 2.4 — No recomendar eventos sin plazas
-- match_eventos_for_volunteer ahora excluye los eventos con 0 plazas.
-- =====================================================================
create or replace function match_eventos_for_volunteer(p_id text, match_count int default 5)
returns setof eventos language sql stable as $$
  select e.*
  from eventos e
  join voluntarios v on v.id_voluntario = p_id
  where e.embedding is not null
    and v.embedding is not null
    and coalesce(e.plazas_disponibles, 0) > 0
  order by e.embedding <=> v.embedding
  limit greatest(match_count, 1);
$$;
