// Motivos del día (Sentimiento de mercado): Claude busca las noticias macro de hoy, las cruza con los precios
// de data/sentimiento.json y redacta un borrador con los 5 motivos y el resumen overnight.
// El borrador NO se publica solo: queda en el bucket privado (privado/sentimiento-borrador.json) y el equipo
// lo revisa y aprueba en Administración → Sentimiento.
// Correr desde terminal/: `ANTHROPIC_API_KEY=… node scripts/sentimiento/motivos.mjs`.
import { readFileSync, writeFileSync } from "node:fs";

const KEY = process.env.ANTHROPIC_API_KEY;
const MODELO = process.env.MODELO_MOTIVOS || "claude-sonnet-5-5";
const SALIDA = "data/sentimiento-borrador.json";

const regimen = (s) => (s < 30 ? "Risk Off" : s < 45 ? "Cauteloso" : s <= 55 ? "Neutral" : s <= 70 ? "Constructivo" : "Risk On");

function contexto(d) {
  const rr = d.rr || [], L = rr.at(-1), P = rr.at(-6);
  const lineas = [];
  if (L) lineas.push(`Score de riesgo al ${L.date}: ${L.score}/100 (${regimen(L.score)}), cambio en 5 sesiones ${P ? (L.score - P.score).toFixed(1) : "s/d"}. VIX ${L.vix}, spread HY ${L.hy_oas}, AUD/JPY ${L.audjpy} (${L.audjpy_chg20}% en 20 sesiones), S&P 500 ${L.spx} (${L.spx_chg20}% en 20 sesiones), Treasury 10Y ${L.ust10y}% (${L.ust10y_chg20_bp} pb en 20 sesiones), curva 2s10s ${L.curve_2s10s}.`);
  if (d.overnight?.length) {
    lineas.push("Overnight (cambio % desde el cierre de NY; Asia 17:00-03:00 ET, Europa 03:00-08:00, NY desde 08:00):");
    for (const o of d.overnight) lineas.push(`- ${o.instrumento}: Asia ${o.asia}, Europa ${o.europa}, NY ${o.ny}, total ${o.total}, último ${o.ultimo} (${o.hora_utc} UTC)`);
  }
  if (d.regional?.length) {
    lineas.push("Cierres regionales:");
    for (const x of d.regional) lineas.push(`- ${x.indice} (${x.region}): ${x.cambio_pct}%`);
  }
  if (d.ratios?.length) {
    const por = {};
    for (const x of d.ratios) (por[x.ratio] ||= []).push(x);
    lineas.push("Ratios intermercado (último y cambio % a 20 sesiones):");
    for (const [k, v] of Object.entries(por)) { const u = v.at(-1), a = v.at(-21); if (u && a) lineas.push(`- ${k}: ${u.value} (${((100 * (u.value - a.value)) / a.value).toFixed(2)}%)`); }
  }
  return lineas.join("\n");
}

const INSTRUCCIONES = (hoy, ctx) => `Hoy es ${hoy}. Eres el analista macro de una terminal de trading de divisas para alumnos en México.
Busca en la web las noticias macro de las últimas 24-36 horas que mueven el apetito por riesgo global (bancos centrales, datos económicos, tasas, dólar, bolsas, materias primas, geopolítica con impacto en mercados). Prefiere fuentes oficiales (federalreserve.gov, bls.gov, bea.gov, census.gov, ecb.europa.eu, boj.or.jp) y agencias o medios financieros serios.

Estos son los precios y señales de la terminal. Úsalos como evidencia y no inventes cifras de precios que no estén aquí:
${ctx}

Redacta exactamente 5 motivos que expliquen por qué el sentimiento está donde está, ordenados del más al menos importante, y un resumen de lo que pasó en las sesiones de Asia, Europa y la apertura de NY.
Reglas de redacción:
- Español de México, tono directo y humano, frases cortas. Sin guiones largos, sin comillas tipográficas, sin frases de relleno.
- Escribe con tus propias palabras: nunca copies frases de los artículos.
- Nada de conceptos ICT o SMC, nada de recomendaciones de compra o venta, nada de predicciones presentadas como seguras.
- titulo: una frase corta en oración normal (máximo 60 caracteres).
- texto: 2 o 3 frases (máximo 60 palabras) con el hecho y por qué importa para el riesgo.
- evidencia: una línea con el precio que lo confirma, tomado de los datos de arriba.
- fuente: medio y fecha (ejemplo: "Reserva Federal, 16/12/2026"); url: el enlace https de esa fuente.

Al final responde SOLO con un bloque \`\`\`json con esta forma:
{"motivos":[{"tipo":"driver","n":1,"titulo":"","texto":"","evidencia":"","fuente":"","url":""}, ... 5 en total ...,{"tipo":"overnight","evidencia":"","texto":""}]}`;

