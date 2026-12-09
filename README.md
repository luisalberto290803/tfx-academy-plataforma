# TFX Academy · plataforma

Terminal macro, academia, ideas y reportes, comunidad y cobro en una sola app con un solo inicio de sesión.

## Cómo correrla

```bash
npm install
npm run dev        # http://localhost:3000
npm run preview    # versión como corre en Cloudflare
npm run deploy     # publica en Cloudflare Workers
```

## Dónde vive cada cosa

- Código: este repositorio. Solo código: nada de datos, reportes, videos ni llaves.
- Publicación: Cloudflare Workers (cuenta de TFX).
- Datos de la terminal: R2 privado de Cloudflare.
- Usuarios y base de datos: Supabase.
- Pagos: Stripe.
- Videos de los cursos: Cloudflare Stream con enlaces firmados.
- Correos: Resend.

Las llaves van como secretos de Cloudflare (`wrangler secret put`) o en `.dev.vars` en tu computadora, que nunca se sube.
