import type { SupabaseClient } from "@supabase/supabase-js";
import { region, traductor, type Idioma } from "./idioma";

export type Tipo = "idea" | "reporte" | "aviso";
export type Nivel = { k: string; v: string };
export type Imagen = { ruta: string; pie?: string };
export type Enlace = { url: string; texto?: string };
export type Publicacion = {
  id: number;
  creado: string;
  publicado_en: string | null;
  tipo: Tipo;
  titulo: string;
  resumen: string | null;
  contexto: string | null;
  invalidacion: string | null;
  pares: string[];
  niveles: Nivel[];
  pdf_path: string | null;
  autor: string | null;
  imagenes: Imagen[];
  enlaces: Enlace[];
};

export const TIPOS: Record<Tipo, string> = { idea: "Idea de trading", reporte: "Reporte", aviso: "Aviso" };
export const nombreTipo = (tipo: Tipo, idioma: Idioma = "es") => (idioma === "en" ? { idea: "Trading idea", reporte: "Report", aviso: "Notice" }[tipo] : TIPOS[tipo]);
export const PARES = ["EURUSD", "GBPUSD", "USDJPY", "AUDUSD", "USDCAD", "USDCHF", "NZDUSD", "XAUUSD", "SPX500", "NAS100", "WTI"];
export const CAMPOS = "id, creado, publicado_en, tipo, titulo, resumen, contexto, invalidacion, pares, niveles, pdf_path, autor, imagenes, enlaces";

// Lo publicado, leído con la sesión del miembro (la base solo lo entrega si tiene sala).
export async function publicadas(supabase: SupabaseClient, limite = 100): Promise<Publicacion[]> {
  const { data } = await supabase
    .from("publicaciones")
    .select(CAMPOS)
    .not("publicado_en", "is", null)
    .order("publicado_en", { ascending: false })
    .limit(limite);
  return (data as Publicacion[] | null) ?? [];
}

export async function ultimaIdea(supabase: SupabaseClient): Promise<Publicacion | null> {
  const { data } = await supabase
    .from("publicaciones")
    .select(CAMPOS)
    .eq("tipo", "idea")
    .not("publicado_en", "is", null)
    .order("publicado_en", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data as Publicacion | null) ?? null;
}

export function fechaCorta(iso: string | null, idioma: Idioma = "es"): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString(region(idioma), { day: "numeric", month: "short", year: "numeric", timeZone: "America/Mexico_City" }).replace(".", "");
}

export function parrafos(texto: string | null): string[] {
  return (texto ?? "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export const RIESGO =
  "El trading de divisas, materias primas e índices con CFDs implica alto riesgo y puede causar la pérdida de todo o parte del capital. Los resultados pasados no garantizan resultados futuros. Contenido educativo, no asesoría de inversión personalizada.";
export const RIESGO_EN =
  "Trading currencies, commodities and indices with CFDs carries a high level of risk and can result in the loss of all or part of your capital. Past results do not guarantee future results. Educational content, not personalized investment advice.";
export const riesgo = (idioma: Idioma = "es") => traductor(idioma)(RIESGO, RIESGO_EN);

// Cómo se muestra cada enlace: YouTube se reproduce ahí mismo, una captura de TradingView se ve como imagen
// y cualquier otro sale como botón con el nombre del sitio.
export type VistaEnlace =
  | { tipo: "youtube"; id: string }
  | { tipo: "tradingview"; imagen: string }
  | { tipo: "link"; sitio: string };

export function vistaEnlace(url: string): VistaEnlace {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return { tipo: "link", sitio: url };
  }
  const host = u.hostname.replace(/^www\./, "").replace(/^m\./, "");
  const yt =
    host === "youtu.be" ? u.pathname.slice(1) : host.endsWith("youtube.com") ? u.searchParams.get("v") || u.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]{11})/)?.[1] : null;
  if (yt && /^[\w-]{11}$/.test(yt)) return { tipo: "youtube", id: yt };
  const tv = host.endsWith("tradingview.com") ? u.pathname.match(/^\/x\/([A-Za-z0-9]+)\/?$/)?.[1] : null;
  if (tv) return { tipo: "tradingview", imagen: `https://s3.tradingview.com/snapshots/${tv[0].toLowerCase()}/${tv}.png` };
  return { tipo: "link", sitio: host };
}

// Parte un texto en pedazos de texto y enlaces, para que las direcciones https pegadas en el texto se puedan abrir.
export function conEnlaces(texto: string): { t: string; url?: string }[] {
  const out: { t: string; url?: string }[] = [];
  const re = /https?:\/\/[^\s<>()]+[^\s<>().,;:!?"']/g;
  let i = 0;
  for (const m of texto.matchAll(re)) {
    if (m.index! > i) out.push({ t: texto.slice(i, m.index) });
    out.push({ t: m[0], url: m[0] });
    i = m.index! + m[0].length;
  }
  if (i < texto.length) out.push({ t: texto.slice(i) });
  return out;
}
