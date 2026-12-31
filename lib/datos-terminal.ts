import { bucketTerminal } from "./terminal";
import { region, type Idioma } from "./idioma";

// Lecturas de los datos de la terminal desde el servidor (bucket privado), para Inicio y la landing.

async function leer<T>(clave: string): Promise<T | null> {
  try {
    const objeto = await bucketTerminal()?.get(clave);
    return objeto ? (JSON.parse(await objeto.text()) as T) : null;
  } catch {
    return null;
  }
}

type Evento = { t: string; key: string; name: string; major?: boolean; cons?: string; prev?: string };

// Mismos nombres que usa la terminal para los datos fuertes.
const NOMBRES: Record<string, string> = {
  cpi: "CPI", ppi: "PPI", nfp: "Nóminas no agrícolas (NFP)", fomc: "Decisión de tasas FOMC", gdp: "PIB", pce: "PCE",
  retail: "Ventas minoristas", ism: "ISM manufactura", nmi: "ISM servicios", lei: "LEI Conference Board", jolts: "Vacantes JOLTS",
  eci: "Costo del empleo", umich: "Sentimiento UMich", claims: "Solicitudes iniciales", un: "Tasa de desempleo",
};

const NOMBRES_EN: Record<string, string> = {
  nfp: "Nonfarm payrolls (NFP)", fomc: "FOMC rate decision", gdp: "GDP", retail: "Retail sales", ism: "ISM manufacturing",
  nmi: "ISM services", lei: "Conference Board LEI", jolts: "JOLTS job openings", eci: "Employment cost index",
  umich: "UMich sentiment", claims: "Initial jobless claims", un: "Unemployment rate",
};

export type ProximoDato = { nombre: string; fecha: string; consenso: string | null; previo: string | null };

export async function proximoDato(idioma: Idioma = "es"): Promise<ProximoDato | null> {
  const cal = await leer<{ events: Evento[] }>("data/calendar.json");
  const ahora = Date.now();
  const e = cal?.events
    ?.filter((x) => x.major && Date.parse(x.t) > ahora)
    .sort((a, b) => Date.parse(a.t) - Date.parse(b.t))[0];
  if (!e) return null;
  return { nombre: (idioma === "en" ? NOMBRES_EN[e.key] : undefined) ?? NOMBRES[e.key] ?? e.name, fecha: e.t, consenso: e.cons || null, previo: e.prev || null };
}

export function fechaHoraCdmx(iso: string, idioma: Idioma = "es"): string {
  const d = new Date(iso);
  const dia = d.toLocaleDateString(region(idioma), { weekday: "short", day: "numeric", month: "short", timeZone: "America/Mexico_City" });
  const hora = d.toLocaleTimeString(region(idioma), { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Mexico_City" });
  return `${dia} · ${hora} ${idioma === "en" ? "Mexico City time" : "CDMX"}`;
}

export type Cotizacion = { simbolo: string; precio: string; cambio: number };

// Último cierre contra el anterior de cada instrumento (velas diarias que ya baja la terminal).
export async function cinta(simbolos: string[]): Promise<Cotizacion[]> {
  const datos = await leer<{ live: Record<string, number[][]> }>("data/mkt-live.json");
  if (!datos?.live) return [];
  return simbolos.flatMap((simbolo) => {
    const velas = datos.live[simbolo];
    if (!velas || velas.length < 2) return [];
    const cierre = velas[velas.length - 1][4];
    const antes = velas[velas.length - 2][4];
    const decimales = cierre > 500 ? 2 : cierre > 50 ? 3 : 4;
    return [{ simbolo, precio: cierre.toFixed(decimales), cambio: ((cierre - antes) / antes) * 100 }];
  });
}

// Velas diarias [fecha AAAAMMDD, apertura, máximo, mínimo, cierre] de un instrumento, para las gráficas de Inicio y la landing.
export async function velasDe(simbolo: string): Promise<number[][]> {
  const datos = await leer<{ live: Record<string, number[][]> }>("data/mkt-live.json");
  const v = datos?.live?.[simbolo.replace(/[^A-Za-z0-9]/g, "").toUpperCase()]
    // La vela de hoy puede llegar a medias, con apertura o mínimo en cero: se omite hasta que esté completa.
    ?.filter((f) => f.slice(1, 5).every((x) => x > 0));
  return v && v.length > 5 ? v.slice(-32) : [];
}

export type ReporteTerminal = { id: string; cat: string; title: string; date: string; file: string; type: string };

// Biblioteca de reportes de la terminal (data/reports.json). Se abren por /terminal/<file>, detrás del login.
export async function reportesTerminal(): Promise<ReporteTerminal[]> {
  const datos = await leer<{ items: ReporteTerminal[] }>("data/reports.json");
  return datos?.items ?? [];
}
