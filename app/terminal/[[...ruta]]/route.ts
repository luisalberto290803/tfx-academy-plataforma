import { NextResponse, type NextRequest } from "next/server";
import { supabaseServidor } from "@/lib/supabase/server";
import { estadoDeSala, type EstadoSala } from "@/lib/sala";
import { bucketTerminal, claveValida, prepararPagina, tipoDe } from "@/lib/terminal";
import type { User } from "@supabase/supabase-js";
import { nombreValido, rutaNombre } from "@/lib/nombre";
import { revisarSesion } from "@/lib/sesiones";
import { nombrePlan } from "@/lib/miembro";
import { textos } from "@/lib/idioma-servidor";

export const dynamic = "force-dynamic";

// Una página de la terminal pide unos 15 archivos al abrir. Para no consultar la sala en cada uno,
// la respuesta se recuerda un minuto por alumno dentro del mismo Worker.
const recientes = new Map<string, { sala: EstadoSala; hasta: number }>();

async function permiso(): Promise<{ acceso: "sin-sesion" | "sin-sala" | "ok"; sala?: EstadoSala; conNombre?: boolean }> {
  const supabase = await supabaseServidor();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return { acceso: "sin-sesion" };
  let sala = recientes.get(claims.sub);
  if (!sala || sala.hasta < Date.now()) {
    sala = { sala: await estadoDeSala(supabase, { id: claims.sub, email: claims.email } as User), hasta: Date.now() + 60_000 };
    if (recientes.size > 500) recientes.clear();
    recientes.set(claims.sub, sala);
  }
  const meta = claims.user_metadata as { nombre?: string } | undefined;
  let conNombre = nombreValido(meta?.nombre ?? "");
  // El token puede traer el dato viejo justo después de que lo guardó: se confirma con el usuario actual.
  if (!conNombre) conNombre = nombreValido(((await supabase.auth.getUser()).data.user?.user_metadata?.nombre as string | undefined) ?? "");
  return { acceso: sala.sala.tipo === "activa" ? "ok" : "sin-sala", sala: sala.sala, conNombre };
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ ruta?: string[] }> }) {
  const { ruta = [] } = await params;
  const { t, idioma } = await textos();
  const clave = ruta.length === 0 ? "index.html" : ruta.map(decodeURIComponent).join("/");
  const esPagina = clave === "index.html" || clave === "sentimiento.html";

  const { acceso, sala, conNombre } = await permiso();
  const rutaPagina = clave === "sentimiento.html" ? "/terminal/sentimiento.html" : "/terminal";
  if (acceso === "ok" && esPagina && !conNombre) return NextResponse.redirect(new URL(rutaNombre(rutaPagina), request.url));
  if (acceso === "ok" && esPagina) {
    const supabase = await supabaseServidor();
    const uid = (await supabase.auth.getClaims()).data?.claims?.sub as string | undefined;
    const sesion = uid ? await revisarSesion(supabase, uid, request.headers.get("user-agent")) : "ok";
    if (sesion === "cerrada") return NextResponse.redirect(new URL("/sesion-cerrada", request.url));
    if (sesion === "limite") return NextResponse.redirect(new URL(`/cuenta/sesiones?siguiente=${encodeURIComponent(rutaPagina)}`, request.url));
  }
  if (acceso !== "ok") {
    if (!esPagina) return new NextResponse(null, { status: acceso === "sin-sesion" ? 401 : 403 });
    const destino = request.nextUrl.clone();
    destino.search = "";
    if (acceso === "sin-sesion") {
      destino.pathname = "/acceso";
      destino.searchParams.set("siguiente", clave === "sentimiento.html" ? "/terminal/sentimiento.html" : "/terminal");
    } else {
      destino.pathname = "/sin-acceso";
      destino.searchParams.set("lugar", "terminal");
    }
    return NextResponse.redirect(destino);
  }

  if (!claveValida(clave)) return new NextResponse(null, { status: 404 });
  const bucket = bucketTerminal();
  if (!bucket) return new NextResponse(t("La terminal no está conectada todavía.", "The terminal isn't connected yet."), { status: 503 });

  const encabezados = {
    "Content-Type": tipoDe(clave),
    "Cache-Control": "private, no-cache",
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex",
  };

  if (esPagina) {
    const objeto = await bucket.get(clave);
    if (!objeto) return new NextResponse(t("La terminal se está cargando. Intenta en unos minutos.", "The terminal is loading. Try again in a few minutes."), { status: 503 });
    const integrada = { idioma, plan: sala ? nombrePlan(sala, idioma) : t("La sala", "The room"), portal: sala?.tipo === "activa" && Boolean(sala.clienteId) };
    return new NextResponse(prepararPagina(await objeto.text(), { integrada }), { headers: encabezados });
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
