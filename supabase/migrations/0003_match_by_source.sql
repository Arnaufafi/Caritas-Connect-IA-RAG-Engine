-- =====================================================================
-- Caritas Connect · Fase 2.3 — Búsqueda kNN por entidad de origen
-- Para los flujos donde el origen ya tiene embedding almacenado
-- (voluntario, donante, beneficiario), estas funciones reciben el ID y
-- usan su vector guardado, sin tener que serializarlo de ida y vuelta en
-- la Edge Function. La búsqueda por texto libre sigue usando match_eventos
-- (0002) con un embedding generado al vuelo.
-- =====================================================================

-- Voluntario -> eventos afines (top 5)
create or replace function match_eventos_for_volunteer(p_id text, match_count int default 5)
returns setof eventos language sql stable as $$
  select e.*
  from eventos e
  join voluntarios v on v.id_voluntario = p_id
  where e.embedding is not null and v.embedding is not null
  order by e.embedding <=> v.embedding
  limit greatest(match_count, 1);
$$;

-- Donante -> campañas afines (top 5)
create or replace function match_campanas_for_donor(p_id text, match_count int default 5)
returns setof campanas_donacion language sql stable as $$
  select c.*
  from campanas_donacion c
  join donantes d on d.id_donante = p_id
  where c.embedding is not null and d.embedding is not null
  order by c.embedding <=> d.embedding
  limit greatest(match_count, 1);
$$;

-- Beneficiario -> objetos del almacén afines (top 3)
create or replace function match_objetos_for_beneficiario(p_id text, match_count int default 3)
returns setof inventario_objetos language sql stable as $$
  select o.*
  from inventario_objetos o
  join beneficiarios b on b.id_beneficiario = p_id
  where o.embedding is not null and b.embedding is not null
  order by o.embedding <=> b.embedding
  limit greatest(match_count, 1);
$$;

-- Beneficiario -> eventos/servicios afines (top 3)
create or replace function match_eventos_for_beneficiario(p_id text, match_count int default 3)
returns setof eventos language sql stable as $$
  select e.*
  from eventos e
  join beneficiarios b on b.id_beneficiario = p_id
  where e.embedding is not null and b.embedding is not null
  order by e.embedding <=> b.embedding
  limit greatest(match_count, 1);
$$;
