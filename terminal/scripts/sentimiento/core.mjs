// Sentimiento de mercado (Risk On / Risk Off): cálculos puros que arman los datasets de la página
// terminal/sentimiento.html. Los usa update.mjs (GitHub Actions) y se pueden probar sin red.
// Metodología: terminal/docs/sentimiento.md (sección "Datos").

export const PESOS = { vix: 0.25, hy: 0.25, audjpy: 0.2, spx: 0.2, ust10y: 0.1 };
export const VENTANA = 252;
export const CAMBIO = 20;

const r = (x, k) => (Number.isFinite(x) ? Number(x.toFixed(k)) : null);

// Último valor en o antes de cada fecha del calendario (las series de FRED no publican los mismos días).
export function alinear(fechas, obs) {
  const out = new Array(fechas.length).fill(null);
  let j = 0, ult = null;
  for (let i = 0; i < fechas.length; i++) {
    while (j < obs.length && obs[j][0] <= fechas[i]) { ult = obs[j][1]; j++; }
    out[i] = ult;
  }
  return out;
}

// Percentil de hoy dentro de las últimas `n` observaciones (incluida la de hoy): parte de la ventana que queda
// por debajo, contando la mitad de los empates. null si no hay ventana completa.
export function percentil(serie, i, n = VENTANA) {
  if (i < n - 1 || serie[i] == null) return null;
  let abajo = 0, igual = 0, cuenta = 0;
  for (let k = i - n + 1; k <= i; k++) {
    const v = serie[k];
    if (v == null) continue;
    cuenta++;
    if (v < serie[i]) abajo++;
    else if (v === serie[i]) igual++;
  }
  if (cuenta < n * 0.9) return null;
  return (100 * (abajo + 0.5 * (igual - 1))) / (cuenta - 1);
}

export const cambioPct = (s, i, n = CAMBIO) => (i >= n && s[i] != null && s[i - n] ? (100 * (s[i] - s[i - n])) / s[i - n] : null);
export const cambioPb = (s, i, n = CAMBIO) => (i >= n && s[i] != null && s[i - n] != null ? 100 * (s[i] - s[i - n]) : null);

// Score de riesgo 0-100. `comp` = {vix, hy, audjpy, spx, ust10y} con las series alineadas al calendario.
// VIX y crédito cuentan por nivel e invertidos (más alto = más miedo); AUD/JPY, acciones y el 10Y por su cambio a 20 sesiones.
export function scoreDiario(fechas, comp, desde) {
  const chg = {
    audjpy: fechas.map((_, i) => cambioPct(comp.audjpy, i)),
    spx: fechas.map((_, i) => cambioPct(comp.spx, i)),
    ust10y: fechas.map((_, i) => cambioPb(comp.ust10y, i)),
  };
  const filas = [];
  for (let i = 0; i < fechas.length; i++) {
    if (fechas[i] < desde) continue;
    const pv = percentil(comp.vix, i), ph = percentil(comp.hy, i);
    const s = {
      vix: pv == null ? null : 100 - pv,
      hy: ph == null ? null : 100 - ph,
      audjpy: percentil(chg.audjpy, i),
      spx: percentil(chg.spx, i),
      ust10y: percentil(chg.ust10y, i),
    };
    if (Object.values(s).some((x) => x == null)) continue;
    const score = Object.entries(PESOS).reduce((a, [k, w]) => a + w * s[k], 0);
    filas.push({ i, fecha: fechas[i], score, s, chg: { audjpy: chg.audjpy[i], spx: chg.spx[i], ust10y: chg.ust10y[i] } });
  }
  return filas;
}

// Última sesión de cada semana (semana que empieza en lunes, UTC).
export function semanal(filas) {
  const out = [];
  const lunes = (iso) => { const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
  for (const f of filas) {
    const k = lunes(f.fecha);
    if (out.length && out[out.length - 1].k === k) out[out.length - 1] = { k, f };
    else out.push({ k, f });
  }
  return out.map((x) => x.f);
}

// Volatilidad realizada a 20 sesiones, anualizada, en %.
export function rv20(obs) {
  const out = [];
  for (let i = 20; i < obs.length; i++) {
    const rets = [];
    for (let k = i - 19; k <= i; k++) rets.push(Math.log(obs[k][1] / obs[k - 1][1]));
    const m = rets.reduce((a, b) => a + b, 0) / rets.length;
    const sd = Math.sqrt(rets.reduce((a, b) => a + (b - m) ** 2, 0) / (rets.length - 1));
    out.push([obs[i][0], r(sd * Math.sqrt(252) * 100, 2)]);
  }
  return out;
}

// Overnight: cambio % por sesión desde el cierre de Nueva York (17:00 ET). Asia 17:00-03:00, Europa 03:00-08:00, NY desde 08:00.
// barras = [[epochSeg, cierre], ...] de 15 minutos, en orden.
const partesET = (seg) => {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(seg * 1000));
  const g = (k) => p.find((x) => x.type === k).value;
  return { dia: `${g("year")}-${g("month")}-${g("day")}`, min: +g("hour") * 60 + +g("minute") };
};

export function sesiones(barras, dec) {
  if (!barras.length) return null;
  const [tUlt, ult] = barras[barras.length - 1];
  // Día de sesión: lo que pasa después de las 17:00 ET ya cuenta para el día siguiente.
  const ahora = partesET(tUlt);
  const sesion = ahora.min >= 17 * 60 ? new Date(Date.parse(ahora.dia + "T12:00:00Z") + 864e5).toISOString().slice(0, 10) : ahora.dia;
  const clave = (t) => { const p = partesET(t); return p.min >= 17 * 60 ? { d: new Date(Date.parse(p.dia + "T12:00:00Z") + 864e5).toISOString().slice(0, 10), m: p.min - 24 * 60 } : { d: p.dia, m: p.min }; };
  let ny = null, asia = null, europa = null;
  for (const [t, c] of barras) {
    const k = clave(t);
    if (k.d < sesion) ny = c;                         // la última barra antes de que empiece la sesión = cierre de NY
    else if (k.d === sesion) {
      if (k.m < 3 * 60) asia = c;
      else if (k.m < 8 * 60) europa = c;
    }
  }
  if (ny == null) return null;
  const a = asia ?? ny, e = europa ?? a;
  const pct = (x, y) => r((100 * (x - y)) / y, 2);
  const enNY = ahora.min >= 8 * 60 && ahora.min < 17 * 60 && ahora.dia === sesion;
  const enEuropa = ahora.dia === sesion && ahora.min >= 3 * 60 && ahora.min < 8 * 60;
  return {
    ny_close: r(ny, dec),
    asia: pct(enNY || enEuropa ? a : ult, ny),
    europa: enNY ? pct(e, a) : enEuropa ? pct(ult, a) : 0,
    ny: enNY ? pct(ult, e) : 0,
    total: pct(ult, ny),
    ultimo: r(ult, dec),
    hora_utc: new Date(tUlt * 1000).toISOString().slice(11, 16),
  };
}

export const redondear = r;
