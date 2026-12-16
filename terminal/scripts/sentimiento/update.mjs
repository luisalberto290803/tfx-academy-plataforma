// Sentimiento de mercado: descarga FRED, CFTC y Yahoo, arma los datasets de terminal/sentimiento.html
// y escribe data/sentimiento.json. Correr desde terminal/: `FRED_API_KEY=… node scripts/sentimiento/update.mjs`.
// Código de salida 1 = no se escribe nada y se conserva el archivo anterior.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { alinear, scoreDiario, semanal, rv20, sesiones, redondear as r } from "./core.mjs";
import { yahoo, sleep } from "../markets/yahoo.mjs";

const KEY = process.env.FRED_API_KEY;
const SALIDA = "data/sentimiento.json";
const hoy = new Date().toISOString().slice(0, 10);
const avisos = [];

async function fred(id, desde) {
  const url = `https://api.stlouisfed.org/fred/series/observations?series_id=${id}&api_key=${KEY}&file_type=json&observation_start=${desde}`;
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(60000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const j = await res.json();
      return j.observations.filter((o) => o.value !== ".").map((o) => [o.date, +o.value]);
    } catch (e) {
      if (i === 2) throw new Error(`${id}: ${e.message}`);
      await sleep(3000 * (i + 1));
    }
  }
}

// ---------- Score de riesgo (diario desde 2024, semanal 2000-2023) ----------
async function riesgo() {
  const s = {};
  for (const id of ["VIXCLS", "BAMLH0A0HYM2", "SP500", "DGS10", "T10Y2Y", "DTWEXBGS", "DEXJPUS", "DEXUSAL", "BAA10Y", "NASDAQCOM"]) {
    s[id] = await fred(id, "1998-06-01");
    console.log(`${id}: ${s[id].length} obs, último ${s[id].at(-1)?.[0]}`);
  }
  const fechas = s.VIXCLS.map((o) => o[0]);
  const al = (id) => alinear(fechas, s[id]);
  const jpy = al("DEXJPUS"), aud = al("DEXUSAL");
  const audjpy = fechas.map((_, i) => (jpy[i] && aud[i] ? jpy[i] * aud[i] : null));
  const vix = al("VIXCLS"), dgs10 = al("DGS10");

  // Diario: crédito HY de ICE BofA y S&P 500 (en FRED solo hay historia reciente de ambos).
  const hy = al("BAMLH0A0HYM2"), spx = al("SP500"), curva = al("T10Y2Y"), usd = al("DTWEXBGS");
  const dia = scoreDiario(fechas, { vix, hy, audjpy, spx, ust10y: dgs10 }, "2024-01-01");
  const rr = dia.map((f) => ({
    date: f.fecha, score: r(f.score, 1),
    s_vix: Math.round(f.s.vix), s_hy: Math.round(f.s.hy), s_audjpy: Math.round(f.s.audjpy), s_spx: Math.round(f.s.spx), s_ust10y: Math.round(f.s.ust10y),
    vix: r(vix[f.i], 2), hy_oas: r(hy[f.i], 2), audjpy: r(audjpy[f.i], 2), spx: Math.round(spx[f.i]), ust10y: r(dgs10[f.i], 2),
    curve_2s10s: r(curva[f.i], 2), usd_broad: r(usd[f.i], 2),
    audjpy_chg20: r(f.chg.audjpy, 2), spx_chg20: r(f.chg.spx, 2), ust10y_chg20_bp: Math.round(f.chg.ust10y),
  }));

  // Semanal desde 2000 con sustitutos de historia larga: BAA10Y por el HY y Nasdaq Composite por el S&P 500.
  const largo = semanal(scoreDiario(fechas, { vix, hy: al("BAA10Y"), audjpy, spx: al("NASDAQCOM"), ust10y: dgs10 }, "2000-01-01"))
    .filter((f) => f.fecha < rr[0].date) // cubre también 2024, hasta que el HY de ICE tiene un año de historia en FRED
    .map((f) => ({
      date: f.fecha, score: r(f.score, 1),
      s_vix: Math.round(f.s.vix), s_credit: Math.round(f.s.hy), s_audjpy: Math.round(f.s.audjpy), s_equity: Math.round(f.s.spx), s_ust10y: Math.round(f.s.ust10y),
      vix: r(vix[f.i], 2), audjpy_chg20: r(f.chg.audjpy, 2),
    }));
  if (rr.length < 200 || largo.length < 1100) throw new Error(`score de riesgo incompleto (${rr.length} diarios, ${largo.length} semanales)`);
  return { rr, rr_long: largo };
}

