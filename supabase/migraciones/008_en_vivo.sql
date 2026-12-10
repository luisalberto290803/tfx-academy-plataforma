-- Sesiones en vivo. El equipo las programa y las marca "en vivo" desde /admin/en-vivo (servidor).
-- Los miembros con sala ven el aviso en Inicio y el enlace para entrar; nadie más ve el enlace.

create table if not exists public.sesiones_vivo (
  id bigint generated always as identity primary key,
  creado timestamptz not null default now(),
  titulo text not null check (char_length(titulo) between 3 and 160),
  enlace text not null,                 -- Zoom, Meet, YouTube privado, Discord, etc.
  inicia timestamptz not null,
  en_vivo boolean not null default false,
  termino timestamptz,
  cancelada boolean not null default false
);

create index if not exists sesiones_vivo_inicia_idx on public.sesiones_vivo (inicia);

alter table public.sesiones_vivo enable row level security;

drop policy if exists "miembros ven las sesiones" on public.sesiones_vivo;
create policy "miembros ven las sesiones" on public.sesiones_vivo
  for select to authenticated
  using (not cancelada and public.tiene_sala());
