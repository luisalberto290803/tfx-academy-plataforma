"use server";

import { supabaseServidor } from "@/lib/supabase/server";
import { autorCorto } from "@/lib/academia";
import { textos } from "@/lib/idioma-servidor";

// Todo corre con la sesión del alumno: las reglas de Supabase (RLS) solo le dejan tocar lo suyo.
async function sesion() {
  const supabase = await supabaseServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

const entero = (n: unknown) => Math.max(0, Math.min(10 * 3600, Math.floor(Number(n) || 0)));

export async function guardarAvance(leccionId: number, segundos: number): Promise<void> {
  const { supabase, user } = await sesion();
  if (!user || !Number.isInteger(leccionId)) return;
  await supabase
    .from("progreso")
    .upsert({ user_id: user.id, leccion_id: leccionId, segundos: entero(segundos), actualizado: new Date().toISOString() }, { onConflict: "user_id,leccion_id" });
}

export async function marcarVista(leccionId: number, vista: boolean): Promise<boolean> {
  const { supabase, user } = await sesion();
  if (!user || !Number.isInteger(leccionId)) return false;
  const { error } = await supabase
    .from("progreso")
    .upsert(
      { user_id: user.id, leccion_id: leccionId, vista, vista_en: vista ? new Date().toISOString() : null, actualizado: new Date().toISOString() },
      { onConflict: "user_id,leccion_id" },
    );
  return !error;
}

export async function guardarNota(leccionId: number, texto: string): Promise<boolean> {
  const { supabase, user } = await sesion();
  if (!user || !Number.isInteger(leccionId)) return false;
  const { error } = await supabase
    .from("notas")
    .upsert({ user_id: user.id, leccion_id: leccionId, texto: String(texto).slice(0, 10000), actualizado: new Date().toISOString() }, { onConflict: "user_id,leccion_id" });
  return !error;
}

export type PreguntaVista = { id: number; creado: string; autor: string; pregunta: string; respuesta: string | null; mia: boolean };

export async function preguntar(leccionId: number, texto: string): Promise<{ ok: boolean; pregunta?: PreguntaVista; error?: string }> {
  const { t } = await textos();
  const { supabase, user } = await sesion();
  if (!user) return { ok: false, error: t("Tu sesión se cerró. Vuelve a entrar.", "Your session was closed. Sign in again.") };
  const pregunta = String(texto).trim();
  if (pregunta.length < 3) return { ok: false, error: t("Escribe tu pregunta.", "Type your question.") };
  if (pregunta.length > 2000) return { ok: false, error: t("Hazla más corta, máximo 2,000 caracteres.", "Make it shorter, 2,000 characters at most.") };
  const autor = autorCorto(String(user.user_metadata?.nombre ?? ""), user.email ?? "");
  const { data, error } = await supabase
    .from("preguntas")
    .insert({ leccion_id: leccionId, user_id: user.id, autor, pregunta })
    .select("id, creado, autor, pregunta, respuesta")
    .single();
  if (error || !data) return { ok: false, error: t("No se pudo enviar. Intenta de nuevo.", "We couldn't send it. Try again.") };
  return { ok: true, pregunta: { ...data, mia: true } };
}

export async function calificar(nota: number, comentario: string): Promise<boolean> {
  const { supabase, user } = await sesion();
  if (!user || !Number.isInteger(nota) || nota < 1 || nota > 5) return false;
  const { error } = await supabase
    .from("calificaciones")
    .upsert({ user_id: user.id, nota, comentario: String(comentario).trim().slice(0, 2000) || null, actualizado: new Date().toISOString() }, { onConflict: "user_id" });
  return !error;
}
