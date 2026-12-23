-- Personas que dejaron sus datos mientras la sala está cerrada (variable PREREGISTRO).
-- Las escribe y las lee solo el servidor: el formulario pasa por /api/preregistro
-- y el equipo las ve en /admin/preregistro.
create table if not exists public.preregistros (
  id bigint generated always as identity primary key,
  creado timestamptz not null default now(),
  nombre text not null,
  correo text not null unique,
  whatsapp text,
  idioma text not null default 'es' check (idioma in ('es', 'en')),
  origen text
);
alter table public.preregistros enable row level security;
-- Sin políticas: nadie la lee ni la escribe desde el navegador.
