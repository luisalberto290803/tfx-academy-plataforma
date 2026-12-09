// Copia la terminal (página, código, datos y reportes) de una carpeta local al bucket privado de R2.
// Uso: node scripts/terminal/sincronizar.mjs <carpeta-de-la-terminal>
// Solo sube lo que cambió desde la última vez (compara contra _manifest.json guardado en el bucket)
// y borra del bucket lo que ya no existe. Necesita CLOUDFLARE_API_TOKEN y CLOUDFLARE_ACCOUNT_ID.

import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";

const BUCKET = "tfx-terminal";
const origen = process.argv[2];
if (!origen || !existsSync(join(origen, "index.html"))) {
  console.error("Falta la carpeta de la terminal (con index.html).");
  process.exit(1);
}

function archivos(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? archivos(p) : [p];
  });
}

// Lo que la terminal necesita para funcionar. reports/entrada es la bandeja de subida: no se publica.
const lista = ["index.html", ...archivos(join(origen, "assets")), ...archivos(join(origen, "data")), ...(existsSync(join(origen, "reports")) ? archivos(join(origen, "reports")) : [])]
  .map((p) => (p === "index.html" ? p : relative(origen, p).split(sep).join("/")))
  .filter((r) => !/(^|\/)\.gitkeep$/.test(r) && r !== "reports/README.md" && !r.startsWith("reports/entrada/"))
  .filter((r) => !r.startsWith("data/") || r.endsWith(".json"));

const tmp = mkdtempSync(join(tmpdir(), "terminal-"));
let base = ["wrangler"];
try {
  execFileSync("wrangler", ["--version"], { stdio: "ignore" });
} catch {
  base = ["npx", "wrangler"];
}
const wrangler = (...args) => execFileSync(base[0], [...base.slice(1), ...args], { stdio: ["ignore", "pipe", "pipe"] }).toString();

let anterior = {};
try {
  wrangler("r2", "object", "get", `${BUCKET}/_manifest.json`, "--remote", "--file", join(tmp, "m.json"));
  anterior = JSON.parse(readFileSync(join(tmp, "m.json"), "utf8"));
} catch {
  console.log("Sin manifiesto previo: se sube todo.");
}

const actual = {};
let subidos = 0;
for (const r of lista) {
  const ruta = join(origen, r);
  const huella = createHash("sha1").update(readFileSync(ruta)).digest("hex");
  actual[r] = huella;
  if (anterior[r] === huella) continue;
  wrangler("r2", "object", "put", `${BUCKET}/${r}`, "--remote", "--file", ruta);
  console.log("subido", r);
  subidos++;
}

let borrados = 0;
for (const r of Object.keys(anterior)) {
  if (actual[r]) continue;
  try {
    wrangler("r2", "object", "delete", `${BUCKET}/${r}`, "--remote");
    console.log("borrado", r);
    borrados++;
  } catch (e) {
    console.warn("no se pudo borrar", r, e.message);
    actual[r] = anterior[r];
  }
}

if (subidos || borrados || !Object.keys(anterior).length) {
  writeFileSync(join(tmp, "m.json"), JSON.stringify(actual));
  wrangler("r2", "object", "put", `${BUCKET}/_manifest.json`, "--remote", "--file", join(tmp, "m.json"), "--content-type", "application/json");
}
console.log(`Listo: ${subidos} subidos, ${borrados} borrados, ${lista.length} en total.`);
