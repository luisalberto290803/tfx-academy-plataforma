import { NextResponse, type NextRequest } from "next/server";
import { esVistaPrevia } from "@/lib/apertura";
import { leerCodigo } from "@/lib/preregistro";
import { supabaseAdmin } from "@/lib/supabase/admin";

const ir = (request: NextRequest, busca: string) => NextResponse.redirect(new URL(`/baja?${busca}`, request.nextUrl.origin), { status: 303 });

// El enlace del correo solo abre la página: los filtros de correo visitan los enlaces y no deben dar de baja a nadie.
export async function GET(request: NextRequest) {
  return ir(request, `c=${encodeURIComponent(request.nextUrl.searchParams.get("c") ?? "")}`);
}

// Botón de la página, o el "Cancelar suscripción" de Gmail y Apple Mail (List-Unsubscribe-Post).
export async function POST(request: NextRequest) {
  const c = request.nextUrl.searchParams.get("c") ?? "";
  const id = await leerCodigo(c, "baja");
  if (!id) return ir(request, "error=enlace");
  if (!esVistaPrevia()) {
    const { error } = await supabaseAdmin().from("preregistros").delete().eq("id", id);
    if (error) {
      console.error("baja preregistro", error.message);
      return ir(request, `c=${encodeURIComponent(c)}&error=guardar`);
    }
  }
  // Los programas de correo no siguen redirecciones (RFC 8058).
  if ((await request.text()).includes("One-Click")) return NextResponse.json({ ok: true });
  return ir(request, "listo=1");
}
