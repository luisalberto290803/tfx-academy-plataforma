import { NextResponse, type NextRequest } from "next/server";
import { stripe } from "@/lib/stripe";
import { supabaseServidor } from "@/lib/supabase/server";
import { estadoDeSala } from "@/lib/sala";
import { textos } from "@/lib/idioma-servidor";

// Abre el portal de Stripe para cambiar tarjeta, cambiar de plan o cancelar.
export async function POST(request: NextRequest) {
  const supabase = await supabaseServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const destino = request.nextUrl.clone();
  destino.search = "";
  if (!user) {
    destino.pathname = "/acceso";
    return NextResponse.redirect(destino, { status: 303 });
  }
  const estado = await estadoDeSala(supabase, user);
  const cliente = estado.tipo === "sin-plan" ? null : estado.clienteId;
  if (!cliente) {
    destino.pathname = "/planes";
    return NextResponse.redirect(destino, { status: 303 });
  }
  const { t } = await textos();
  const portal = await stripe().billingPortal.sessions.create({
    customer: cliente,
    return_url: `${request.nextUrl.origin}/inicio`,
    locale: t("es-419", "en"),
  });
  return NextResponse.redirect(portal.url, { status: 303 });
}
