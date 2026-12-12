import { getCloudflareContext } from "@opennextjs/cloudflare";
import { supabaseAdmin } from "./supabase/admin";
import type { Material } from "./material-comun";
export * from "./material-comun";

// Material de estudio de la academia. El catálogo está en public.materiales (migración 016) y los archivos
// en el bucket privado de R2 (binding TERMINAL) bajo academia/material/. Solo se descargan por
// /academia/material/[id], que revisa que la sala esté activa.

const CAMPOS = "id, nombre, archivo, tipo, bytes, lecciones, grupo, orden, subido, drive_id, r2_key";

export const MAX_BYTES = 95 * 1024 * 1024; // un poco abajo del límite de 100 MB por petición del Worker

type ObjetoR2 = { body: ReadableStream; size: number; httpEtag: string };
export type BucketMaterial = {
  get(clave: string): Promise<ObjetoR2 | null>;
  put(clave: string, valor: ArrayBuffer | ReadableStream, opciones?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
  delete(clave: string): Promise<void>;
};

export function bucketMaterial(): BucketMaterial | null {
  try {
    const env = getCloudflareContext().env as unknown as Record<string, unknown>;
    return (env.TERMINAL as BucketMaterial) ?? null;
  } catch {
    return null;
  }
}

// Todo el catálogo, en orden. Si la tabla no existe todavía, lista vacía.
export async function materiales(soloSubidos = true): Promise<Material[]> {
  let q = supabaseAdmin().from("materiales").select(CAMPOS).order("orden").order("id");
  if (soloSubidos) q = q.eq("subido", true);
  const { data, error } = await q;
  if (error || !data) return [];
  return data as Material[];
}

// El material de una lección (por su número de orden).
export async function materialDe(orden: number): Promise<Material[]> {
  const { data, error } = await supabaseAdmin().from("materiales").select(CAMPOS).contains("lecciones", [orden]).eq("subido", true).order("orden").order("id");
  if (error || !data) return [];
  return data as Material[];
}

