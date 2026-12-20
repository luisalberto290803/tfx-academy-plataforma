import { NextResponse, type NextRequest } from "next/server";
import { supabaseServidor } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await supabaseServidor();
  // Solo esta sesión: las demás (otro dispositivo) siguen abiertas.
  await supabase.auth.signOut({ scope: "local" });
  const destino = request.nextUrl.clone();
  destino.pathname = "/acceso";
  destino.search = "";
  return NextResponse.redirect(destino, { status: 303 });
}
