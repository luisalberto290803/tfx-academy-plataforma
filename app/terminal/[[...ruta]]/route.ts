import { NextResponse, type NextRequest } from "next/server";
import { supabaseServidor } from "@/lib/supabase/server";
import { estadoDeSala } from "@/lib/sala";
import { bucketTerminal, claveValida, prepararPagina, tipoDe } from "@/lib/terminal";
import type { User } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

// Una página de la terminal pide unos 15 archivos al abrir. Para no consultar la sala en cada uno,
// la respuesta se recuerda un minuto por alumno dentro del mismo Worker.
const recientes = new Map<string, { ok: boolean; hasta: number }>();

async function permiso(): Promise<"sin-sesion" | "sin-sala" | "ok"> {
  const supabase = await supabaseServidor();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return "sin-sesion";
  const guardado = recientes.get(claims.sub);
  if (guardado && guardado.hasta > Date.now()) return guardado.ok ? "ok" : "sin-sala";
  const sala = await estadoDeSala(supabase, { id: claims.sub, email: claims.email } as User);
  const ok = sala.tipo === "activa";
  if (recientes.size > 500) recientes.clear();
  recientes.set(claims.sub, { ok, hasta: Date.now() + 60_000 });
  return ok ? "ok" : "sin-sala";
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ ruta?: string[] }> }) {
  const { ruta = [] } = await params;
  const clave = ruta.length === 0 ? "index.html" : ruta.map(decodeURIComponent).join("/");
  const esPagina = clave === "index.html";

  const acceso = await permiso();
  if (acceso !== "ok") {
    if (!esPagina) return new NextResponse(null, { status: acceso === "sin-sesion" ? 401 : 403 });
    const destino = request.nextUrl.clone();
    destino.search = "";
    if (acceso === "sin-sesion") {
      destino.pathname = "/acceso";
      destino.searchParams.set("siguiente", "/terminal");
    } else {
      destino.pathname = "/inicio";
    }
    return NextResponse.redirect(destino);
  }

  if (!claveValida(clave)) return new NextResponse(null, { status: 404 });
  const bucket = bucketTerminal();
  if (!bucket) return new NextResponse("La terminal no está conectada todavía.", { status: 503 });

  const encabezados = {
    "Content-Type": tipoDe(clave),
    "Cache-Control": "private, no-cache",
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex",
  };

  if (esPagina) {
    const objeto = await bucket.get("index.html");
    if (!objeto) return new NextResponse("La terminal se está cargando. Intenta en unos minutos.", { status: 503 });
    return new NextResponse(prepararPagina(await objeto.text()), { headers: encabezados });
  }

  // Si el navegador ya tiene esta versión, no se vuelve a mandar (cot.json y markets.json pesan varios MB).
  const previo = request.headers.get("if-none-match");
  if (previo) {
    const cabeza = await bucket.head(clave);
    if (cabeza && cabeza.httpEtag === previo) return new Response(null, { status: 304, headers: { ETag: cabeza.httpEtag, ...encabezados } });
  }
  const objeto = await bucket.get(clave);
  if (!objeto) return new NextResponse(null, { status: 404 });
  return new Response(objeto.body, { headers: { ...encabezados, ETag: objeto.httpEtag } });
}
