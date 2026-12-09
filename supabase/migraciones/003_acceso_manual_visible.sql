-- Quien fue dado de alta a mano (transferencia, equipo, beca) también entra a la sala y a la terminal.
-- Cada alumno puede leer solo su propia fila; nadie puede escribir desde la app.

alter table public.accesos_manuales add column if not exists vence timestamptz;
comment on column public.accesos_manuales.vence is 'Fin del acceso. Vacío = sin fecha de fin (equipo).';

drop policy if exists "ver mi acceso manual" on public.accesos_manuales;
create policy "ver mi acceso manual" on public.accesos_manuales
  for select to authenticated
  using (lower(email) = lower(auth.jwt() ->> 'email'));

-- Ejemplos:
-- insert into public.accesos_manuales (email, motivo, vence) values ('correo@ejemplo.com', 'transferencia', now() + interval '1 month');
-- insert into public.accesos_manuales (email, motivo) values ('correo@ejemplo.com', 'equipo');
