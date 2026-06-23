-- =====================================================================
-- Caritas Connect · Fase 2.5 — Permisos (GRANT) para los roles de Supabase
--
-- Algunos proyectos no conceden automáticamente privilegios de tabla a
-- service_role al crear las tablas, y el seed falla con
-- "permission denied for table ... (42501)".
--
-- OJO SEGURIDAD: conceder GRANT a anon/authenticated NO rompe nada — la RLS
-- (deny-all) sigue bloqueándolos. El GRANT es la primera puerta; la RLS, la
-- segunda. service_role salta RLS y necesita estos GRANT para escribir.
-- =====================================================================

grant usage on schema public to anon, authenticated, service_role;

grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
grant all on all routines in schema public to anon, authenticated, service_role;

-- Para las tablas/funciones que se creen en el futuro:
alter default privileges in schema public
  grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public
  grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public
  grant all on routines to anon, authenticated, service_role;
