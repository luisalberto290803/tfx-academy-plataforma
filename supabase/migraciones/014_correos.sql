-- Registro de correos masivos enviados, para no mandar dos veces el mismo aviso.
-- clave: "idea:12", "vivo:5", "comunidad:33", "semanal:2026-12-13"
create table if not exists public.correos_enviados (
  clave text primary key,
  creado timestamptz not null default now(),
  destinatarios int not null default 0
);
alter table public.correos_enviados enable row level security;
-- Sin políticas: solo el servidor (service role) lee y escribe.
