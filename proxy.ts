import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { COOKIE_IDIOMA, UN_ANO, esIdioma } from "@/lib/idioma";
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

  // Enlace compartido en un idioma (?idioma=en): se guarda la elección y se quita de la dirección.
  const pedido = request.nextUrl.searchParams.get("idioma");
  if (esIdioma(pedido) && request.method === "GET") {
    const limpia = request.nextUrl.clone();
    limpia.searchParams.delete("idioma");
    const r = NextResponse.redirect(limpia);
    r.cookies.set(COOKIE_IDIOMA, pedido, { path: "/", maxAge: UN_ANO, sameSite: "lax" });
    return r;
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

  // En un navegador donde todavía no elige idioma, se usa el que guarda su cuenta.
  const deLaCuenta = user?.user_metadata?.idioma;
  if (esIdioma(deLaCuenta) && !request.cookies.has(COOKIE_IDIOMA)) {
    request.cookies.set(COOKIE_IDIOMA, deLaCuenta);
    const conIdioma = NextResponse.next({ request });
    respuesta.cookies.getAll().forEach((c) => conIdioma.cookies.set(c));
    conIdioma.cookies.set(COOKIE_IDIOMA, deLaCuenta, { path: "/", maxAge: UN_ANO, sameSite: "lax" });
    return conIdioma;
  }
  return respuesta;
}

export const config = {
  matcher: ["/((?!api/stripe|resultados/|terminal/(?:assets|data|reports)/|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff2)$).*)"],
};
