import { cache } from "react";
import { supabaseAdmin } from "./supabase/admin";
import { CANALES_BASE, categoriasDe, type Canal } from "./comunidad";

// Canales de la comunidad desde la base (tabla public.canales), en su orden. Una lectura por petición.
// Si la tabla todavía no existe (falta la migración 015), se usa la lista original para que nada se rompa.
export const canales = cache(async (): Promise<{ lista: Canal[]; categorias: string[]; desdeBase: boolean }> => {
  const { data, error } = await supabaseAdmin()
    .from("canales")
    .select("slug, nombre, descripcion, categoria, tipo, publica, etiquetas")
    .order("orden")
    .order("creado");
  if (error || !data?.length) return { lista: CANALES_BASE, categorias: categoriasDe(CANALES_BASE), desdeBase: false };
  const lista: Canal[] = data.map((c) => ({
    slug: c.slug,
    nombre: c.nombre,
    desc: c.descripcion,
    categoria: c.categoria,
    tipo: c.tipo === "foro" ? "foro" : "chat",
    publica: c.publica === "equipo" ? "equipo" : "todos",
    etiquetas: c.etiquetas?.length ? c.etiquetas : undefined,
  }));
  return { lista, categorias: categoriasDe(lista), desdeBase: true };
});
