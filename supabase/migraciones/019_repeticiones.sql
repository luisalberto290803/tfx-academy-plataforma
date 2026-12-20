-- Repetición de YouTube de cada sesión en vivo, para verla después en la terminal (TV → TFX en vivo).
alter table public.sesiones_vivo add column if not exists repeticion text;
