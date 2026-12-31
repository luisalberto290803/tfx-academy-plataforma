import { getCloudflareContext } from "@opennextjs/cloudflare";
import { CAPA_CSS, capaJs, cargando, menuLateral } from "./terminal-capa";
import { riesgo } from "./publicaciones";
import type { Idioma } from "./idioma";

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

const CODIGO = /^(index\.html|sentimiento\.html|assets\/)/;

// El código de la terminal llega al bucket solo desde main. En la vista previa se lee del que trae la rama
// (vista-previa.yml lo copia a public/_terminal-prueba); los datos siguen saliendo del bucket.
async function codigoDePrueba(env: Record<string, unknown>, clave: string): Promise<ObjetoR2 | null> {
  const archivos = env.ASSETS as { fetch(url: string): Promise<Response> } | undefined;
  if (!archivos) return null;
  const nombre = clave.endsWith(".html") ? `${clave}.txt` : clave;
  const r = await archivos.fetch(`https://assets.local/_terminal-prueba/${nombre}`);
  if (!r.ok || !r.body) return null;
  return { body: r.body as ReadableStream, httpEtag: r.headers.get("etag") ?? `"${Date.now()}"`, size: 0, text: () => r.text() };
}

export function bucketTerminal(): BucketR2 | null {
  try {
    const env = getCloudflareContext().env as unknown as Record<string, unknown>;
    const bucket = (env.TERMINAL as BucketR2) ?? null;
    if (!bucket || env.VISTA_PREVIA !== "si") return bucket;
    const leer = async (clave: string) =>
      (CODIGO.test(clave) ? await codigoDePrueba(env, clave) : null) ?? (await bucket.get(clave));
    return { get: leer, head: async (clave) => (CODIGO.test(clave) ? null : bucket.head(clave)) };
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
export type OpcionesPagina = { integrada?: { idioma: Idioma; plan: string; portal: boolean } };

export function prepararPagina(html: string, opciones: OpcionesPagina = {}): string {
  const idioma = opciones.integrada?.idioma ?? "es";
  const cabeza = `<base href="/terminal/">
<script>(function(){var R=${JSON.stringify(REPO_VIEJO)},f=window.fetch.bind(window);
window.fetch=function(u,o){if(typeof u==='string'&&u.indexOf(R)===0)u='/terminal/'+u.slice(R.length);
return f(u,o).then(function(r){if(r.status===401){location.href='/acceso?siguiente=/terminal';}return r;});};})();</script>
<style>#repUp{display:none!important}.tfx-riesgo{max-width:1100px;margin:32px auto 24px;padding:0 24px;font:12px/1.6 system-ui,sans-serif;color:var(--muted,#8a8a8a)}</style>`;
  const pie = `<p class="tfx-riesgo">${riesgo(idioma)}</p>`;
  // Va justo después de <meta charset> (o de <head>), antes de cualquier enlace relativo.
  const charset = html.match(/<meta charset[^>]*>/i);
  const extra = opciones.integrada ? `<style>${CAPA_CSS}</style><script>${capaJs(idioma)}</script>` : "";
  let salida = charset
    ? html.replace(charset[0], `${charset[0]}${cabeza}${extra}`)
    : html.replace(/<head>/i, `<head>${cabeza}${extra}`);
  if (opciones.integrada) {
    // Las letras de la terminal (Montserrat, Syncopate, IBM Plex Mono) ya no se usan: va Schibsted Grotesk local.
    salida = salida.replace(/<link[^>]+fonts\.googleapis\.com\/css2[^>]*>/i, "");
    salida = salida.replace(/<body([^>]*)>/i, `<body$1>${menuLateral(opciones.integrada.plan, opciones.integrada.portal, idioma)}${cargando(idioma)}`);
  }
  salida = salida.replace(/<\/body>/i, `${pie}</body>`);
  return salida;
}
