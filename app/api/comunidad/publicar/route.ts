import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { secreto } from "@/lib/entorno";
import { canales } from "@/lib/canales";
import { subirAdjuntos } from "@/lib/comunidad-servidor";
import { enSegundoPlano } from "@/lib/correo";
import { avisarComunidad } from "@/lib/correos/avisos";

// Webhook para las automatizaciones (el bot de reportes del Discord): publica en un canal de la comunidad.
// Autorización: "Authorization: Bearer <COMUNIDAD_WEBHOOK_TOKEN>" (secreto del Worker, nunca en el repo).
// Cuerpo multipart/form-data o JSON:
//   canal (obligatorio, p. ej. "daily-reports"), texto, titulo (opcional: abre un tema), etiqueta, aviso ("si"),
//   archivo (solo multipart, se puede repetir: hasta 4 imágenes PNG/JPG/WEBP/GIF de 10 MB o un PDF de 25 MB).

function igual(a: string, b: string) {
  if (!a || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export async function POST(req: NextRequest) {
  const llave = secreto("COMUNIDAD_WEBHOOK_TOKEN");
  const dada = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!llave || !igual(dada, llave)) return NextResponse.json({ ok: false, error: "no autorizado" }, { status: 401 });

  let campos: Record<string, FormDataEntryValue | null> = {};
  let archivos: FormDataEntryValue[] = [];
  if ((req.headers.get("content-type") ?? "").includes("multipart/form-data")) {
    const f = await req.formData();
    campos = { canal: f.get("canal"), texto: f.get("texto"), titulo: f.get("titulo"), etiqueta: f.get("etiqueta"), aviso: f.get("aviso") };
    archivos = f.getAll("archivo");
  } else {
    const j = (await req.json().catch(() => ({}))) as Record<string, string>;
    campos = { canal: j.canal ?? null, texto: j.texto ?? null, titulo: j.titulo ?? null, etiqueta: j.etiqueta ?? null, aviso: j.aviso ?? null };
  }

  const { lista } = await canales();
  const canal = lista.find((c) => c.slug === String(campos.canal ?? ""));
  if (!canal) return NextResponse.json({ ok: false, error: "canal no existe", canales: lista.map((c) => c.slug) }, { status: 400 });
  const texto = String(campos.texto ?? "").trim().slice(0, 5000);
  const titulo = String(campos.titulo ?? "").trim().slice(0, 160);
  const adj = await subirAdjuntos("reportes", archivos);
  if (adj === "error") return NextResponse.json({ ok: false, error: "archivo no válido" }, { status: 400 });
  if (!texto && !adj.imagenes.length && !adj.archivo) return NextResponse.json({ ok: false, error: "falta texto o archivo" }, { status: 400 });
  if (canal.tipo === "foro" && titulo.length < 3) return NextResponse.json({ ok: false, error: "en un foro hace falta titulo" }, { status: 400 });

  const db = supabaseAdmin();
  let hiloId: number | null = null;
  if (titulo.length >= 3) {
    const etiqueta = canal.etiquetas?.includes(String(campos.etiqueta)) ? String(campos.etiqueta) : null;
    const { data: h, error } = await db.from("hilos").insert({ canal: canal.slug, user_id: null, titulo, autor: "Reportes TFX", es_equipo: true, etiqueta }).select("id").single();
    if (error || !h) return NextResponse.json({ ok: false, error: "no se pudo crear el tema" }, { status: 500 });
    hiloId = h.id;
  }
  const { data: m, error } = await db
    .from("mensajes")
    .insert({ canal: canal.slug, hilo_id: hiloId, user_id: null, autor: "Reportes TFX", es_equipo: true, texto: texto || "Adjunto", aviso: campos.aviso === "si", ...adj })
    .select("id")
    .single();
  if (error || !m) return NextResponse.json({ ok: false, error: "no se pudo publicar" }, { status: 500 });
  if (campos.aviso === "si") enSegundoPlano(avisarComunidad(m.id));
  return NextResponse.json({ ok: true, mensaje: m.id, hilo: hiloId });
}
