import { supabaseAdmin } from "./supabase/admin";

export type Fila = {
  email: string;
  plan: string;
  estado: "activa" | "cancela" | "rechazado" | "vencida";
  fecha: string | null;
  mensual: number;
  manual: boolean;
};


// Lo que cada miembro activo aporta al mes. El anual cuenta como una doceava parte (24,000 / 12).
const POR_MES: Record<string, number> = { mensual: 2400, anual: 2000 };
export const pesos = (n: number) => n.toLocaleString("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 });

export async function miembros(): Promise<Fila[]> {
  const db = supabaseAdmin();
  const [{ data: subs }, { data: manuales }] = await Promise.all([
    db.from("suscripciones").select("email, estado, plan, periodo_fin, cancela_al_final, actualizado").order("actualizado", { ascending: false }),
    db.from("accesos_manuales").select("email, motivo, vence"),
  ]);

  // Una fila por correo: la suscripción activa si hay, si no la más reciente.
  const porCorreo = new Map<string, Fila>();
  for (const r of subs ?? []) {
    const email = r.email.toLowerCase();
    const activa = r.estado === "active" || r.estado === "trialing";
    const previa = porCorreo.get(email);
    if (previa && (previa.estado === "activa" || previa.estado === "cancela" || !activa)) continue;
    porCorreo.set(email, {
      email,
      plan: r.plan === "anual" ? "Anual" : r.plan === "mensual" ? "Mensual" : "Sin plan",
      estado: activa ? (r.cancela_al_final ? "cancela" : "activa") : r.estado === "past_due" || r.estado === "unpaid" ? "rechazado" : "vencida",
      fecha: r.periodo_fin,
      mensual: activa ? (POR_MES[r.plan ?? ""] ?? 0) : 0,
      manual: false,
    });
  }
  for (const m of manuales ?? []) {
    const email = m.email.toLowerCase();
    if (porCorreo.get(email)?.mensual) continue;
    const vigente = !m.vence || new Date(m.vence) > new Date();
    porCorreo.set(email, {
      email,
      plan: m.motivo || "Alta manual",
      estado: vigente ? (m.vence ? "cancela" : "activa") : "vencida",
      fecha: m.vence,
      mensual: 0,
      manual: true,
    });
  }
  return [...porCorreo.values()];
}