async function claude(mensajes) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": KEY, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({
      model: MODELO, max_tokens: 4000, messages: mensajes,
      tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 6 }],
    }),
    signal: AbortSignal.timeout(240000),
  });
  if (!res.ok) throw new Error(`API de Claude: HTTP ${res.status} ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

function validar(j) {
  const m = j?.motivos;
  if (!Array.isArray(m)) throw new Error("respuesta sin lista de motivos");
  const drivers = m.filter((x) => x.tipo === "driver");
  const ov = m.find((x) => x.tipo === "overnight");
  if (drivers.length !== 5) throw new Error(`se esperaban 5 motivos y llegaron ${drivers.length}`);
  for (const d of drivers) {
    for (const k of ["titulo", "texto", "evidencia"]) if (typeof d[k] !== "string" || !d[k].trim()) throw new Error(`motivo ${d.n} sin ${k}`);
    if (d.url && !/^https:\/\//.test(d.url)) d.url = "";
  }
  const limpio = (s) => String(s ?? "").replace(/[—–]/g, ",").replace(/[“”]/g, '"').replace(/[‘’]/g, "'").trim();
  return [
    ...drivers.sort((a, b) => a.n - b.n).map((d, i) => ({ tipo: "driver", n: i + 1, titulo: limpio(d.titulo), texto: limpio(d.texto), evidencia: limpio(d.evidencia), fuente: limpio(d.fuente), url: d.url || "" })),
    ...(ov ? [{ tipo: "overnight", evidencia: limpio(ov.evidencia), texto: limpio(ov.texto) }] : []),
  ];
}

async function main() {
  if (!KEY) { console.log("::warning::Falta el secreto ANTHROPIC_API_KEY: no se generan motivos."); process.exit(0); }
  const datos = JSON.parse(readFileSync("data/sentimiento.json", "utf8"));
  const hoy = new Intl.DateTimeFormat("es-MX", { timeZone: "America/New_York", dateStyle: "full" }).format(new Date());
  const mensajes = [{ role: "user", content: INSTRUCCIONES(hoy, contexto(datos)) }];
  let r, busquedas = 0;
  for (let vuelta = 0; vuelta < 4; vuelta++) {
    r = await claude(mensajes);
    busquedas += r.content.filter((b) => b.type === "server_tool_use").length;
    if (r.stop_reason !== "pause_turn") break;
    mensajes.push({ role: "assistant", content: r.content }); // la búsqueda sigue en curso: se le deja continuar
  }
  const texto = r.content.filter((b) => b.type === "text").map((b) => b.text).join("\n");
  const bloque = texto.match(/```json\s*([\s\S]*?)```/);
  const motivos = validar(JSON.parse(bloque ? bloque[1] : texto.slice(texto.indexOf("{"), texto.lastIndexOf("}") + 1)));
  const borrador = { generado: new Date().toISOString(), modelo: MODELO, busquedas, uso: r.usage, motivos };
  writeFileSync(SALIDA, JSON.stringify(borrador, null, 1));
  console.log(`Borrador listo: ${motivos.filter((m) => m.tipo === "driver").length} motivos, ${busquedas} búsquedas, tokens ${JSON.stringify(r.usage)}`);
}

main().catch((e) => { console.error(e.message); process.exit(1); });
