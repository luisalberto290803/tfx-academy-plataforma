import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { supabaseServidor } from "@/lib/supabase/server";

// Aquí llegan los enlaces de los correos (confirmar cuenta, entrar sin contraseña, recuperar).
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const tokenHash = url.searchParams.get("token_hash");
  const tipo = url.searchParams.get("type") as EmailOtpType | null;
  const codigo = url.searchParams.get("code");
  const pedido = url.searchParams.get("next") ?? "/inicio";
  const siguiente = pedido.startsWith("/") && !pedido.startsWith("//") ? pedido : "/inicio";

  const supabase = await supabaseServidor();
  let ok = false;
  if (tokenHash && tipo) {
    ok = !(await supabase.auth.verifyOtp({ type: tipo, token_hash: tokenHash })).error;
  } else if (codigo) {
    ok = !(await supabase.auth.exchangeCodeForSession(codigo)).error;
  }

  const destino = url.clone();
  destino.search = "";
  if (ok) {
    destino.pathname = tipo === "recovery" ? "/acceso/nueva" : siguiente;
  } else {
    destino.pathname = "/acceso";
    destino.searchParams.set("error", "enlace");
  }
  return NextResponse.redirect(destino);
}
