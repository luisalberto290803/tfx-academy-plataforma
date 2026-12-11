"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { supabaseServidor } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { estadoDeSala } from "@/lib/sala";
import { rolDe } from "@/lib/roles";
import { autorCorto } from "@/lib/academia";
import { nombreReal } from "@/lib/comunidad";
import { canales } from "@/lib/canales";
import { subirAdjuntos } from "@/lib/comunidad-servidor";
import { enSegundoPlano } from "@/lib/correo";
import { avisarComunidad } from "@/lib/correos/avisos";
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
  const nombre = String(user.user_metadata?.nombre ?? "");
  const ob = user.user_metadata?.onboarding as Onboarding | undefined;
  return {
    user,
    equipo,
    nombreOk: equipo || nombreReal(nombre),
    autor: equipo ? "Equipo TFX" : autorCorto(nombre, user.email ?? ""),
    ruta: equipo ? "Equipo" : ob?.ruta ? `Ruta ${ob.ruta}` : null,
  };
}

// Freno contra spam: máximo 30 mensajes por hora por persona (el equipo no tiene límite).
async function demasiados(userId: string): Promise<boolean> {
  const desde = new Date(Date.now() - 3600 * 1000).toISOString();
  const { count } = await supabaseAdmin().from("mensajes").select("id", { count: "exact", head: true }).eq("user_id", userId).gte("creado", desde);
  return (count ?? 0) >= 30;
}

const volver = (canal: string, hilo?: number | null, extra = "") => `/comunidad?c=${canal}${hilo ? `&h=${hilo}` : ""}${extra}`;

// Un solo formulario para todo: mensaje en el canal, respuesta en un tema o tema nuevo (si trae título).
export async function publicar(datos: FormData) {
  const q = await quien();
  const canal = (await canales()).lista.find((c) => c.slug === String(datos.get("canal")));
  if (!canal) redirect("/comunidad");
  const hiloId = Number(datos.get("hilo")) || null;
  const titulo = String(datos.get("titulo") ?? "").trim().slice(0, 160);
  const nuevoTema = !hiloId && datos.has("titulo");
  const texto = String(datos.get("texto") ?? "").trim().slice(0, 5000);
  const etiqueta = canal.etiquetas?.includes(String(datos.get("etiqueta"))) ? String(datos.get("etiqueta")) : null;
  const aviso = q.equipo && datos.get("aviso") === "si";
  const extraNuevo = nuevoTema ? "&nuevo=1" : "";
  const db = supabaseAdmin();

  if (!q.nombreOk) redirect(volver(canal.slug, hiloId, `${extraNuevo}&e=nombre`));
  if (canal.publica === "equipo" && !q.equipo) redirect(volver(canal.slug, hiloId, "&e=equipo"));
  if (canal.tipo === "foro" && !hiloId && !nuevoTema) redirect(volver(canal.slug));
  if (nuevoTema && titulo.length < 3) redirect(volver(canal.slug, null, "&nuevo=1&e=vacio"));
  const archivos = datos.getAll("adjunto");
  const hayArchivo = archivos.some((a) => a instanceof File && a.size > 0);
  if (!texto && !hayArchivo) redirect(volver(canal.slug, hiloId, `${extraNuevo}&e=vacio`));

  let hilo: { id: number; canal: string; cerrado: boolean } | null = null;
  if (hiloId) {
    const { data } = await db.from("hilos").select("id, canal, cerrado, oculto").eq("id", hiloId).maybeSingle();
    if (!data || data.oculto || data.canal !== canal.slug) redirect(volver(canal.slug));
    if (data.cerrado && !q.equipo) redirect(volver(canal.slug, hiloId, "&e=cerrado"));
    hilo = data;
  }
  if (!q.equipo && (await demasiados(q.user.id))) redirect(volver(canal.slug, hiloId, "&e=limite"));
  const adj = await subirAdjuntos(q.user.id, archivos);
  if (adj === "error") redirect(volver(canal.slug, hiloId, `${extraNuevo}&e=adjunto`));

  if (nuevoTema) {
    const { data: h } = await db
      .from("hilos")
      .insert({ canal: canal.slug, user_id: q.user.id, titulo, autor: q.autor, es_equipo: q.equipo, etiqueta })
      .select("id, canal, cerrado")
      .single();
    if (!h) redirect(volver(canal.slug, null, "&e=error"));
    hilo = h;
  }

  const { data: m } = await db
    .from("mensajes")
    .insert({ canal: canal.slug, hilo_id: hilo?.id ?? null, user_id: q.user.id, autor: q.autor, ruta: q.ruta, es_equipo: q.equipo, texto: texto || "Adjunto", aviso, ...adj })
    .select("id")
    .single();

  if (hilo) {
    const { count } = await db.from("mensajes").select("id", { count: "exact", head: true }).eq("hilo_id", hilo.id).eq("oculto", false);
    await db
      .from("hilos")
      .update({ respuestas: Math.max(0, (count ?? 1) - 1), ultima_actividad: new Date().toISOString() })
      .eq("id", hilo.id);
  }
  if (aviso && m) enSegundoPlano(avisarComunidad(m.id));
  revalidatePath("/comunidad");
  redirect(volver(canal.slug, hilo?.id, m ? `#m${m.id}` : ""));
}

