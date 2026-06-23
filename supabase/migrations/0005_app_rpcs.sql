-- =====================================================================
-- Caritas Connect · Fase 2.4 — RPCs de la app (lógica sensible/compleja)
-- Van como SECURITY DEFINER para poder tocar `usuarios` y la lógica de
-- actividad sin abrir esas tablas a anon (RLS sigue cerrada para ellas).
-- =====================================================================

-- ---- AUTH (login simple por email, sin Supabase Auth) ----------------

-- Login: devuelve datos seguros del usuario (sin password_hash) o null.
create or replace function login_by_email(p_email text)
returns json
language sql stable security definer set search_path = public
as $$
  select json_build_object('id_usuario', id_usuario, 'email', email, 'rol', rol)
  from usuarios
  where email = p_email
  limit 1;
$$;

-- Alta de usuario.
create or replace function signup_user(p_email text, p_password text, p_rol text[])
returns json
language plpgsql security definer set search_path = public
as $$
declare
  new_id text := gen_random_uuid()::text;
  roles text[] := coalesce(p_rol, array['Pendiente']);
begin
  insert into usuarios (id_usuario, email, password_hash, rol, fecha_registro)
  values (new_id, p_email, 'hashed_' || coalesce(p_password, ''), roles, now());
  return json_build_object('id_usuario', new_id, 'email', p_email, 'rol', roles);
end;
$$;

-- Añade un rol al usuario (quita 'Pendiente', sin duplicados).
create or replace function set_user_role(p_id text, p_role text)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  update usuarios
  set rol = (
    select array_agg(distinct x)
    from unnest(array_remove(coalesce(rol, '{}') || p_role, 'Pendiente')) x
  )
  where id_usuario = p_id;
end;
$$;

-- ---- ACTIVIDAD / TRACKING -------------------------------------------

-- Reproduce get_user_activity de api.py: voluntariados + donaciones +
-- solicitudes con el estado de pipeline calculado.
create or replace function get_user_activity(p_user_id text)
returns json
language plpgsql stable security definer set search_path = public
as $$
declare
  voluntariado json;
  donaciones json;
  solicitudes json;
begin
  select coalesce(json_agg(json_build_object(
           'id', i.id_inscripcion, 'titulo', e.titulo, 'fecha', e.fecha,
           'tipo', 'voluntariado', 'estado', coalesce(i.estado, 'Confirmado')
         )), '[]'::json)
  into voluntariado
  from inscripciones_voluntariado i
  join eventos e on e.id_evento = i.id_evento
  where i.id_voluntario = p_user_id;

  with mis as (
    select e.id_evento, e.titulo, e.fecha,
      case
        when coalesce(e.estado, 'Activo') = 'Completado' then 'Entregado'
        when exists (select 1 from inscripciones_voluntariado i where i.id_evento = e.id_evento) then 'En Camino'
        else 'Pendiente'
      end as estado_pipeline
    from eventos e
    where e.id_creador = p_user_id
  )
  select
    coalesce(json_agg(json_build_object('id', id_evento, 'titulo', titulo, 'fecha', fecha, 'estado', estado_pipeline))
             filter (where titulo ilike '%RECOGIDA%'), '[]'::json),
    coalesce(json_agg(json_build_object('id', id_evento, 'titulo', titulo, 'fecha', fecha, 'estado', estado_pipeline))
             filter (where titulo ilike '%ENTREGA%'), '[]'::json)
  into donaciones, solicitudes
  from mis;

  return json_build_object(
    'voluntariado', voluntariado,
    'donaciones', donaciones,
    'solicitudes', solicitudes
  );
end;
$$;

-- Marca una misión como completada. Acepta id de evento o de inscripción.
create or replace function complete_event(p_id text)
returns json
language plpgsql security definer set search_path = public
as $$
declare
  v_evento_id text;
begin
  if exists (select 1 from eventos where id_evento = p_id) then
    v_evento_id := p_id;
  else
    select id_evento into v_evento_id
    from inscripciones_voluntariado where id_inscripcion = p_id;
    if v_evento_id is null then
      return json_build_object('status', 'error', 'message', 'No encontrado');
    end if;
    update inscripciones_voluntariado set estado = 'Completado' where id_inscripcion = p_id;
  end if;

  update eventos set estado = 'Completado' where id_evento = v_evento_id;
  -- TODO: email de agradecimiento al creador (stub en el demo).
  return json_build_object('status', 'success');
end;
$$;
