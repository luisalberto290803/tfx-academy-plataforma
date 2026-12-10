"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { supabaseServidor } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { estadoDeSala } from "@/lib/sala";
import { rolDe } from "@/lib/roles";
import { autorCorto } from "@/lib/academia";
import { CANALES } from "@/lib/comunidad";
import type { Onboarding } from "@/lib/rutas";

// Todas las escrituras pasan por aquí: se revisa la sesión y la sala, y el servidor pone el autor.
async function quien() {
  const supabase = await supabaseServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/acceso?siguiente=/comunidad");
  const [sala, rol] = await Promise.all([estadoDeSala(supabase, user), rolDe(supabase)]);
  if (sala.tipo !== "activa") redirect("/sin-acceso?lugar=comunidad");
  const equipo = !!rol;
  const ob = user.user_metadata?.onboarding as Onboarding | undefined;
  return {
    user,
    equipo,
    autor: equipo ? "Equipo TFX" : autorCorto(String(user.user_metadata?.nombre ?? ""), user.email ?? ""),
    ruta: equipo ? "Equipo" : ob?.ruta ? `Ruta ${ob.ruta}` : null,
  };
}

const TIPOS: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

async function subirImagen(userId: string, archivo: FormDataEntryValue | null): Promise<string | null | "error"> {
  if (!(archivo instanceof File) || archivo.size === 0) return null;
  const ext = TIPOS[archivo.type];
  if (!ext || archivo.size > 5 * 1024 * 1024) return "error";
  const ruta = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabaseAdmin().storage.from("comunidad").upload(ruta, archivo, { contentType: archivo.type });
  return error ? "error" : ruta;
}

// Freno contra spam: máximo 30 mensajes por hora por persona (el equipo no tiene límite).
async function demasiados(userId: string): Promise<boolean> {
  const desde = new Date(Date.now() - 3600 * 1000).toISOString();
  const { count } = await supabaseAdmin().from("mensajes").select("id", { count: "exact", head: true }).eq("user_id", userId).gte("creado", desde);
  return (count ?? 0) >= 30;
}

const volver = (canal: string, hilo?: number | null, extra = "") => `/comunidad?c=${canal}${hilo ? `&h=${hilo}` : ""}${extra}`;

export async function crearHilo(datos: FormData) {
  const q = await quien();
  const canal = CANALES.find((c) => c.slug === String(datos.get("canal")));
  if (!canal) redirect("/comunidad");
  const titulo = String(datos.get("titulo") ?? "").trim().slice(0, 160);
  const texto = String(datos.get("texto") ?? "").trim().slice(0, 5000);
  if (canal.soloEquipo && !q.equipo) redirect(volver(canal.slug, null, "&e=equipo"));
  if (titulo.length < 3 || !texto) redirect(volver(canal.slug, null, "&nuevo=1&e=vacio"));
  if (!q.equipo && (await demasiados(q.user.id))) redirect(volver(canal.slug, null, "&e=limite"));
  const imagen = await subirImagen(q.user.id, datos.get("imagen"));
  if (imagen === "error") redirect(volver(canal.slug, null, "&nuevo=1&e=imagen"));

  const db = supabaseAdmin();
  const { data: hilo } = await db
    .from("hilos")
    .insert({ canal: canal.slug, user_id: q.user.id, titulo, autor: q.autor, es_equipo: q.equipo })
    .select("id")
    .single();
  if (!hilo) redirect(volver(canal.slug, null, "&e=error"));
  await db.from("mensajes").insert({ hilo_id: hilo.id, user_id: q.user.id, autor: q.autor, ruta: q.ruta, es_equipo: q.equipo, texto, imagen });
  revalidatePath("/comunidad");
  redirect(volver(canal.slug, hilo.id));
}

export async function responder(datos: FormData) {
  const q = await quien();
  const hiloId = Number(datos.get("hilo"));
  const texto = String(datos.get("texto") ?? "").trim().slice(0, 5000);
  const db = supabaseAdmin();
  const { data: hilo } = await db.from("hilos").select("id, canal, cerrado, oculto").eq("id", hiloId).maybeSingle();
  if (!hilo || hilo.oculto) redirect("/comunidad");
  const canal = CANALES.find((c) => c.slug === hilo.canal);
  if ((hilo.cerrado || canal?.soloEquipo) && !q.equipo) redirect(volver(hilo.canal, hilo.id, "&e=cerrado"));
  if (!texto) redirect(volver(hilo.canal, hilo.id, "&e=vacio"));
  if (!q.equipo && (await demasiados(q.user.id))) redirect(volver(hilo.canal, hilo.id, "&e=limite"));
  const imagen = await subirImagen(q.user.id, datos.get("imagen"));
  if (imagen === "error") redirect(volver(hilo.canal, hilo.id, "&e=imagen"));

  const { data: m } = await db
    .from("mensajes")
    .insert({ hilo_id: hilo.id, user_id: q.user.id, autor: q.autor, ruta: q.ruta, es_equipo: q.equipo, texto, imagen })
    .select("id")
    .single();
  const { count } = await db.from("mensajes").select("id", { count: "exact", head: true }).eq("hilo_id", hilo.id).eq("oculto", false);
  await db
    .from("hilos")
    .update({ respuestas: Math.max(0, (count ?? 1) - 1), ultima_actividad: new Date().toISOString() })
    .eq("id", hilo.id);
  revalidatePath("/comunidad");
  redirect(volver(hilo.canal, hilo.id, m ? `#m${m.id}` : ""));
}

