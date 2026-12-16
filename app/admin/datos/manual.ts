import { bucketMaterial } from "@/lib/material";
import { secreto } from "@/lib/entorno";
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

// Al guardar, pide a GitHub que recalcule la terminal en ese momento (procesos macro y carry) en vez de esperar al
// horario de la mañana o del cierre. Usa el secreto del Worker GITHUB_DISPARADOR (token con permiso de Actions sobre
// el repo, nunca en el código). Si falta o GitHub no responde, los datos ya quedaron guardados y entran en el
// siguiente horario.
const REPO = "luisalberto290803/tfx-academy-plataforma";
export async function lanzarCalculo(): Promise<boolean> {
  const token = secreto("GITHUB_DISPARADOR");
  if (!token) return false;
  const r = await Promise.all(
    ["macro.yml", "carry.yml"].map((w) =>
      fetch(`https://api.github.com/repos/${REPO}/actions/workflows/${w}/dispatches`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
          "User-Agent": "tfx-academy-plataforma",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ref: "main" }),
      })
        .then((x) => x.status === 204)
        .catch(() => false),
    ),
  );
  return r.every(Boolean);
}
