import type { SupabaseClient } from "@supabase/supabase-js";

export type Sesion = { id: number; titulo: string; enlace: string; inicia: string; en_vivo: boolean; banner: string | null };

// La que está en vivo ahora y la próxima programada (si no ha terminado y no pasaron 3 horas de su inicio).
export async function sesionesVivo(supabase: SupabaseClient): Promise<{ vivo: Sesion | null; proxima: Sesion | null }> {
  const desde = new Date(Date.now() - 3 * 3600 * 1000).toISOString();
  const { data } = await supabase
    .from("sesiones_vivo")
    .select("id, titulo, enlace, inicia, en_vivo, banner")
    .is("termino", null)
    .gte("inicia", desde)
    .order("inicia")
    .limit(10);
  const lista = (data ?? []) as Sesion[];
  const vivo = lista.find((x) => x.en_vivo) ?? null;
  const proxima = lista.find((x) => !x.en_vivo && new Date(x.inicia).getTime() > Date.now() - 15 * 60 * 1000) ?? null;
  return { vivo, proxima };
}

// Solo enlaces http(s), para no dejar pasar javascript: u otros esquemas.
export function enlaceSeguro(url: string): string | null {
  try {
    const u = new URL(url.trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}
