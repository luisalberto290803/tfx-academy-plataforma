import type { SupabaseClient } from "@supabase/supabase-js";

export type Rol = "admin" | "editor";

// Rol del equipo de quien tiene la sesión (tabla public.equipo, migración 004). null = miembro.
// Se lee con la sesión del propio usuario: la regla de la base solo le deja ver su fila.
export async function rolDe(supabase: SupabaseClient): Promise<Rol | null> {
  const { data, error } = await supabase.from("equipo").select("rol").limit(1).maybeSingle();
  if (error || !data) return null;
  return data.rol === "admin" || data.rol === "editor" ? data.rol : null;
}
