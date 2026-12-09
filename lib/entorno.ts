import { getCloudflareContext } from "@opennextjs/cloudflare";

// Lee un secreto del Worker de Cloudflare (o de .dev.vars en local). Nunca se escribe en el código.
export function secreto(nombre: string): string {
  try {
    const env = getCloudflareContext().env as unknown as Record<string, string | undefined>;
    if (env[nombre]) return env[nombre] as string;
  } catch {
    // fuera del Worker
  }
  return process.env[nombre] ?? "";
}
