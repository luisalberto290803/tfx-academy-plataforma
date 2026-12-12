import { supabaseAdmin } from "./supabase/admin";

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
