import { getCloudflareContext } from "@opennextjs/cloudflare";
import { CAPA_CSS, CAPA_JS, CARGANDO, menuLateral } from "./terminal-capa";

// La terminal (página, código, datos y reportes) vive en el bucket privado de R2 "tfx-terminal".
// La llena .github/workflows/terminal.yml. Nada de esto se publica como archivo estático:
// todo pasa por app/terminal/[[...ruta]]/route.ts, que revisa sesión y sala antes de entregarlo.

type ObjetoR2 = {
  body: ReadableStream;
  httpEtag: string;
  size: number;
  text(): Promise<string>;
};
type BucketR2 = {
  get(clave: string): Promise<ObjetoR2 | null>;
  head(clave: string): Promise<{ httpEtag: string } | null>;
};

export function bucketTerminal(): BucketR2 | null {
  try {
    const env = getCloudflareContext().env as unknown as Record<string, unknown>;
    return (env.TERMINAL as BucketR2) ?? null;
  } catch {
    return null;
  }
}

// Solo se entrega lo que la terminal necesita. Cualquier otra ruta da 404.
const PERMITIDO = /^(index\.html|sentimiento\.html|assets\/[\w.-]+|data\/[\w.-]+\.json|reports\/[\w-]+\/[^/]+)$/;

export function claveValida(ruta: string): boolean {
  return PERMITIDO.test(ruta) && !ruta.includes("..");
}

const TIPOS: Record<string, string> = {
  html: "text/html; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  css: "text/css; charset=utf-8",
  json: "application/json; charset=utf-8",
  pdf: "application/pdf",
  md: "text/plain; charset=utf-8",
  txt: "text/plain; charset=utf-8",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  svg: "image/svg+xml",
};

export function tipoDe(ruta: string): string {
  const ext = ruta.split(".").pop()?.toLowerCase() ?? "";
  return TIPOS[ext] ?? "application/octet-stream";
}

const REPO_VIEJO = "https://raw.githubusercontent.com/tfxcapitalmx-cmyk/tfxbasket/main/";

// Se agrega a la página de la terminal sin tocar su código:
// - <base> para que data/, assets/ y reports/ se pidan a /terminal/...
// - cualquier lectura al repo público se desvía a /terminal/ (pasa por el candado de sesión)
// - si la sesión vence con la terminal abierta, se manda a entrar de nuevo
// - se oculta el botón de subir reportes (es del equipo, no del alumno)
// - aviso de riesgo completo al pie
export type OpcionesPagina = { integrada?: { plan: string; portal: boolean } };

export function prepararPagina(html: string, opciones: OpcionesPagina = {}): string {
  const cabeza = `<base href="/terminal/">
<script>(function(){var R=${JSON.stringify(REPO_VIEJO)},f=window.fetch.bind(window);
window.fetch=function(u,o){if(typeof u==='string'&&u.indexOf(R)===0)u='/terminal/'+u.slice(R.length);
return f(u,o).then(function(r){if(r.status===401){location.href='/acceso?siguiente=/terminal';}return r;});};})();</script>
<style>#repUp{display:none!important}.tfx-riesgo{max-width:1100px;margin:32px auto 24px;padding:0 24px;font:12px/1.6 system-ui,sans-serif;color:var(--muted,#8a8a8a)}</style>`;
  const pie = `<p class="tfx-riesgo">El trading de divisas, materias primas e índices con CFDs implica alto riesgo y puede causar la pérdida de todo o parte del capital. Los resultados pasados no garantizan resultados futuros. Contenido educativo, no asesoría de inversión personalizada.</p>`;
  // Va justo después de <meta charset> (o de <head>), antes de cualquier enlace relativo.
  const charset = html.match(/<meta charset[^>]*>/i);
  const extra = opciones.integrada ? `<style>${CAPA_CSS}</style><script>${CAPA_JS}</script>` : "";
  let salida = charset
    ? html.replace(charset[0], `${charset[0]}${cabeza}${extra}`)
    : html.replace(/<head>/i, `<head>${cabeza}${extra}`);
  if (opciones.integrada) {
    // Las letras de la terminal (Montserrat, Syncopate, IBM Plex Mono) ya no se usan: va Schibsted Grotesk local.
    salida = salida.replace(/<link[^>]+fonts\.googleapis\.com\/css2[^>]*>/i, "");
    salida = salida.replace(/<body([^>]*)>/i, `<body$1>${menuLateral(opciones.integrada.plan, opciones.integrada.portal)}${CARGANDO}`);
  }
  salida = salida.replace(/<\/body>/i, `${pie}</body>`);
  return salida;
}
