-- Comunidad dentro de la plataforma (reemplaza a Discord): canales fijos, temas (hilos) y mensajes.
-- Leen los miembros con sala. Escribe solo el servidor (acciones de /comunidad), que pone el autor,
-- marca si es del equipo y revisa que tenga la sala activa. Así nadie puede hacerse pasar por TFX.

create table if not exists public.hilos (
  id bigint generated always as identity primary key,
  creado timestamptz not null default now(),
  canal text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  titulo text not null check (char_length(titulo) between 3 and 160),
  autor text not null,
  es_equipo boolean not null default false,
  fijado boolean not null default false,
  cerrado boolean not null default false,
  oculto boolean not null default false,
  respuestas int not null default 0,
  ultima_actividad timestamptz not null default now()
);

create index if not exists hilos_canal_idx on public.hilos (canal, fijado desc, ultima_actividad desc);

create table if not exists public.mensajes (
  id bigint generated always as identity primary key,
  creado timestamptz not null default now(),
  hilo_id bigint not null references public.hilos (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  autor text not null,
  ruta text,
  es_equipo boolean not null default false,
  texto text not null check (char_length(texto) between 1 and 5000),
  imagen text,                          -- ruta en el bucket privado "comunidad"
  oculto boolean not null default false,
  utiles int not null default 0
);

create index if not exists mensajes_hilo_idx on public.mensajes (hilo_id, creado);

create table if not exists public.utiles (
  user_id uuid not null references auth.users (id) on delete cascade,
  mensaje_id bigint not null references public.mensajes (id) on delete cascade,
  primary key (user_id, mensaje_id)
);

create table if not exists public.reportes (
  id bigint generated always as identity primary key,
  creado timestamptz not null default now(),
  mensaje_id bigint not null references public.mensajes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  motivo text,
  revisado boolean not null default false,
  unique (mensaje_id, user_id)
);

alter table public.hilos enable row level security;
alter table public.mensajes enable row level security;
alter table public.utiles enable row level security;
alter table public.reportes enable row level security;

drop policy if exists "miembros leen hilos" on public.hilos;
create policy "miembros leen hilos" on public.hilos
  for select to authenticated using (not oculto and public.tiene_sala());

drop policy if exists "miembros leen mensajes" on public.mensajes;
create policy "miembros leen mensajes" on public.mensajes
  for select to authenticated using (not oculto and public.tiene_sala());

drop policy if exists "mis utiles" on public.utiles;
create policy "mis utiles" on public.utiles
  for select to authenticated using (user_id = auth.uid());

-- Imágenes (capturas de gráficos): bucket privado; el servidor sube y entrega enlaces que vencen.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('comunidad', 'comunidad', false, 5242880, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;
