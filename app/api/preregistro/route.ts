import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { apertura, cuandoAbre, esVistaPrevia } from "@/lib/apertura";
import { enSegundoPlano, enviar, urlBase } from "@/lib/correo";
import { correoPreregistro } from "@/lib/correos/plantillas";
import { textos } from "@/lib/idioma-servidor";

const corto = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// Guarda un preregistro. Valida aquí también (el formulario ya valida en el navegador).
export async function POST(request: NextRequest) {
  let d: Record<string, unknown> | null;
  try {
    d = await request.json();
  } catch {
    d = null;
  }
  if (!d || typeof d !== "object") return NextResponse.json({ error: "Formato inválido" }, { status: 400 });
  // Campo trampa: si viene lleno, es un robot. Se responde "ok" sin guardar.
  if (corto(d.sitio, 200)) return NextResponse.json({ ok: true });

  const nombre = corto(d.nombre, 120);
  const correo = corto(d.correo, 200).toLowerCase();
  const whatsapp = corto(d.whatsapp, 40) || null;
  const origen = corto(d.origen, 60) || null;
  const valido = nombre.length > 1 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) && (!whatsapp || whatsapp.replace(/\D/g, "").length >= 10);
  if (!valido) return NextResponse.json({ error: "Revisa los datos" }, { status: 400 });

  // La página quedó abierta desde antes y la sala ya abrió: el formulario lo manda a los planes.
  const { cerrada, fecha } = apertura();
  if (!cerrada) return NextResponse.json({ abierta: true }, { status: 409 });
  if (esVistaPrevia()) return NextResponse.json({ ok: true, prueba: true });

  const { idioma } = await textos();
  const { error } = await supabaseAdmin().from("preregistros").insert({ nombre, correo, whatsapp, idioma, origen });
  // Correo repetido: ya estaba en la lista. No se le vuelve a escribir.
  if (error?.code === "23505") return NextResponse.json({ ok: true });
  if (error) {
    console.error("preregistro", error.message);
    return NextResponse.json({ error: "No se pudo guardar" }, { status: 500 });
  }
  enSegundoPlano(enviar([{ email: correo, idioma }], correoPreregistro(cuandoAbre(fecha, idioma), await urlBase(), idioma), `preregistro:${correo}`));
  return NextResponse.json({ ok: true });
}
