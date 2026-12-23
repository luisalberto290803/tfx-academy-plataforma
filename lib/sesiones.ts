import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "./supabase/admin";
import { traductor, type Idioma } from "./idioma";

// Máximo de sesiones iniciadas por cuenta. Una sesión nueva entra si hay lugar; si no, el miembro elige cuál cerrar.
export const MAX_SESIONES = 2;

export type SesionViva = { id: string; creada: string; actividad: string; agente: string | null; ip: string | null };
export type EstadoSesion = "ok" | "cerrada" | "limite";

// La respuesta se recuerda un minuto por sesión dentro del mismo Worker, para no consultar en cada página.
const recientes = new Map<string, number>();

export async function sesionActual(supabase: SupabaseClient): Promise<string | null> {
  const { data } = await supabase.auth.getClaims();
  return (data?.claims?.session_id as string | undefined) ?? null;
}

export async function sesionesVivas(userId: string): Promise<SesionViva[] | null> {
  const { data, error } = await supabaseAdmin().rpc("sesiones_de", { uid: userId });
  if (error) return null; // sin la migración 020 no se limita nada
  return (data ?? []) as SesionViva[];
}

export async function admitidas(userId: string, vivas: SesionViva[]): Promise<string[]> {
  const db = supabaseAdmin();
  const { data } = await db.from("sesiones_admitidas").select("id, agente").eq("user_id", userId);
  // El navegador guardado al admitirla completa el de auth.sessions cuando falta.
  for (const r of data ?? []) {
    const v = vivas.find((x) => x.id === r.id);
    if (v && !v.agente && r.agente) v.agente = r.agente as string;
  }
  const ids = new Set(vivas.map((v) => v.id));
  const todas = (data ?? []).map((r) => r.id as string);
  const muertas = todas.filter((id) => !ids.has(id));
  if (muertas.length) await db.from("sesiones_admitidas").delete().in("id", muertas);
  return todas.filter((id) => ids.has(id));
}

export async function revisarSesion(supabase: SupabaseClient, userId: string, agente?: string | null): Promise<EstadoSesion> {
  const sid = await sesionActual(supabase);
  if (!sid) return "ok";
  if ((recientes.get(sid) ?? 0) > Date.now()) return "ok";
  const vivas = await sesionesVivas(userId);
  if (!vivas) return "ok";
  if (!vivas.some((v) => v.id === sid)) return "cerrada";
  const dentro = await admitidas(userId, vivas);
  if (!dentro.includes(sid)) {
    if (dentro.length >= MAX_SESIONES) return "limite";
    const fila = { id: sid, user_id: userId, agente: agente ? agente.slice(0, 300) : null };
    const { error } = await supabaseAdmin().from("sesiones_admitidas").upsert(fila);
    if (error) await supabaseAdmin().from("sesiones_admitidas").upsert({ id: sid, user_id: userId });
  } else if (agente) {
    await supabaseAdmin().from("sesiones_admitidas").update({ agente: agente.slice(0, 300) }).eq("id", sid).is("agente", null);
  }
  if (recientes.size > 2000) recientes.clear();
  recientes.set(sid, Date.now() + 60_000);
  return "ok";
}

export async function cerrarSesion(userId: string, sid: string) {
  recientes.delete(sid);
  const db = supabaseAdmin();
  await db.rpc("cerrar_sesion_de", { uid: userId, sid });
  await db.from("sesiones_admitidas").delete().eq("id", sid).eq("user_id", userId);
}

// "Chrome en Mac", "Safari en iPhone"… a partir del navegador que abrió la sesión.
export function dispositivo(agente: string | null, idioma: Idioma = "es"): string {
  const t = traductor(idioma);
  const a = agente ?? "";
  const nav = /Edg\//.test(a) ? "Edge" : /OPR\//.test(a) ? "Opera" : /Firefox\//.test(a) ? "Firefox" : /CriOS|Chrome\//.test(a) ? "Chrome" : /Safari\//.test(a) ? "Safari" : t("Navegador", "Browser");
  const so = /iPhone/.test(a) ? "iPhone" : /iPad/.test(a) ? "iPad" : /Android/.test(a) ? "Android" : /Mac OS X|Macintosh/.test(a) ? "Mac" : /Windows/.test(a) ? "Windows" : /Linux/.test(a) ? "Linux" : "";
  return so ? `${nav} ${t("en", "on")} ${so}` : nav;
}
