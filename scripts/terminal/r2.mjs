// Puente entre la carpeta terminal/ y el bucket privado de R2 donde vive lo que ve el alumno.
//
//   node scripts/terminal/r2.mjs bajar macro.json cot.json ...   trae esos archivos de datos a terminal/data/
//   node scripts/terminal/r2.mjs bajar-todo                      trae todos los datos (para trabajar en local)
//   node scripts/terminal/r2.mjs subir macro.json cot.json ...   sube los que cambiaron desde que se bajaron
//   node scripts/terminal/r2.mjs codigo                          sube la página, assets/ y los datos que se editan a mano
//
// Los datos (salvo manual.json y tv-config.json, que se editan a mano y viven en el repo) ya no se guardan
// en git: los procesos de .github/workflows los bajan del bucket, los recalculan y suben solo lo que cambió.
// Necesita CLOUDFLARE_API_TOKEN y CLOUDFLARE_ACCOUNT_ID, o haber hecho `npx wrangler login`.

import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const BUCKET = "tfx-terminal";
const RAIZ = fileURLToPath(new URL("../../terminal/", import.meta.url));
const DATA = join(RAIZ, "data");
const HUELLAS = join(RAIZ, ".r2-huellas.json"); // qué se bajó y con qué contenido (ignorado por git)

// Todos los archivos de datos que lee la página (data/*.json en el bucket).
export const DATOS = [
  "calendar.json", "carry.json", "charts.json", "cot.json", "dist.json", "fxindex.json", "macro.json",
  "markets.json", "mkt-live.json", "nowcast.json", "reports.json", "seas.json", "sectors.json",
  "sentimiento.json", "sentimiento-motivos.json", "snapshot.json", "tv.json", "vol.json",
];
const MANUALES = ["tv-config.json"]; // manual.json se edita en Administración → Datos manuales y vive en el bucket

let base = ["wrangler"];
try {
  execFileSync("wrangler", ["--version"], { stdio: "ignore" });
} catch {
  base = ["npx", "wrangler"];
}
const wrangler = (...args) => execFileSync(base[0], [...base.slice(1), ...args], { stdio: ["ignore", "pipe", "pipe"] }).toString();
const huella = (ruta) => createHash("sha1").update(readFileSync(ruta)).digest("hex");
const leerHuellas = () => (existsSync(HUELLAS) ? JSON.parse(readFileSync(HUELLAS, "utf8")) : {});

function seguro(nombre) {
  if (!/^[\w.-]+\.json$/.test(nombre)) throw new Error(`Nombre de archivo no válido: ${nombre}`);
  return nombre;
}

function bajar(nombres) {
  mkdirSync(DATA, { recursive: true });
  const h = leerHuellas();
  for (const n of nombres.map(seguro)) {
    const destino = join(DATA, n);
    try {
      wrangler("r2", "object", "get", `${BUCKET}/data/${n}`, "--remote", "--file", destino);
      h[n] = huella(destino);
      console.log("bajado", n);
    } catch {
      console.warn("no está en el bucket (se creará si el proceso lo genera):", n);
      delete h[n];
    }
  }
  writeFileSync(HUELLAS, JSON.stringify(h, null, 1));
}

function subir(nombres) {
  const h = leerHuellas();
  let subidos = 0;
  for (const n of nombres.map(seguro)) {
    const ruta = join(DATA, n);
    if (!existsSync(ruta)) continue;
    // Antes de subir, el JSON tiene que ser válido: nunca se publica un archivo roto.
    JSON.parse(readFileSync(ruta, "utf8"));
    const actual = huella(ruta);
    if (h[n] === actual) continue;
    wrangler("r2", "object", "put", `${BUCKET}/data/${n}`, "--remote", "--file", ruta, "--content-type", "application/json");
    h[n] = actual;
    subidos++;
    console.log("subido", n);
  }
  writeFileSync(HUELLAS, JSON.stringify(h, null, 1));
  console.log(subidos ? `Listo: ${subidos} archivo(s) actualizados en la terminal.` : "Sin cambios.");
}

function archivos(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? archivos(p) : [p];
  });
}

// La página y su código se publican cuando cambian en main (workflow terminal.yml).
function codigo() {
  const lista = ["index.html", "sentimiento.html", ...archivos(join(RAIZ, "assets")).map((p) => relative(RAIZ, p).split(sep).join("/")), ...MANUALES.map((m) => `data/${m}`)];
  const tmp = join(RAIZ, ".r2-codigo.json");
  let anterior = {};
  try {
    wrangler("r2", "object", "get", `${BUCKET}/_manifest-codigo.json`, "--remote", "--file", tmp);
    anterior = JSON.parse(readFileSync(tmp, "utf8"));
  } catch {
    console.log("Primera publicación del código: se sube todo.");
  }
  const nuevo = {};
  let subidos = 0;
  for (const r of lista) {
    const ruta = join(RAIZ, r);
    if (!existsSync(ruta)) continue;
    nuevo[r] = huella(ruta);
    if (anterior[r] === nuevo[r]) continue;
    wrangler("r2", "object", "put", `${BUCKET}/${r}`, "--remote", "--file", ruta);
    subidos++;
    console.log("subido", r);
  }
  writeFileSync(tmp, JSON.stringify(nuevo));
  if (subidos) wrangler("r2", "object", "put", `${BUCKET}/_manifest-codigo.json`, "--remote", "--file", tmp, "--content-type", "application/json");
  console.log(`Listo: ${subidos} archivo(s) de código publicados.`);
}

const [orden, ...resto] = process.argv.slice(2);
if (orden === "bajar") bajar(resto);
else if (orden === "bajar-todo") bajar(DATOS);
else if (orden === "subir") subir(resto);
else if (orden === "codigo") codigo();
else {
  console.error("Uso: node scripts/terminal/r2.mjs bajar|bajar-todo|subir|codigo [archivos]");
  process.exit(1);
}
