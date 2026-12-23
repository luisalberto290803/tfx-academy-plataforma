// Idioma de la plataforma: español (por omisión) o inglés.
// Los textos van juntos en el código, primero en español y luego en inglés: t("Entrar", "Sign in").
// - En el servidor: const { t, idioma } = await textos()  (lib/idioma-servidor.ts)
// - En el navegador: const { t, idioma } = useTextos()    (components/Idioma.tsx)
// - En funciones de lib/: reciben `idioma` (si falta, español) y usan traductor(idioma).
// La elección vive en la cookie tfx-idioma y en la cuenta (user_metadata.idioma), que es la que usan los correos.
// Lista completa para revisar traducciones: node scripts/idioma/exportar.mjs

export type Idioma = "es" | "en";
export type T = <A>(es: A, en: A) => A;

export const COOKIE_IDIOMA = "tfx-idioma";
export const UN_ANO = 365 * 24 * 3600;

export const esIdioma = (v: unknown): v is Idioma => v === "es" || v === "en";
export const aIdioma = (v: unknown): Idioma => (v === "en" ? "en" : "es");

export const traductor =
  (idioma: Idioma): T =>
  (es, en) =>
    idioma === "en" ? en : es;

// Formato de fechas y números.
export const region = (idioma: Idioma) => (idioma === "en" ? "en-US" : "es-MX");
