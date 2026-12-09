-- Suscripciones de la sala. Las escribe solo el servidor (webhook de Stripe con la llave secret).
-- Cada alumno solo puede leer la suya.
create table if not exists public.suscripciones (
  id bigint generated always as identity primary key,
  email text not null,
  user_id uuid references auth.users (id) on delete set null,
  stripe_customer_id text,
  stripe_subscription_id text unique,
  estado text not null,
  plan text,
  precio_id text,
  periodo_fin timestamptz,
  cancela_al_final boolean not null default false,
  actualizado timestamptz not null default now()
);

create index if not exists suscripciones_email_idx on public.suscripciones (lower(email));
create index if not exists suscripciones_user_idx on public.suscripciones (user_id);

alter table public.suscripciones enable row level security;

drop policy if exists "ver mi suscripcion" on public.suscripciones;
create policy "ver mi suscripcion" on public.suscripciones
  for select to authenticated
  using (user_id = auth.uid() or lower(email) = lower(auth.jwt() ->> 'email'));
