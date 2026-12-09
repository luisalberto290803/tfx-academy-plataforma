-- Solo puede crear cuenta quien tiene la sala pagada (o fue dado de alta a mano).

-- Altas manuales: pagos por transferencia, equipo, becas.
create table if not exists public.accesos_manuales (
  email text primary key,
  motivo text,
  creado timestamptz not null default now()
);
alter table public.accesos_manuales enable row level security;
-- Sin políticas: solo el panel de Supabase (o la llave secret) puede leer o escribir.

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
