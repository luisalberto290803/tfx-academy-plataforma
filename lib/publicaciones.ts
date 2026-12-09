import type { SupabaseClient } from "@supabase/supabase-js";

export type Tipo = "idea" | "reporte" | "aviso";
export type Nivel = { k: string; v: string };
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
};

export const TIPOS: Record<Tipo, string> = { idea: "Idea de trading", reporte: "Reporte", aviso: "Aviso" };
export const PARES = ["EURUSD", "GBPUSD", "USDJPY", "AUDUSD", "USDCAD", "USDCHF", "NZDUSD", "XAUUSD", "SPX500", "NAS100", "WTI"];
export const CAMPOS = "id, creado, publicado_en, tipo, titulo, resumen, contexto, invalidacion, pares, niveles, pdf_path, autor";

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

export function fechaCorta(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric", timeZone: "America/Mexico_City" }).replace(".", "");
}

export function parrafos(texto: string | null): string[] {
  return (texto ?? "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export const RIESGO =
  "El trading de divisas, materias primas e índices con CFDs implica alto riesgo y puede causar la pérdida de todo o parte del capital. Los resultados pasados no garantizan resultados futuros. Contenido educativo, no asesoría de inversión personalizada.";
