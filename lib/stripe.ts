import Stripe from "stripe";
import { secreto } from "./entorno";

export function stripe() {
  const llave = secreto("STRIPE_SECRET_KEY");
  if (!llave) throw new Error("Falta STRIPE_SECRET_KEY");
  return new Stripe(llave, { httpClient: Stripe.createFetchHttpClient() });
}

export const cripto = Stripe.createSubtleCryptoProvider();
