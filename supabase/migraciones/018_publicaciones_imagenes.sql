-- Publicar: imágenes y enlaces en ideas, reportes y avisos.
-- imagenes = [{ "ruta": "img/2026-12-16/uuid.png", "pie": "texto opcional" }]  (archivos en el bucket privado "reportes")
-- enlaces  = [{ "url": "https://...", "texto": "texto opcional" }]  (YouTube se reproduce, TradingView se ve como imagen)
alter table public.publicaciones add column if not exists imagenes jsonb not null default '[]'::jsonb;
alter table public.publicaciones add column if not exists enlaces jsonb not null default '[]'::jsonb;
