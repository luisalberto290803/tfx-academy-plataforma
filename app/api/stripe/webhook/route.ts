import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";
import { stripe, cripto } from "@/lib/stripe";
import { secreto } from "@/lib/entorno";
import { planDePrecio } from "@/lib/planes";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { invitarACrearCuenta } from "@/lib/correos/invitacion";
import { aIdioma } from "@/lib/idioma";

// Stripe avisa aquí cada vez que un pago entra, falla, se renueva o se cancela.
export async function POST(request: NextRequest) {
  const firma = request.headers.get("stripe-signature");
  const cuerpo = await request.text();
  let evento: Stripe.Event;
  try {
    evento = await stripe().webhooks.constructEventAsync(cuerpo, firma ?? "", secreto("STRIPE_WEBHOOK_SECRET"), undefined, cripto);
  } catch (e) {
    console.error("webhook firma", e);
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  try {
    switch (evento.type) {
      case "checkout.session.completed": {
        const s = evento.data.object as Stripe.Checkout.Session;
        if (s.mode === "subscription" && s.subscription) {
          const sub = await stripe().subscriptions.retrieve(String(s.subscription));
          const email = await guardar(sub, s.customer_details?.email ?? s.customer_email ?? null, s.client_reference_id);
          // Si pagó sin tener cuenta, le llega el correo para crearla (una sola vez por correo).
          if (email) await invitarACrearCuenta(email, { idioma: aIdioma(s.metadata?.idioma) }).catch((e) => console.error("invitacion", e));
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        await guardar(evento.data.object as Stripe.Subscription, null, null);
        break;
      }
      default:
        break;
    }
  } catch (e) {
    console.error("webhook proceso", evento.type, e);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}

async function guardar(sub: Stripe.Subscription, correo: string | null, userId: string | null): Promise<string | null> {
  const clienteId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  let email = correo;
  if (!email) {
    const cliente = await stripe().customers.retrieve(clienteId);
    email = "deleted" in cliente && cliente.deleted ? null : (cliente as Stripe.Customer).email;
  }
  const item = sub.items.data[0];
  const precioId = item?.price?.id ?? null;
  // En versiones nuevas de la API el fin del periodo vive en el item.
  const fin = (item as unknown as { current_period_end?: number })?.current_period_end ?? (sub as unknown as { current_period_end?: number }).current_period_end;
  const fila: Record<string, unknown> = {
    email: (email ?? "").toLowerCase(),
    stripe_customer_id: clienteId,
    stripe_subscription_id: sub.id,
    estado: sub.status,
    plan: planDePrecio(precioId) ?? sub.metadata?.plan ?? null,
    precio_id: precioId,
    periodo_fin: fin ? new Date(fin * 1000).toISOString() : null,
    cancela_al_final: Boolean(sub.cancel_at_period_end),
    actualizado: new Date().toISOString(),
  };
  const uid = userId || sub.metadata?.user_id;
  if (uid) fila.user_id = uid;
  const { error } = await supabaseAdmin().from("suscripciones").upsert(fila, { onConflict: "stripe_subscription_id" });
  if (error) throw error;
  return email ? email.toLowerCase() : null;
}
