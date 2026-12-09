import { NextResponse, type NextRequest } from "next/server";
import { stripe } from "@/lib/stripe";
import { precioDe, type Plan } from "@/lib/planes";
import { supabaseServidor } from "@/lib/supabase/server";

// Crea la sesión de pago de Stripe y manda al alumno a la página segura de Stripe.
export async function POST(request: NextRequest) {
  const form = await request.formData();
  const plan: Plan = form.get("plan") === "mensual" ? "mensual" : "anual";
  const origen = request.nextUrl.origin;

  const supabase = await supabaseServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  try {
    const sesion = await stripe().checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: precioDe(plan), quantity: 1 }],
      success_url: `${origen}/planes/gracias?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origen}/planes?plan=${plan}`,
      locale: "es-419",
      allow_promotion_codes: true,
      billing_address_collection: "auto",
      customer_email: user?.email ?? undefined,
      client_reference_id: user?.id ?? undefined,
      subscription_data: { metadata: { plan, user_id: user?.id ?? "" } },
    });
    return NextResponse.redirect(sesion.url!, { status: 303 });
  } catch (e) {
    console.error("checkout", e);
    const destino = request.nextUrl.clone();
    destino.pathname = "/planes";
    destino.search = "?error=pago";
    return NextResponse.redirect(destino, { status: 303 });
  }
}
