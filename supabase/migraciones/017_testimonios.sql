-- Testimonios y resultados de la comunidad que se muestran en la página de inicio.
-- Los archivos (videos, portadas y capturas) viven en R2 bajo publico/testimonios/ y se sirven por
-- /resultados/[id]/[archivo]. Nada de esto va en el repo. Los alumnos dieron permiso para usar su nombre, cara y resultados.

create table if not exists public.testimonios (
  id bigserial primary key,
  tipo text not null check (tipo in ('video', 'destacado', 'captura')),
  nombre text not null check (char_length(nombre) between 2 and 80),
  frase text not null default '',          -- lo más importante del testimonio, en texto
  etiqueta text not null default '',       -- por ejemplo "Prueba de fondeo"
  fecha text not null default '',          -- como se muestra, por ejemplo "junio 2026"
  imagen_key text,                         -- captura o portada del video
  imagen_ancho int,
  imagen_alto int,
  video_key text,
  visible boolean not null default true,
  orden int not null default 0,
  creado timestamptz not null default now()
);

create index if not exists testimonios_orden_idx on public.testimonios (tipo, orden);

-- Solo el servidor (llave de servicio) lee y escribe.
alter table public.testimonios enable row level security;
