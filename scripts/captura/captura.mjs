// Fotografía la terminal con sus datos reales para las imágenes públicas del sitio. Solo lectura.
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync } from "node:fs";
import { chromium } from "playwright-core";
import { prepararPagina } from "/tmp/captura/terminal.mjs";
const tipos = { html: "text/html; charset=utf-8", js: "text/javascript", css: "text/css", json: "application/json", woff2: "font/woff2" };
createServer((q, r) => {
  const u = new URL(q.url, "http://x");
  const idioma = u.searchParams.get("l") === "en" ? "en" : "es";
  if (u.pathname === "/terminal") {
    r.setHeader("content-type", tipos.html);
    const letra = '<style>@font-face{font-family:Calibri;src:url(/fuentes/schibsted-grotesk-latin.woff2) format("woff2");font-weight:400 900}</style></head>'; // los números usan una letra del sistema que aquí no existe
    return r.end(prepararPagina(readFileSync("terminal/index.html", "utf8"), { integrada: { idioma, plan: idioma === "en" ? "The room" : "La sala", portal: false } }).replace(/<\/head>/i, letra));
  }
  const f = u.pathname.startsWith("/terminal/") ? u.pathname.slice(1) : "public" + u.pathname;
  if (f.includes("..") || !existsSync(f)) { r.statusCode = 404; return r.end(); }
  r.setHeader("content-type", tipos[f.split(".").pop()] ?? "application/octet-stream");
  r.end(readFileSync(f));
}).listen(8099);
mkdirSync("capturas", { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
for (const idioma of ["es", "en"]) {
  const p = await b.newPage({ viewport: { width: 1440, height: 786 }, deviceScaleFactor: 2, timezoneId: "America/Cancun" });
  p.on("pageerror", (e) => console.log("error de página:", e.message));
  await p.goto(`http://localhost:8099/terminal?l=${idioma}#resumen`);
  await p.waitForSelector("#tfxCarga", { state: "detached", timeout: 60000 });
  for (const g of ["contexto"]) {
    await p.click(`#tfxLado [data-ir="${g}"]`);
    await p.waitForTimeout(4000);
    await p.screenshot({ path: `capturas/${g}-${idioma}.jpg`, type: "jpeg", quality: 92 });
  }
  await p.close();
}
await b.close();
process.exit(0);
