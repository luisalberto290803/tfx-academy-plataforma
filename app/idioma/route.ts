import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_IDIOMA, UN_ANO, aIdioma } from "@/lib/idioma";
import { supabaseServidor } from "@/lib/supabase/server";
import { supabaseListo } from "@/lib/supabase/config";

// Guarda el idioma elegido (cookie y, con sesión, en la cuenta) y regresa a la página donde estaba.
export async function POST(request: NextRequest) {
  const idioma = aIdioma((await request.formData()).get("idioma"));

  let destino = new URL("/", request.url);
  try {
    const previa = new URL(request.headers.get("referer") ?? "");
    if (previa.host === request.headers.get("host") && previa.pathname !== "/idioma") destino = new URL(previa.pathname + previa.search, request.url);
  } catch {
    // sin página previa: al inicio
  }

  if (supabaseListo) {
    const supabase = await supabaseServidor();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user && user.user_metadata?.idioma !== idioma) await supabase.auth.updateUser({ data: { idioma } });
  }
  const respuesta = NextResponse.redirect(destino, { status: 303 });
  respuesta.cookies.set(COOKIE_IDIOMA, idioma, { path: "/", maxAge: UN_ANO, sameSite: "lax" });
  return respuesta;
}
