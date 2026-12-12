-- Material de estudio de la academia (PDF, Excel, Word). Los archivos viven en el bucket privado de R2
-- "tfx-terminal" bajo academia/material/ y solo se descargan por /academia/material/[id] con la sala activa.
-- El catálogo inicial (con los IDs de Drive) se carga aparte desde el editor SQL: no va en el repo.

create table if not exists public.materiales (
  id bigserial primary key,
  nombre text not null check (char_length(nombre) between 1 and 160),   -- como se muestra
  archivo text not null,                                                  -- nombre del archivo al descargar
  tipo text not null default '',                                          -- pdf, xlsx, docx...
  bytes bigint not null default 0,
  lecciones int[] not null default '{}',                                  -- órdenes de las lecciones donde aparece
  grupo text,                                                             -- para material general (sin lección)
  orden int not null default 0,
  r2_key text not null unique,
  drive_id text unique,                                                   -- de dónde se importa (si viene de Drive)
  subido boolean not null default false,                                  -- ya está en R2
  creado timestamptz not null default now()
);

create index if not exists materiales_lecciones_idx on public.materiales using gin (lecciones);

-- Solo el servidor (llave de servicio) lee y escribe. Los miembros lo ven a través de las páginas de la academia.
alter table public.materiales enable row level security;
