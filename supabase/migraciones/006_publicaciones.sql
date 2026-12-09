-- Ideas, reportes y avisos que publica el equipo desde /admin/publicar.
-- Los escribe solo el servidor (después de revisar que quien publica es del equipo).
-- Los lee cualquier miembro con la sala activa, alta manual vigente o del equipo, y solo si ya están publicados.

-- ¿Quien tiene la sesión puede ver el contenido de la sala?
create or replace function public.tiene_sala()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.suscripciones s
    where (s.user_id = auth.uid() or lower(s.email) = lower(auth.jwt() ->> 'email'))
      and s.estado in ('active', 'trialing')
  ) or exists (
    select 1 from public.accesos_manuales m
    where lower(m.email) = lower(auth.jwt() ->> 'email') and (m.vence is null or m.vence > now())
  ) or exists (
    select 1 from public.equipo e where lower(e.email) = lower(auth.jwt() ->> 'email')
  );
$$;
revoke execute on function public.tiene_sala from public, anon;
grant execute on function public.tiene_sala to authenticated;

create table if not exists public.publicaciones (
  id bigint generated always as identity primary key,
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now(),
  publicado_en timestamptz,            -- vacío = borrador
  tipo text not null check (tipo in ('idea', 'reporte', 'aviso')),
  titulo text not null,
  resumen text,
  contexto text,
  invalidacion text,
  pares text[] not null default '{}',
  niveles jsonb not null default '[]', -- [{ "k": "Zona de interés", "v": "1.0820" }, ...]
  pdf_path text,                       -- archivo en el bucket privado "reportes"
  autor text
);

create index if not exists publicaciones_publicado_idx on public.publicaciones (publicado_en desc);

alter table public.publicaciones enable row level security;

drop policy if exists "miembros leen lo publicado" on public.publicaciones;
create policy "miembros leen lo publicado" on public.publicaciones
  for select to authenticated
  using (publicado_en is not null and publicado_en <= now() and public.tiene_sala());

-- PDFs de los reportes: bucket privado. Solo el servidor sube archivos y entrega enlaces que vencen.
insert into storage.buckets (id, name, public)
values ('reportes', 'reportes', false)
on conflict (id) do nothing;
