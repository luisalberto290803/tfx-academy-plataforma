import { NextResponse, type NextRequest } from "next/server";
import { supabaseServidor } from "@/lib/supabase/server";

// La sesión se cerró desde otro dispositivo: se borran las cookies de este navegador y se manda a entrar.
export async function GET(request: NextRequest) {
  const supabase = await supabaseServidor();
  await supabase.auth.signOut({ scope: "local" });
  const destino = request.nextUrl.clone();
  destino.pathname = "/acceso";
  destino.search = "?error=sesion";
  return NextResponse.redirect(destino);
}
