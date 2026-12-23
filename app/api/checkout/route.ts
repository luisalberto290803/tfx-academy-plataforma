import { NextResponse, type NextRequest } from "next/server";
import { stripe } from "@/lib/stripe";
import { precioDe, type Plan } from "@/lib/planes";
import { supabaseServidor } from "@/lib/supabase/server";
import { corteManual, estadoDeSala } from "@/lib/sala";
import { apertura, puedePagar } from "@/lib/apertura";
import { paseValido } from "@/lib/preregistro";
import { textos } from "@/lib/idioma-servidor";

// Crea la sesión de pago de Stripe y manda al alumno a la página segura de Stripe.
export async function POST(request: NextRequest) {
  const form = await request.formData();
  const plan: Plan = form.get("plan") === "mensual" ? "mensual" : "anual";
  const pase = String(form.get("pase") ?? "").slice(0, 60);
  const conPase = pase ? `&pase=${encodeURIComponent(pase)}` : "";
  const { t, idioma } = await textos();
  const origen = request.nextUrl.origin;

  const supabase = await supabaseServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Sala en preregistro: solo paga quien ya es o fue miembro, o quien se preregistró desde el día anticipado.
  if (apertura().cerrada && !puedePagar(user ? await estadoDeSala(supabase, user) : null) && !(await paseValido(pase)))
    return NextResponse.redirect(new URL("/#preregistro", origen), { status: 303 });

  // Si tiene acceso dado de alta a mano (por ejemplo, viene de la plataforma anterior con su periodo pagado),
  // agrega su tarjeta ahora y el primer cobro cae en su fecha de corte. Stripe pide al menos 48 horas de margen.
  const corte = user ? await corteManual(supabase) : null;
  const finPrueba = corte && Date.parse(corte) - Date.now() > 49 * 3600 * 1000 ? Math.floor(Date.parse(corte) / 1000) : undefined;

  try {
    const sesion = await stripe().checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: precioDe(plan), quantity: 1 }],
      // Nombre que se ve arriba de la página de pago, sin depender del nombre de la cuenta de Stripe.
      branding_settings: { display_name: "TFX Academy" },
      success_url: `${origen}/planes/gracias?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origen}/planes?plan=${plan}${conPase}`,
      locale: t("es-419", "en"),
      allow_promotion_codes: true,
      billing_address_collection: "auto",
      customer_email: user?.email ?? undefined,
      client_reference_id: user?.id ?? undefined,
      // El webhook usa este idioma para el correo de "Crea tu cuenta".
      metadata: { idioma },
      subscription_data: { metadata: { plan, user_id: user?.id ?? "" }, ...(finPrueba ? { trial_end: finPrueba } : {}) },
    });
    return NextResponse.redirect(sesion.url!, { status: 303 });
  } catch (e) {
    console.error("checkout", e);
    const destino = request.nextUrl.clone();
    destino.pathname = "/planes";
    destino.search = `?error=pago${conPase}`;
    return NextResponse.redirect(destino, { status: 303 });
  }
}
