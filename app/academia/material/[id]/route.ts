import { NextResponse, type NextRequest } from "next/server";
import { supabaseServidor } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { estadoDeSala } from "@/lib/sala";
import { textos } from "@/lib/idioma-servidor";
import { TIPOS, bucketMaterial } from "@/lib/material";

export const dynamic = "force-dynamic";

// Descarga de un material de estudio. Solo con sesión y la sala activa; el archivo sale del bucket privado.
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { t } = await textos();
  const supabase = await supabaseServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    const destino = request.nextUrl.clone();
    destino.pathname = "/acceso";
    destino.search = `?siguiente=${encodeURIComponent("/academia/material")}`;
    return NextResponse.redirect(destino);
  }
  const sala = await estadoDeSala(supabase, user);
  if (sala.tipo !== "activa") {
    const destino = request.nextUrl.clone();
    destino.pathname = "/sin-acceso";
    destino.search = "?lugar=academia";
    return NextResponse.redirect(destino);
  }

  const { data: m } = await supabaseAdmin().from("materiales").select("archivo, tipo, r2_key, subido").eq("id", Number(id)).maybeSingle();
  if (!m?.subido) return new NextResponse(t("Este material no existe.", "This material doesn't exist."), { status: 404 });
  const bucket = bucketMaterial();
  const obj = bucket ? await bucket.get(m.r2_key) : null;
  if (!obj) return new NextResponse(t("Este material no está disponible por ahora.", "This material isn't available right now."), { status: 404 });

  // ?ver=1 abre los PDF en el navegador en vez de descargarlos.
  const ver = request.nextUrl.searchParams.get("ver") === "1" && m.tipo === "pdf";
  const nombre = encodeURIComponent(m.archivo);
  return new NextResponse(obj.body, {
    headers: {
      "content-type": TIPOS[m.tipo] ?? "application/octet-stream",
      "content-length": String(obj.size),
      "content-disposition": `${ver ? "inline" : "attachment"}; filename*=UTF-8''${nombre}`,
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
