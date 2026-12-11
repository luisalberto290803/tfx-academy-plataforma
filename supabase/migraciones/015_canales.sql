-- Canales de la comunidad en la base de datos, para que el equipo los cree, edite y borre desde Administración → Canales.
-- Antes vivían fijos en lib/comunidad.ts (esa lista queda solo como respaldo si esta tabla no existe).
-- Borrar un canal no borra sus mensajes: dejan de verse. Si se vuelve a crear un canal con la misma dirección, reaparecen.

create table if not exists public.canales (
  slug text primary key check (slug ~ '^[a-z0-9][a-z0-9-]{0,59}$'),
  nombre text not null check (char_length(nombre) between 2 and 60),
  descripcion text not null default '',
  categoria text not null check (char_length(categoria) between 2 and 40),
  tipo text not null default 'chat' check (tipo in ('chat', 'foro')),
  publica text not null default 'todos' check (publica in ('equipo', 'todos')),
  etiquetas text[] not null default '{}',
  orden integer not null default 0,
  creado timestamptz not null default now()
);

alter table public.canales enable row level security;

-- Cualquiera con sesión puede leer la lista; solo el servidor (llave de servicio) escribe.
drop policy if exists "canales_leer" on public.canales;
create policy "canales_leer" on public.canales for select to authenticated using (true);

-- Los 23 canales actuales, iguales al Discord.
insert into public.canales (slug, nombre, descripcion, categoria, tipo, publica, etiquetas, orden) values
  ('reglas-del-servidor', 'reglas', 'Las reglas para participar en la comunidad. Léelas antes de escribir.', 'Lee esto', 'chat', 'equipo', '{}'::text[], 10),
  ('nuevos-usuarios', 'nuevos-usuarios', 'Conoce a los nuevos integrantes de la sala.', 'Comunidad', 'chat', 'equipo', '{}'::text[], 20),
  ('conceptos', 'conceptos', 'Glosario de palabras y abreviaciones que se usan en la sala.', 'Comunidad', 'chat', 'equipo', '{}'::text[], 30),
  ('recursos', 'recursos', 'Links oficiales, brokers, prop firms y herramientas que usa la comunidad.', 'Comunidad', 'chat', 'equipo', '{}'::text[], 40),
  ('broker-cfds', 'broker-cfds', 'Apertura de cuentas con los brokers aliados, retiros y uso del backoffice.', 'Comunidad', 'chat', 'equipo', '{}'::text[], 50),
  ('avisos', 'avisos', 'Inicio de cada sesión, link del directo y cambios o cancelaciones de sesiones, repeticiones y reportes.', 'TFX Terminal', 'chat', 'equipo', '{}'::text[], 60),
  ('resultados', 'resultados', 'Trades ganadores y perdedores, y tus retiros.', 'TFX Terminal', 'chat', 'todos', '{}'::text[], 70),
  ('track-record', 'track-record', 'Seguimiento semanal del reto de fondeo del equipo.', 'TFX Terminal', 'chat', 'equipo', '{}'::text[], 80),
  ('direccion-institucional', 'direccion-institucional', 'Cada día: flujo diario de mercado y sentimiento.', 'TFX Terminal', 'chat', 'equipo', '{}'::text[], 90),
  ('chat-miembros', 'chat-miembros', 'Platica con otros traders de la sala.', 'TFX Terminal', 'chat', 'todos', '{}'::text[], 100),
  ('investigacion', 'investigacion', 'Análisis por sesión: Asia, Pre NY y NY.', 'TFX Terminal', 'chat', 'equipo', '{}'::text[], 110),
  ('documentos', 'documentos', 'Playbooks y documentos en PDF.', 'TFX Terminal', 'chat', 'equipo', '{}'::text[], 120),
  ('indicadores-economicos', 'indicadores-economicos', 'Un reporte por cada dato macro que se publica.', 'TFX Terminal', 'chat', 'equipo', '{}'::text[], 130),
  ('bloomberg', 'bloomberg', 'Resumen del inicio de semana y notas de mercado.', 'TFX Terminal', 'chat', 'equipo', '{}'::text[], 140),
  ('yt-videos', 'yt-videos', 'Videos de YouTube que vale la pena ver.', 'TFX Terminal', 'chat', 'todos', '{}'::text[], 150),
  ('pt-terminal', 'pt-terminal', 'Reportes de Prime Terminal: análisis semanal y reportes bancarios.', 'TFX Terminal', 'chat', 'equipo', '{}'::text[], 160),
  ('mrkt-terminal', 'mrkt-terminal', 'Reportes de MRKT AI: seguimiento de instrumentos, asistente por sesión y Trump Tracker.', 'TFX Terminal', 'chat', 'equipo', '{}'::text[], 170),
  ('central-banks', 'central-banks', 'Una publicación por banco central y mes.', 'TFX Terminal', 'foro', 'equipo', array['USD', 'EUR', 'GBP', 'JPY', 'AUD', 'NZD', 'CAD', 'CHF']::text[], 180),
  ('silva-trades', 'trades-del-equipo', 'Ideas de trading del equipo con escenario, exposición y precio de entrada.', 'TFX Terminal', 'foro', 'equipo', array['FX', 'Índices', 'Metales']::text[], 190),
  ('bank-research', 'bank-research', 'Reportes bancarios del día.', 'TFX Terminal', 'chat', 'equipo', '{}'::text[], 200),
  ('daily-reports', 'daily-reports', 'Daily Report.', 'TFX Terminal', 'chat', 'equipo', '{}'::text[], 210),
  ('resumen-ejecutivo', 'resumen-ejecutivo', 'Resumen ejecutivo del día.', 'TFX Terminal', 'chat', 'equipo', '{}'::text[], 220),
  ('weekly-recap', 'weekly-recap', 'Weekly Recap.', 'TFX Terminal', 'chat', 'equipo', '{}'::text[], 230)
on conflict (slug) do nothing;
