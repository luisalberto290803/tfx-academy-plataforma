-- Academia: el Programa profesional (un solo curso), avance de cada alumno, sus notas y las preguntas por lección.
-- Las lecciones se cargan aparte desde el editor SQL (el catálogo con los IDs de Stream no va en el repo).
-- Los videos piden URL firmada; el servidor firma cada reproducción. Ver lib/stream.ts.

create table if not exists public.lecciones (
  id bigint generated always as identity primary key,
  orden int not null unique,
  codigo text not null,                 -- "V1", "V2 y V3", "V10 · parte 1"
  titulo text not null,
  stream_uid text not null unique,
  duracion int not null default 0,      -- segundos
  resumen text,
  momentos jsonb not null default '[]', -- [{ "s": 312, "t": "Cómo leer el PMI" }, ...]
  publicada boolean not null default true,
  actualizado timestamptz not null default now()
);

alter table public.lecciones enable row level security;

drop policy if exists "miembros ven las lecciones" on public.lecciones;
create policy "miembros ven las lecciones" on public.lecciones
  for select to authenticated
  using (publicada and public.tiene_sala());

-- Avance: dónde se quedó cada alumno en cada lección y si la marcó como vista.
create table if not exists public.progreso (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  leccion_id bigint not null references public.lecciones (id) on delete cascade,
  segundos int not null default 0,
  vista boolean not null default false,
  vista_en timestamptz,
  actualizado timestamptz not null default now(),
  primary key (user_id, leccion_id)
);

alter table public.progreso enable row level security;

drop policy if exists "mi avance" on public.progreso;
create policy "mi avance" on public.progreso
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Notas privadas del alumno, una por lección.
create table if not exists public.notas (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  leccion_id bigint not null references public.lecciones (id) on delete cascade,
  texto text not null default '' check (char_length(texto) <= 10000),
  actualizado timestamptz not null default now(),
  primary key (user_id, leccion_id)
);

alter table public.notas enable row level security;

drop policy if exists "mis notas" on public.notas;
create policy "mis notas" on public.notas
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Preguntas por lección. Las ven todos los miembros; responde el equipo desde el panel (servidor).
create table if not exists public.preguntas (
  id bigint generated always as identity primary key,
  creado timestamptz not null default now(),
  leccion_id bigint not null references public.lecciones (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  autor text not null default 'Alumno',
  pregunta text not null check (char_length(pregunta) between 3 and 2000),
  respuesta text,
  respondida_en timestamptz,
  oculta boolean not null default false
);

create index if not exists preguntas_leccion_idx on public.preguntas (leccion_id, creado desc);

alter table public.preguntas enable row level security;

drop policy if exists "miembros ven preguntas" on public.preguntas;
create policy "miembros ven preguntas" on public.preguntas
  for select to authenticated
  using ((not oculta and public.tiene_sala()) or user_id = auth.uid());

drop policy if exists "miembros preguntan" on public.preguntas;
create policy "miembros preguntan" on public.preguntas
  for insert to authenticated
  with check (user_id = auth.uid() and respuesta is null and respondida_en is null and not oculta and public.tiene_sala());
