-- Roles del equipo. Quien no está aquí es miembro: entra con su sala pagada o con alta manual.
--   admin:  todo el panel (miembros, ventas, altas, configuración) y publicar.
--   editor: publicar ideas, reportes y lecciones, y contestar preguntas. No ve dinero ni datos de miembros.
-- El equipo entra a la sala sin suscripción. Solo se cambia desde el panel de Supabase (SQL Editor).

create table if not exists public.equipo (
  email text primary key,
  rol text not null check (rol in ('admin', 'editor')),
  creado timestamptz not null default now()
);
alter table public.equipo enable row level security;

-- Cada quien puede ver solo su propia fila (para saber su rol). Nadie escribe desde la app.
drop policy if exists "ver mi rol" on public.equipo;
create policy "ver mi rol" on public.equipo
  for select to authenticated
  using (lower(email) = lower(auth.jwt() ->> 'email'));

-- El equipo también puede crear cuenta (el candado de "solo quien pagó" lo deja pasar).
create or replace function public.hook_solo_quien_pago(event jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  correo text := lower(coalesce(event -> 'user' ->> 'email', ''));
begin
  if exists (
    select 1 from public.suscripciones s
    where lower(s.email) = correo and s.estado in ('active', 'trialing', 'past_due')
  ) or exists (
    select 1 from public.accesos_manuales m where lower(m.email) = correo
  ) or exists (
    select 1 from public.equipo e where lower(e.email) = correo
  ) then
    return '{}'::jsonb;
  end if;

  return jsonb_build_object('error', jsonb_build_object(
    'http_code', 403,
    'message', 'Ese correo no tiene una sala activa. Usa el mismo correo con el que pagaste o elige un plan.'
  ));
end;
$$;

grant execute on function public.hook_solo_quien_pago to supabase_auth_admin;
revoke execute on function public.hook_solo_quien_pago from authenticated, anon, public;
grant select on public.equipo to supabase_auth_admin;

-- Altas del equipo (cambiar los correos por los reales y correr):
-- insert into public.equipo (email, rol) values ('correo-de-luis', 'admin'), ('correo-de-gustavo', 'admin');
