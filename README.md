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
- Terminal: se sirve en /terminal solo a quien tiene sesión y sala activa (o alta manual). Página, código, datos y reportes viven en el bucket privado de R2 `tfx-terminal`; mientras los procesos de datos sigan en el repo tfxbasket, `.github/workflows/terminal.yml` los copia ahí cada 15 minutos.
- Usuarios y base de datos: Supabase.
- Pagos: Stripe.
- Videos de los cursos: Cloudflare Stream con enlaces firmados.
- Correos: Resend.

Las llaves van como secretos de Cloudflare (`wrangler secret put`) o en `.dev.vars` en tu computadora, que nunca se sube.