// ---------- Volatilidad realizada (H.10 vía FRED) ----------
const H10 = { EUR: ["DEXUSEU", false], GBP: ["DEXUSUK", false], JPY: ["DEXJPUS", true], CHF: ["DEXSZUS", true], CAD: ["DEXCAUS", true], AUD: ["DEXUSAL", false], NZD: ["DEXUSNZ", false], MXN: ["DEXMXUS", true] };
async function volatilidad() {
  const filas = [];
  for (const [ccy, [id]] of Object.entries(H10)) {
    const obs = await fred(id, "2023-01-01");
    for (const [date, v] of rv20(obs)) if (date >= "2024-06-01") filas.push({ date, ccy, rv20: v });
  }
  return filas;
}

// ---------- Posicionamiento COT (CFTC TFF, futuros) ----------
const COT = [["USD (DXY)", "098662"], ["EUR", "099741"], ["GBP", "096742"], ["JPY", "097741"], ["CHF", "092741"], ["CAD", "090741"], ["AUD", "232741"], ["NZD", "112741"], ["MXN", "095741"]];
async function cot() {
  const filas = [];
  const headers = process.env.SOCRATA_APP_TOKEN ? { "X-App-Token": process.env.SOCRATA_APP_TOKEN } : {};
  for (const [ccy, code] of COT) {
    const q = new URLSearchParams({
      $select: "report_date_as_yyyy_mm_dd,open_interest_all,lev_money_positions_long,lev_money_positions_short,asset_mgr_positions_long,asset_mgr_positions_short",
      $where: `cftc_contract_market_code='${code}' AND report_date_as_yyyy_mm_dd >= '2023-06-01'`,
      $order: "report_date_as_yyyy_mm_dd ASC", $limit: "5000",
    });
    const res = await fetch(`https://publicreporting.cftc.gov/resource/gpe5-46if.json?${q}`, { headers, signal: AbortSignal.timeout(60000) });
    if (!res.ok) throw new Error(`COT ${ccy}: HTTP ${res.status}`);
    for (const x of await res.json())
      filas.push({ date: x.report_date_as_yyyy_mm_dd.slice(0, 10), ccy, open_interest: +x.open_interest_all, lev_net: x.lev_money_positions_long - x.lev_money_positions_short, am_net: x.asset_mgr_positions_long - x.asset_mgr_positions_short });
    await sleep(500);
  }
  return filas.sort((a, b) => a.date.localeCompare(b.date));
}