async function canalDelMensaje(id: number) {
  const { data } = await supabaseAdmin().from("mensajes").select("id, canal, hilo_id, user_id").eq("id", id).maybeSingle();
  return data;
}

export async function marcarUtil(datos: FormData) {
  const q = await quien();
  const id = Number(datos.get("mensaje"));
  const msg = await canalDelMensaje(id);
  if (!msg) redirect("/comunidad");
  const db = supabaseAdmin();
  if (msg.user_id !== q.user.id) {
    const { data: ya } = await db.from("utiles").select("mensaje_id").eq("user_id", q.user.id).eq("mensaje_id", id).maybeSingle();
    if (ya) await db.from("utiles").delete().eq("user_id", q.user.id).eq("mensaje_id", id);
    else await db.from("utiles").insert({ user_id: q.user.id, mensaje_id: id });
    const { count } = await db.from("utiles").select("mensaje_id", { count: "exact", head: true }).eq("mensaje_id", id);
    await db.from("mensajes").update({ utiles: count ?? 0 }).eq("id", id);
  }
  revalidatePath("/comunidad");
  redirect(volver(msg.canal, msg.hilo_id, `#m${id}`));
}

export async function reportar(datos: FormData) {
  const q = await quien();
  const id = Number(datos.get("mensaje"));
  const msg = await canalDelMensaje(id);
  if (!msg) redirect("/comunidad");
  await supabaseAdmin()
    .from("reportes")
    .upsert({ mensaje_id: id, user_id: q.user.id, motivo: String(datos.get("motivo") ?? "").slice(0, 300) || null }, { onConflict: "mensaje_id,user_id", ignoreDuplicates: true });
  redirect(volver(msg.canal, msg.hilo_id, "&ok=reporte"));
}

// Moderación: solo el equipo. Fijar, cerrar u ocultar temas; fijar u ocultar mensajes.
export async function moderar(datos: FormData) {
  const q = await quien();
  if (!q.equipo) redirect("/comunidad");
  const accion = String(datos.get("accion"));
  const id = Number(datos.get("id"));
  const db = supabaseAdmin();
  let canal = String(datos.get("canal") ?? "chat-miembros");
  let hilo: number | null = Number(datos.get("hilo")) || null;
  const temas: Record<string, Record<string, boolean>> = {
    fijar: { fijado: true },
    desfijar: { fijado: false },
    cerrar: { cerrado: true },
    abrir: { cerrado: false },
    ocultarHilo: { oculto: true },
  };
  if (temas[accion]) {
    await db.from("hilos").update(temas[accion]).eq("id", id);
    if (accion === "ocultarHilo") hilo = null;
  } else if (["ocultarMensaje", "mostrarMensaje", "fijarMensaje", "desfijarMensaje"].includes(accion)) {
    const cambio = accion.includes("fijar") ? { fijado: accion === "fijarMensaje" } : { oculto: accion === "ocultarMensaje" };
    await db.from("mensajes").update(cambio).eq("id", id);
    if (!accion.includes("fijar")) await db.from("reportes").update({ revisado: true }).eq("mensaje_id", id);
    const msg = await canalDelMensaje(id);
    if (msg) {
      canal = msg.canal;
      hilo = msg.hilo_id;
      if (msg.hilo_id && !accion.includes("fijar")) {
        const { count } = await db.from("mensajes").select("id", { count: "exact", head: true }).eq("hilo_id", msg.hilo_id).eq("oculto", false);
        await db.from("hilos").update({ respuestas: Math.max(0, (count ?? 1) - 1) }).eq("id", msg.hilo_id);
      }
    }
  } else if (accion === "revisado") {
    await db.from("reportes").update({ revisado: true }).eq("mensaje_id", id);
  }
  revalidatePath("/comunidad");
  revalidatePath("/admin/comunidad");
  if (datos.get("desde") === "admin") redirect("/admin/comunidad");
  redirect(volver(canal, hilo));
}
