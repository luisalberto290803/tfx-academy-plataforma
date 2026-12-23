import { supabaseAdmin } from "./supabase/admin";
import type { Idioma } from "./idioma";

// Testimonios de la página de inicio (tabla public.testimonios, migración 017).
// Archivos en R2 bajo publico/testimonios/, servidos por app/resultados/[id]/[archivo]/route.ts.

export type Testimonio = {
  id: number;
  tipo: "video" | "destacado" | "captura";
  nombre: string;
  frase: string;
  etiqueta: string;
  fecha: string;
  imagen_key: string | null;
  imagen_ancho: number | null;
  imagen_alto: number | null;
  video_key: string | null;
  visible: boolean;
  orden: number;
};

const CAMPOS = "id, tipo, nombre, frase, etiqueta, fecha, imagen_key, imagen_ancho, imagen_alto, video_key, visible, orden";

export const PREFIJO_TESTIMONIOS = "publico/testimonios/";

export async function testimonios(soloVisibles = true): Promise<Testimonio[]> {
  let q = supabaseAdmin().from("testimonios").select(CAMPOS).order("orden").order("id");
  if (soloVisibles) q = q.eq("visible", true);
  const { data, error } = await q;
  if (error || !data) return [];
  return data as Testimonio[];
}

// Direcciones públicas de los archivos. El ?v= cambia si se reemplaza el archivo, para no ver uno viejo en caché.
export const urlImagen = (t: Testimonio) => (t.imagen_key ? `/resultados/${t.id}/imagen?v=${encodeURIComponent(t.imagen_key.slice(-12))}` : null);
export const urlVideo = (t: Testimonio) => (t.video_key ? `/resultados/${t.id}/video?v=${encodeURIComponent(t.video_key.slice(-12))}` : null);

// Traducción de lo que el equipo escribe en Administración → Testimonios. La base solo guarda el español:
// si una frase cambia o es nueva y no está aquí, en inglés se muestra la original.
const EN: Record<string, string> = {
  "Prueba de fondeo": "Prop firm challenge",
  "Aprendí cómo y cuándo operar, pero siempre conservando mi gestión de riesgo.": "I learned how and when to trade, while always sticking to my risk management.",
  "Pasó el FTMO Challenge y la Verification": "Passed the FTMO Challenge and Verification",
  "Fase 1 y Fase 2 pasadas en una cuenta FTMO de 100 mil dólares": "Phase 1 and Phase 2 passed on a $100,000 USD FTMO account",
  "Idea cumplida en CADJPY": "CADJPY idea that played out",
  "Oro, NZDJPY y AUDCHF en un día": "Gold, NZDJPY and AUDCHF in one day",
  "Compra en AUDJPY": "Long on AUDJPY",
  "EURUSD, oro y Nasdaq en una sesión": "EURUSD, gold and Nasdaq in one session",
};
const MESES: Record<string, string> = {
  enero: "January", febrero: "February", marzo: "March", abril: "April", mayo: "May", junio: "June",
  julio: "July", agosto: "August", septiembre: "September", octubre: "October", noviembre: "November", diciembre: "December",
};

export function enIdioma(t: Testimonio, idioma: Idioma): Testimonio {
  if (idioma === "es") return t;
  const en = (v: string) => EN[v.trim()] ?? v;
  const fecha = t.fecha.replace(/\p{L}+/gu, (m) => MESES[m.toLowerCase()] ?? m);
  return { ...t, frase: en(t.frase), etiqueta: en(t.etiqueta), fecha };
}
