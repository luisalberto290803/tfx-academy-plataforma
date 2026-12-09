import type { SupabaseClient, User } from "@supabase/supabase-js";
import { rolDe } from "./roles";

export type EstadoSala =
  | { tipo: "activa"; plan: string | null; periodoFin: string | null; cancelaAlFinal: boolean; clienteId: string | null }
  | { tipo: "rechazado"; periodoFin: string | null; clienteId: string | null }
  | { tipo: "vencida"; periodoFin: string | null; clienteId: string | null }
  | { tipo: "sin-plan" };

// Busca la suscripción del alumno (por su cuenta o por el correo con el que pagó).
export async function estadoDeSala(supabase: SupabaseClient, user: User): Promise<EstadoSala> {
  const { data } = await supabase
    .from("suscripciones")
    .select("estado, plan, periodo_fin, cancela_al_final, stripe_customer_id, actualizado")
    .order("actualizado", { ascending: false })
    .limit(5);
  const activa = data?.find((s) => s.estado === "active" || s.estado === "trialing");
  if (!activa && (await rolDe(supabase))) {
    // El equipo entra sin suscripción.
    return { tipo: "activa", plan: "equipo", periodoFin: null, cancelaAlFinal: false, clienteId: null };
  }
  if (!activa) {
    // Alta manual (transferencia, equipo). Requiere la migración 003; si no existe, simplemente no hay alta.
    const { data: manual } = await supabase.from("accesos_manuales").select("motivo, vence").limit(1).maybeSingle();
    if (manual && (!manual.vence || new Date(manual.vence) > new Date()))
      return { tipo: "activa", plan: "manual", periodoFin: manual.vence, cancelaAlFinal: Boolean(manual.vence), clienteId: null };
  }
  if (!data || data.length === 0) return { tipo: "sin-plan" };
  if (activa)
    return {
      tipo: "activa",
      plan: activa.plan,
      periodoFin: activa.periodo_fin,
      cancelaAlFinal: activa.cancela_al_final,
      clienteId: activa.stripe_customer_id,
    };
  const ultima = data[0];
  if (ultima.estado === "past_due" || ultima.estado === "unpaid")
    return { tipo: "rechazado", periodoFin: ultima.periodo_fin, clienteId: ultima.stripe_customer_id };
  void user;
  return { tipo: "vencida", periodoFin: ultima.periodo_fin, clienteId: ultima.stripe_customer_id };
}

export function fechaLarga(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Mexico_City" });
}