export async function marcarUtil(datos: FormData) {
  const q = await quien();
  const id = Number(datos.get("mensaje"));
  const db = supabaseAdmin();
  const { data: msg } = await db.from("mensajes").select("id, hilo_id, user_id, hilos(canal)").eq("id", id).maybeSingle();
  if (!msg) redirect("/comunidad");
  const canal = (msg.hilos as unknown as { canal: string } | null)?.canal ?? "operaciones";
  if (msg.user_id !== q.user.id) {
    const { data: ya } = await db.from("utiles").select("mensaje_id").eq("user_id", q.user.id).eq("mensaje_id", id).maybeSingle();
    if (ya) await db.from("utiles").delete().eq("user_id", q.user.id).eq("mensaje_id", id);
    else await db.from("utiles").insert({ user_id: q.user.id, mensaje_id: id });
    const { count } = await db.from("utiles").select("mensaje_id", { count: "exact", head: true }).eq("mensaje_id", id);
    await db.from("mensajes").update({ utiles: count ?? 0 }).eq("id", id);
  }
  revalidatePath("/comunidad");
  redirect(volver(canal, msg.hilo_id, `#m${id}`));
}

export async function reportar(datos: FormData) {
  const q = await quien();
  const id = Number(datos.get("mensaje"));
  const db = supabaseAdmin();
  const { data: msg } = await db.from("mensajes").select("id, hilo_id, hilos(canal)").eq("id", id).maybeSingle();
  if (!msg) redirect("/comunidad");
  await db.from("reportes").upsert({ mensaje_id: id, user_id: q.user.id, motivo: String(datos.get("motivo") ?? "").slice(0, 300) || null }, { onConflict: "mensaje_id,user_id", ignoreDuplicates: true });
  const canal = (msg.hilos as unknown as { canal: string } | null)?.canal ?? "operaciones";
  redirect(volver(canal, msg.hilo_id, "&ok=reporte"));
}

// Moderación: solo el equipo. Fijar, cerrar u ocultar temas y ocultar mensajes.
export async function moderar(datos: FormData) {
  const q = await quien();
  if (!q.equipo) redirect("/comunidad");
  const accion = String(datos.get("accion"));
  const id = Number(datos.get("id"));
  const db = supabaseAdmin();
  let canal = String(datos.get("canal") ?? "operaciones");
  let hilo: number | null = Number(datos.get("hilo")) || null;
  const cambios: Record<string, Record<string, boolean>> = {
    fijar: { fijado: true },
    desfijar: { fijado: false },
    cerrar: { cerrado: true },
    abrir: { cerrado: false },
    ocultarHilo: { oculto: true },
  };
  if (cambios[accion]) {
    await db.from("hilos").update(cambios[accion]).eq("id", id);
    if (accion === "ocultarHilo") hilo = null;
  } else if (accion === "ocultarMensaje" || accion === "mostrarMensaje") {
    await db.from("mensajes").update({ oculto: accion === "ocultarMensaje" }).eq("id", id);
    await db.from("reportes").update({ revisado: true }).eq("mensaje_id", id);
    const { data: m } = await db.from("mensajes").select("hilo_id, hilos(canal)").eq("id", id).maybeSingle();
    if (m) {
      hilo = m.hilo_id;
      canal = (m.hilos as unknown as { canal: string } | null)?.canal ?? canal;
      const { count } = await db.from("mensajes").select("id", { count: "exact", head: true }).eq("hilo_id", m.hilo_id).eq("oculto", false);
      await db.from("hilos").update({ respuestas: Math.max(0, (count ?? 1) - 1) }).eq("id", m.hilo_id);
    }
  } else if (accion === "revisado") {
    await db.from("reportes").update({ revisado: true }).eq("mensaje_id", id);
  }
  revalidatePath("/comunidad");
  revalidatePath("/admin/comunidad");
  if (datos.get("desde") === "admin") redirect("/admin/comunidad");
  redirect(volver(canal, hilo));
}
