-- =====================================================================
-- Caritas Connect · Fase 2.4 — Políticas RLS (modo DEMO)
--
-- El frontend usa la anon key. Estas políticas abren lo necesario para el
-- demo, PERO mantienen cerrado lo confidencial:
--   · usuarios          -> SIN política anon (auth va por RPCs SECURITY DEFINER)
--   · beneficiarios     -> solo INSERT (crear ficha); NUNCA SELECT por anon
--                          (sus recomendaciones se leen vía la función rag).
--
-- TODO producción: sustituir por Supabase Auth + políticas por usuario.
-- =====================================================================

-- ---- Lecturas públicas (catálogo) ----
create policy "demo_read" on eventos             for select to anon, authenticated using (true);
create policy "demo_read" on sedes_caritas       for select to anon, authenticated using (true);
create policy "demo_read" on inventario_objetos  for select to anon, authenticated using (true);
create policy "demo_read" on campanas_donacion   for select to anon, authenticated using (true);
create policy "demo_read" on voluntarios         for select to anon, authenticated using (true);
create policy "demo_read" on donantes            for select to anon, authenticated using (true);

-- ---- Escrituras del demo ----
-- Eventos: crear / actualizar / borrar (crear misión, cancelar).
create policy "demo_write" on eventos for all to anon, authenticated using (true) with check (true);

-- Inscripciones: inscribirse / ver / cancelar.
create policy "demo_write" on inscripciones_voluntariado for all to anon, authenticated using (true) with check (true);

-- Perfiles de voluntario/donante: crear y actualizar.
create policy "demo_insert" on voluntarios for insert to anon, authenticated with check (true);
create policy "demo_update" on voluntarios for update to anon, authenticated using (true) with check (true);
create policy "demo_insert" on donantes    for insert to anon, authenticated with check (true);
create policy "demo_update" on donantes    for update to anon, authenticated using (true) with check (true);

-- Beneficiarios: SOLO crear ficha (sin lectura por anon).
create policy "demo_insert" on beneficiarios for insert to anon, authenticated with check (true);
