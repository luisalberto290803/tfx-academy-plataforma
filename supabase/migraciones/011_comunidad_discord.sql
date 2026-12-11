-- Comunidad con los mismos canales y funciones que el Discord de TFX (ver vault: "(C) Investigación Discord TFX").
-- Cambios sobre 010:
--  * Cada canal tiene su conversación general (mensajes sin hilo) además de temas/hilos.
--  * Adjuntos PDF, avisos para todos (@everyone), etiquetas en los foros.
--  * Mensajes del bot de reportes (sin usuario) que llegan por el webhook privado.
--  * No leídos por canal según la última visita de cada miembro.

alter table public.mensajes add column if not exists canal text;
update public.mensajes m set canal = h.canal from public.hilos h where m.hilo_id = h.id and m.canal is null;
alter table public.mensajes alter column canal set not null;
alter table public.mensajes alter column hilo_id drop not null;
alter table public.mensajes alter column user_id drop not null;
alter table public.mensajes add column if not exists archivo text;          -- PDF en el bucket "comunidad"
alter table public.mensajes add column if not exists archivo_nombre text;
alter table public.mensajes add column if not exists aviso boolean not null default false;
alter table public.mensajes add column if not exists fijado boolean not null default false;

create index if not exists mensajes_canal_idx on public.mensajes (canal, creado desc) where hilo_id is null;

alter table public.hilos add column if not exists etiqueta text;
alter table public.hilos alter column user_id drop not null;

create table if not exists public.comunidad_visto (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  canal text not null,
  visto_en timestamptz not null default now(),
  primary key (user_id, canal)
);

alter table public.comunidad_visto enable row level security;

drop policy if exists "mis visitas" on public.comunidad_visto;
create policy "mis visitas" on public.comunidad_visto
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Mensajes nuevos por canal desde la última visita (máximo dos semanas hacia atrás).
create or replace function public.no_leidos()
returns table (canal text, nuevos bigint, avisos bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select m.canal, count(*), count(*) filter (where m.aviso)
  from public.mensajes m
  left join public.comunidad_visto v on v.canal = m.canal and v.user_id = auth.uid()
  where not m.oculto
    and (m.user_id is distinct from auth.uid())
    and m.creado > coalesce(v.visto_en, now() - interval '14 days')
  group by m.canal;
$$;
revoke execute on function public.no_leidos from public, anon;
grant execute on function public.no_leidos to authenticated;

-- PDFs además de imágenes, hasta 25 MB.
update storage.buckets
set file_size_limit = 26214400,
    allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp', 'application/pdf']
where id = 'comunidad';
