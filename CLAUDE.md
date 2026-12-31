# Reglas del repositorio tfx-academy-plataforma

- Repositorio público. Nunca subir llaves, tokens, `.env`, `.dev.vars`, datos de alumnos, reportes ni videos.
- Diseño: seguir la guía visual 2027 de TFX Academy. Solo Schibsted Grotesk. Nada de IBM Plex Mono ni etiquetas en mayúsculas con espaciado, nada de puntos que parpadean o laten, nada de tarjetas decorativas con datos inventados.
- Guía visual 2027: noche en negro (#000, vidrio cálido) y día en blanco cálido. Un solo protagonista dorado (#FFD248) por pantalla; sobre fondo claro la letra dorada es #684E00. Sin verde, rojo ni azul.
- Lo que sube va lleno y lo que baja va hueco (velas, etiquetas); lo neutral es una raya. El signo y la flecha siempre acompañan.
- Los colores salen de los tokens de `app/globals.css` (y de `lib/terminal-capa.ts` en la terminal). `--sel` (dorado) es para botones de acción y para la opción elegida en filtros y selectores; `--act` queda para el menú lateral y las listas. El fondo va liso en toda la plataforma, sin cuadrícula ni grano, y la gráfica de velas (`components/Velas.tsx`) sin líneas de guía (decisión del 30-dic-2026).
- El rayo es el oficial: `components/Rayo.tsx`. Las imágenes del estilo (luz de fondo, objetos en oro, capturas de la terminal) están en `public/estilo/`.
- Títulos en oración normal con una sola frase en dorado.
- El aviso de riesgo va completo en terminal, ideas, reportes y correos de ideas.
- No nombrar a nadie del equipo en textos para clientes. La mentoría no muestra precio.
- Textos en español de México, tono directo y humano.
- Dos idiomas: cada texto que ve el cliente se escribe junto, `t("español", "English")` (ver `lib/idioma.ts`). El español es el original. El panel de administración se queda solo en español.

## Terminal (`terminal/`)
- Código de la terminal macro, con su propio `terminal/CLAUDE.md` (léelo antes de tocar algo ahí). No reescribirla ni pasarla a React.
- Los datos no van en git: viven en el bucket privado R2 `tfx-terminal`. En el repo solo `terminal/data/tv-config.json`; `manual.json` (ISM, Conference Board, UMich, tasas) se edita en Administración → Datos manuales con la plantilla .md y vive en el bucket (la copia del repo es solo respaldo).
- Procesos de datos en `.github/workflows/` (macro, carry, markets, cot, fxindex, sectors, tv, watchdog). Corren solos desde el 16-dic-2026; el repo viejo `tfxbasket` quedó archivado.
