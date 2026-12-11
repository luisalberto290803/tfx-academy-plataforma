-- Comunidad: hasta 4 imágenes por mensaje y GIF (10 MB por imagen). En vivo: banner de la sesión.
alter table public.mensajes add column if not exists imagenes text[] not null default '{}';
alter table public.sesiones_vivo add column if not exists banner text;   -- ruta en el bucket "comunidad"

update storage.buckets
set allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf']
where id = 'comunidad';
