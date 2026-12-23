# Reglas del repositorio tfx-academy-plataforma

- Repositorio público. Nunca subir llaves, tokens, `.env`, `.dev.vars`, datos de alumnos, reportes ni videos.
- Diseño: seguir el lienzo "Plataforma TFX Academy" (tablero Sistema de diseño). Solo Schibsted Grotesk. Nada de IBM Plex Mono ni etiquetas en mayúsculas con espaciado, nada de puntos que parpadean o laten, nada de tarjetas decorativas con datos inventados.
- Verde y rojo solo en la línea de precios. En el resto, sube = dorado, baja = azul frío.
- Títulos en oración normal con una sola frase en dorado.
- El aviso de riesgo va completo en terminal, ideas, reportes y correos de ideas.
- No nombrar a nadie del equipo en textos para clientes. La mentoría no muestra precio.
- Textos en español de México, tono directo y humano.
- Dos idiomas: cada texto que ve el cliente se escribe junto, `t("español", "English")` (ver `lib/idioma.ts`). El español es el original. El panel de administración se queda solo en español.

## Terminal (`terminal/`)
- Código de la terminal macro, con su propio `terminal/CLAUDE.md` (léelo antes de tocar algo ahí). No reescribirla ni pasarla a React.
- Los datos no van en git: viven en el bucket privado R2 `tfx-terminal`. En el repo solo `terminal/data/tv-config.json`; `manual.json` (ISM, Conference Board, UMich, tasas) se edita en Administración → Datos manuales con la plantilla .md y vive en el bucket (la copia del repo es solo respaldo).
- Procesos de datos en `.github/workflows/` (macro, carry, markets, cot, fxindex, sectors, tv, watchdog). Corren solos desde el 16-dic-2026; el repo viejo `tfxbasket` quedó archivado.
