import { NextResponse, type NextRequest } from "next/server";
import { supabaseServidor } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { rolDe } from "@/lib/roles";
import { MAX_BYTES, TIPOS, bucketMaterial } from "@/lib/material";

export const dynamic = "force-dynamic";

// Copia un material desde Google Drive al bucket privado. Lo usa el botón de Administración → Material,
// un archivo por petición. Solo funciona con archivos compartidos como "cualquiera con el enlace".
export async function POST(req: NextRequest) {
  const supabase = await supabaseServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !(await rolDe(supabase))) return NextResponse.json({ ok: false, error: "sin permiso" }, { status: 403 });

  const { id } = (await req.json().catch(() => ({}))) as { id?: number };
  const db = supabaseAdmin();
  const { data: m } = await db.from("materiales").select("id, drive_id, r2_key, tipo").eq("id", Number(id)).maybeSingle();
  if (!m?.drive_id) return NextResponse.json({ ok: false, error: "no viene de Drive" }, { status: 400 });

  const bucket = bucketMaterial();
  if (!bucket) return NextResponse.json({ ok: false, error: "sin bucket" }, { status: 500 });

  const r = await fetch(`https://drive.usercontent.google.com/download?id=${encodeURIComponent(m.drive_id)}&export=download&confirm=t`, { redirect: "follow" });
  const tipo = r.headers.get("content-type") ?? "";
  if (!r.ok || tipo.includes("text/html")) return NextResponse.json({ ok: false, error: `Drive no entregó el archivo (${r.status}). Revisa que esté compartido con cualquiera que tenga el enlace.` }, { status: 502 });

  const datos = await r.arrayBuffer();
  if (datos.byteLength === 0 || datos.byteLength > MAX_BYTES) return NextResponse.json({ ok: false, error: "tamaño no válido" }, { status: 400 });
  await bucket.put(m.r2_key, datos, { httpMetadata: { contentType: TIPOS[m.tipo] ?? "application/octet-stream" } });
  await db.from("materiales").update({ subido: true, bytes: datos.byteLength }).eq("id", m.id);
  return NextResponse.json({ ok: true, bytes: datos.byteLength });
}
