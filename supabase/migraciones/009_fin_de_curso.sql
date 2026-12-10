-- Calificación del Programa profesional al terminarlo (una por alumno).
create table if not exists public.calificaciones (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  nota int not null check (nota between 1 and 5),
  comentario text check (char_length(comentario) <= 2000),
  actualizado timestamptz not null default now()
);

alter table public.calificaciones enable row level security;

drop policy if exists "mi calificacion" on public.calificaciones;
create policy "mi calificacion" on public.calificaciones
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