// ---------- Yahoo: ratios intermercado, overnight y cierres regionales ----------
async function chart(sym, params, tries = 4) {
  let last;
  for (let i = 0; i < tries; i++) {
    const host = i % 2 ? "query2" : "query1";
    try {
      const res = await fetch(`https://${host}.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?${params}`, { headers: { "User-Agent": "Mozilla/5.0 (compatible; tfx-data-bot)" }, signal: AbortSignal.timeout(60000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const j = await res.json();
      const x = j.chart?.result?.[0];
      if (!x) throw new Error("respuesta vacía");
      return x;
    } catch (e) { last = e; await sleep(3000 * (i + 1)); }
  }
  throw new Error(`${sym}: ${last.message}`);
}
const iso8 = (n) => { const s = String(n); return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`; };

async function ajustados(sym) {
  const x = await chart(sym, `range=5y&interval=1d&includeAdjustedClose=true`);
  const adj = x.indicators.adjclose?.[0]?.adjclose || x.indicators.quote[0].close;
  const out = new Map();
  x.timestamp.forEach((t, k) => { if (Number.isFinite(adj[k])) out.set(new Date((t + (x.meta.gmtoffset || 0)) * 1000).toISOString().slice(0, 10), adj[k]); });
  return out;
}

async function ratios() {
  const desde = "2023-12-01", filas = [];
  const cociente = (nombre, a, b, k = 1) => {
    for (const [d, va] of a) { const vb = b.get(d); if (d >= desde && vb) filas.push({ date: d, ratio: nombre, value: r((va / vb) * k, 5) }); }
  };
  cociente("copper_gold", await ajustados("HG=F"), await ajustados("GC=F"), 1000);
  cociente("xly_xlp", await ajustados("XLY"), await ajustados("XLP"));
  cociente("hyg_ief", await ajustados("HYG"), await ajustados("IEF"));
  cociente("sphb_splv", await ajustados("SPHB"), await ajustados("SPLV"));
  for (const [nombre, sym] of [["audjpy", "AUDJPY=X"], ["mxnjpy", "MXNJPY=X"]]) {
    for (const v of await yahoo(sym, Date.parse(desde), Date.now(), 5)) filas.push({ date: iso8(v[0]), ratio: nombre, value: v[4] });
  }
  return filas.sort((a, b) => a.date.localeCompare(b.date) || a.ratio.localeCompare(b.ratio));
}

const OVERNIGHT = [
  ["Futuro S&P 500", "ES=F", 2], ["Futuro Nasdaq 100", "NQ=F", 1], ["Futuro bono 10 años EE.UU.", "ZN=F", 3], ["Índice dólar (DXY)", "DX-Y.NYB", 3],
  ["USD/JPY", "JPY=X", 3], ["AUD/JPY", "AUDJPY=X", 3], ["EUR/USD", "EURUSD=X", 5], ["Oro", "GC=F", 1], ["Cobre", "HG=F", 4], ["Petróleo WTI", "CL=F", 2],
];
async function overnight() {
  const filas = [];
  for (const [instrumento, sym, dec] of OVERNIGHT) {
    const x = await chart(sym, "range=5d&interval=15m");
    const q = x.indicators.quote[0].close;
    const barras = x.timestamp.map((t, k) => [t, q[k]]).filter((b) => Number.isFinite(b[1]));
    const s = sesiones(barras, dec);
    if (s) filas.push({ instrumento, ...s });
    else avisos.push(`overnight sin datos: ${instrumento}`);
    await sleep(300);
  }
  return filas;
}

const REGIONALES = [["Nikkei 225", "Asia", "^N225"], ["Hang Seng", "Asia", "^HSI"], ["DAX", "Europa", "^GDAXI"], ["Euro Stoxx 50", "Europa", "^STOXX50E"], ["FTSE 100", "Europa", "^FTSE"]];
async function regionales() {
  const filas = [];
  for (const [indice, region, sym] of REGIONALES) {
    const x = await chart(sym, "range=10d&interval=1d");
    const c = x.indicators.quote[0].close.map((v, k) => [x.timestamp[k], v]).filter((b) => Number.isFinite(b[1]));
    const ultimo = x.meta.regularMarketPrice ?? c.at(-1)[1];
    const previo = c.length > 1 ? c.at(-2)[1] : null;
    if (!previo) { avisos.push(`cierre regional sin previo: ${indice}`); continue; }
    filas.push({ indice, region, ultimo: r(ultimo, 2), cierre_previo: r(previo, 2), cambio_pct: r((100 * (ultimo - previo)) / previo, 2), hora_utc: new Date((x.meta.regularMarketTime ?? c.at(-1)[0]) * 1000).toISOString().slice(0, 16) });
  }
  return filas;
}

// Cada bloque es independiente: si uno falla se conserva lo que había en el archivo anterior.
async function main() {
  if (!KEY) throw new Error("Falta el secreto FRED_API_KEY");
  let previo = {};
  try { if (existsSync(SALIDA)) previo = JSON.parse(readFileSync(SALIDA, "utf8")); } catch { console.log("Sin archivo anterior válido: se arma desde cero."); }
  const nuevo = { ...previo };
  const bloques = { riesgo, rv: volatilidad, cot, ratios, overnight, regional: regionales };
  let fallos = 0;
  for (const [nombre, fn] of Object.entries(bloques)) {
    try {
      const v = await fn();
      if (nombre === "riesgo") Object.assign(nuevo, v);
      else nuevo[nombre] = v;
      console.log(`ok ${nombre}`);
    } catch (e) {
      fallos++;
      avisos.push(`${nombre}: ${e.message} (se conserva lo anterior)`);
    }
  }
  if (!nuevo.rr?.length) throw new Error("No hay score de riesgo: no se publica nada.");
  nuevo.actualizado = new Date().toISOString();
  writeFileSync(SALIDA, JSON.stringify(nuevo));

  // Referencia del paquete original (cierre del 15-dic-2026) para comprobar que el cálculo coincide.
  const ref = { "2026-12-15": { score: 7.1, s_vix: 8, s_hy: 0, s_audjpy: 17, s_spx: 4, s_ust10y: 7 }, "2024-01-05": { score: 75.4, s_vix: 85, s_hy: 100, s_audjpy: 74, s_spx: 55, s_ust10y: 32 } };
  for (const [d, esperado] of Object.entries(ref)) {
    const f = nuevo.rr.find((x) => x.date === d);
    console.log(`referencia ${d}: esperado ${JSON.stringify(esperado)} · calculado ${f ? JSON.stringify({ score: f.score, s_vix: f.s_vix, s_hy: f.s_hy, s_audjpy: f.s_audjpy, s_spx: f.s_spx, s_ust10y: f.s_ust10y }) : "sin fila"}`);
  }
  const l = nuevo.rr_long?.[0];
  if (l) console.log(`referencia 2000-01-07: esperado score 84.5 (83,98,90,63,86) · calculado ${l.date} ${l.score} (${l.s_vix},${l.s_credit},${l.s_audjpy},${l.s_equity},${l.s_ust10y})`);
  console.log(`filas: rr ${nuevo.rr.length}, rr_long ${nuevo.rr_long?.length}, rv ${nuevo.rv?.length}, cot ${nuevo.cot?.length}, ratios ${nuevo.ratios?.length}, overnight ${nuevo.overnight?.length}, regional ${nuevo.regional?.length}`);
  // Un bloque caído no detiene la publicación de los demás; queda como advertencia visible en Actions.
  for (const a of avisos) console.log(`::warning::${a}`);
  if (fallos) console.log(`${fallos} bloque(s) conservan el dato anterior.`);
}

main().catch((e) => { console.error(e.message); process.exit(1); });
