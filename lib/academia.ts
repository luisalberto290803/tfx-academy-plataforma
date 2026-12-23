import type { SupabaseClient } from "@supabase/supabase-js";
import { traductor, type Idioma } from "./idioma";

// La academia tiene un solo curso: el Programa profesional.
export const programa = (idioma: Idioma = "es") => {
  const t = traductor(idioma);
  return {
  nombre: t("Programa profesional", "Professional Program"),
  descripcion: t("Indicadores líderes, coincidentes y rezagados, FRED, volatilidad, sentimiento, COT, análisis técnico y operativa profesional.", "Leading, coincident and lagging indicators, FRED, volatility, sentiment, COT, technical analysis and professional trading practice."),
  };
};

export type Leccion = {
  id: number;
  orden: number;
  codigo: string;
  titulo: string;
  stream_uid: string;
  duracion: number;
  resumen: string | null;
  momentos: { s: number; t: string }[];
};

export type Avance = { segundos: number; vista: boolean };

export async function temario(supabase: SupabaseClient) {
  const [{ data: lecs, error }, { data: prog }] = await Promise.all([
    supabase.from("lecciones").select("id, orden, codigo, titulo, stream_uid, duracion, resumen, momentos").order("orden"),
    supabase.from("progreso").select("leccion_id, segundos, vista"),
  ]);
  const lecciones = (lecs ?? []) as Leccion[];
  const avance = new Map<number, Avance>((prog ?? []).map((p) => [p.leccion_id as number, { segundos: p.segundos, vista: p.vista }]));
  const vistas = lecciones.filter((l) => avance.get(l.id)?.vista).length;
  // La que sigue: la primera empezada sin terminar o, si no, la primera sin ver.
  const siguiente =
    lecciones.find((l) => {
      const a = avance.get(l.id);
      return a && !a.vista && a.segundos > 30;
    }) ?? lecciones.find((l) => !avance.get(l.id)?.vista) ?? null;
  const total = lecciones.reduce((a, l) => a + l.duracion, 0);
  return { lecciones, avance, vistas, siguiente, total, error: !!error };
}

export const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

// "Ana Pérez" → "Ana P." para mostrar quién preguntó sin exponer su nombre completo.
export function autorCorto(nombre: string, email: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  if (partes.length) return partes.length > 1 ? `${partes[0]} ${partes[1][0].toUpperCase()}.` : partes[0];
  return email.split("@")[0].slice(0, 2) + "…";
}
