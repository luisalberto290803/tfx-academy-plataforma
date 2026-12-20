-- Máximo 2 sesiones iniciadas por cuenta. Las sesiones reales viven en auth.sessions; aquí se guarda cuáles
-- quedaron admitidas (las 2 que pueden usar la sala). Solo el servidor las toca (llave de servicio).
create table if not exists public.sesiones_admitidas (
  id uuid primary key,                       -- id de auth.sessions
  user_id uuid not null references auth.users (id) on delete cascade,
  admitida timestamptz not null default now()
);
alter table public.sesiones_admitidas enable row level security;

-- Sesiones vivas de un usuario, con su dispositivo y su última actividad.
create or replace function public.sesiones_de(uid uuid)
returns table (id uuid, creada timestamptz, actividad timestamptz, agente text, ip text)
language sql security definer set search_path = '' as $$
  select s.id, s.created_at, coalesce(s.refreshed_at::timestamptz, s.updated_at, s.created_at), s.user_agent, host(s.ip)
  from auth.sessions s
  where s.user_id = uid and (s.not_after is null or s.not_after > now())
  order by s.created_at;
$$;

-- Cierra una sesión de ese usuario (su token de renovación deja de servir).
create or replace function public.cerrar_sesion_de(uid uuid, sid uuid)
returns void language sql security definer set search_path = '' as $$
  delete from auth.sessions where id = sid and user_id = uid;
$$;

revoke all on function public.sesiones_de(uuid) from public, anon, authenticated;
revoke all on function public.cerrar_sesion_de(uuid, uuid) from public, anon, authenticated;
grant execute on function public.sesiones_de(uuid) to service_role;
grant execute on function public.cerrar_sesion_de(uuid, uuid) to service_role;

-- Navegador desde el que se abrió (auth.sessions no siempre lo guarda).
alter table public.sesiones_admitidas add column if not exists agente text;
