import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

const CUENTAS = ["Solo demo", "Cuenta propia", "Prueba de fondeo en curso", "Cuenta fondeada"];
const corto = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// Recibe una aplicación a la mentoría. Valida aquí también (el formulario ya valida en el navegador).
export async function POST(request: NextRequest) {
  let d: Record<string, unknown>;
  try {
    d = await request.json();
  } catch {
    return NextResponse.json({ error: "Formato inválido" }, { status: 400 });
  }
  // Campo trampa: las personas no lo ven; si viene lleno, es un robot. Se responde "ok" sin guardar.
  if (corto(d.sitio, 200)) return NextResponse.json({ ok: true });

  const nombre = corto(d.nombre, 120);
  const correo = corto(d.correo, 200).toLowerCase();
  const whatsapp = corto(d.whatsapp, 40);
  const cuenta = corto(d.cuenta, 60);
  const meta = corto(d.meta, 1500);
  const freno = corto(d.freno, 1500) || null;
  const preferencia = corto(d.preferencia, 40);

  const valido =
    nombre.length > 1 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) &&
    whatsapp.replace(/\D/g, "").length >= 10 &&
    CUENTAS.includes(cuenta) &&
    meta.length > 5 &&
    !Number.isNaN(Date.parse(preferencia)) &&
    Date.parse(preferencia) > Date.now();
  if (!valido) return NextResponse.json({ error: "Revisa los datos" }, { status: 400 });

  const { error } = await supabaseAdmin().from("aplicaciones_mentoria").insert({ nombre, correo, whatsapp, cuenta, meta, freno, preferencia });
  if (error) return NextResponse.json({ error: "No se pudo guardar" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
