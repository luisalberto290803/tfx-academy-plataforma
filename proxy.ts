import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { supabaseAnonKey, supabaseListo, supabaseUrl } from "@/lib/supabase/config";

// Rutas que solo ve quien inició sesión.
const PRIVADAS = ["/inicio", "/admin"];

// Dirección oficial. www y la dirección de workers.dev mandan aquí (menos /api, para no cortar webhooks).
const DOMINIO = "tfxmacrotrading.com";
const REDIRIGIR = ["www.tfxmacrotrading.com", "tfx-academy-plataforma.tfxcapitalmx.workers.dev"];

export async function proxy(request: NextRequest) {
  const host = request.headers.get("host") ?? "";
  if (REDIRIGIR.includes(host) && !request.nextUrl.pathname.startsWith("/api/")) {
    const destino = new URL(request.nextUrl.pathname + request.nextUrl.search, `https://${DOMINIO}`);
    return NextResponse.redirect(destino, 308);
  }

  let respuesta = NextResponse.next({ request });
  if (!supabaseListo) return respuesta;

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(lista) {
        lista.forEach(({ name, value }) => request.cookies.set(name, value));
        respuesta = NextResponse.next({ request });
        lista.forEach(({ name, value, options }) => respuesta.cookies.set(name, value, options));
      },
    },
  });

  // Renueva la sesión si hace falta. No poner código entre createServerClient y getUser.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const ruta = request.nextUrl.pathname;
  if (!user && PRIVADAS.some((p) => ruta === p || ruta.startsWith(p + "/"))) {
    const destino = request.nextUrl.clone();
    destino.pathname = "/acceso";
    destino.searchParams.set("siguiente", ruta);
    return NextResponse.redirect(destino);
  }
  if (user && ruta === "/acceso") {
    const destino = request.nextUrl.clone();
    destino.pathname = "/inicio";
    destino.search = "";
    return NextResponse.redirect(destino);
  }
  return respuesta;
}

export const config = {
  matcher: ["/((?!api/stripe|resultados/|terminal/(?:assets|data|reports)/|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff2)$).*)"],
};
