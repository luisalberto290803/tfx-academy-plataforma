-- Aplicaciones a la mentoría 1 a 1 que llegan desde /mentoria.
-- Las escribe y las lee solo el servidor (llave secret): el formulario pasa por /api/mentoria
-- y el equipo las ve en /admin/mentoria.

create table if not exists public.aplicaciones_mentoria (
  id bigint generated always as identity primary key,
  creado timestamptz not null default now(),
  nombre text not null,
  correo text not null,
  whatsapp text not null,
  cuenta text not null,
  meta text not null,
  freno text,
  preferencia timestamptz,
  estado text not null default 'nueva' check (estado in ('nueva', 'contactada', 'llamada', 'cerrada', 'descartada')),
  notas text
);

create index if not exists aplicaciones_mentoria_creado_idx on public.aplicaciones_mentoria (creado desc);

alter table public.aplicaciones_mentoria enable row level security;
-- Sin políticas: nadie la lee ni la escribe desde el navegador.
