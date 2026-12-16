import { bucketMaterial } from "@/lib/material";
import type { Manual } from "@/lib/datos-manuales";
import respaldo from "@/terminal/data/manual.json";

// Los datos manuales viven en el bucket privado (data/manual.json) y de ahí los toman los procesos de la terminal.
// La copia del repo solo sirve de respaldo si el bucket todavía no la tiene.
export const CLAVE = "data/manual.json";
export const PROPUESTA = "privado/manual-propuesta.json";

export async function leerJson<T>(clave: string): Promise<T | null> {
  const obj = await bucketMaterial()?.get(clave);
  if (!obj) return null;
  try {
    return (await new Response(obj.body).json()) as T;
  } catch {
    return null;
  }
}

export async function manualActual(): Promise<Manual> {
  return (await leerJson<Manual>(CLAVE)) ?? (respaldo as unknown as Manual);
}

export async function guardarJson(clave: string, valor: unknown) {
  await bucketMaterial()?.put(clave, new TextEncoder().encode(JSON.stringify(valor, null, 1)).buffer as ArrayBuffer, { httpMetadata: { contentType: "application/json" } });
}
