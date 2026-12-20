import { supabaseAdmin } from "./supabase/admin";

export type Fila = {
  email: string;
  plan: string;
  estado: "activa" | "cancela" | "rechazado" | "vencida";
  fecha: string | null;
  mensual: number;
  manual: boolean;
  cuenta: boolean; // ya creó su cuenta en la plataforma
  nombre: string; // vacío si no lo ha puesto
  userId: string | null;
  ultimoAcceso: string | null;
  bienvenida: "hecha" | "omitida" | "pendiente";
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
      cuenta: false,
      nombre: "",
      userId: null,
      ultimoAcceso: null,
      bienvenida: "pendiente",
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
      cuenta: false,
      nombre: "",
      userId: null,
      ultimoAcceso: null,
      bienvenida: "pendiente",
    });
  }
  const cuentas = await cuentasPorCorreo();
  for (const f of porCorreo.values()) {
    const c = cuentas.get(f.email);
    if (c) {
      f.cuenta = true;
      f.nombre = c.nombre;
      f.userId = c.id;
      f.ultimoAcceso = c.ultimoAcceso;
      f.bienvenida = c.bienvenida;
    }
  }
  return [...porCorreo.values()];
}


export type Cuenta = {
  id: string;
  email: string;
  nombre: string;
  whatsapp: string;
  creada: string;
  ultimoAcceso: string | null;
  bienvenida: "hecha" | "omitida" | "pendiente";
  onboarding: Record<string, unknown> | null;
};

function aCuenta(u: { id: string; email?: string; created_at: string; last_sign_in_at?: string | null; user_metadata?: Record<string, unknown> }): Cuenta {
  const m = u.user_metadata ?? {};
  const ob = (m.onboarding ?? null) as { completado?: string; omitido?: boolean } | null;
  return {
    id: u.id,
    email: (u.email ?? "").toLowerCase(),
    nombre: String(m.nombre ?? "").trim(),
    whatsapp: String(m.whatsapp ?? "").trim(),
    creada: u.created_at,
    ultimoAcceso: u.last_sign_in_at ?? null,
    bienvenida: ob?.completado ? "hecha" : ob?.omitido ? "omitida" : "pendiente",
    onboarding: ob as Record<string, unknown> | null,
  };
}

// Todas las cuentas creadas, por correo.
export async function cuentasPorCorreo(): Promise<Map<string, Cuenta>> {
  const db = supabaseAdmin();
  const mapa = new Map<string, Cuenta>();
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error || !data) break;
    for (const u of data.users) if (u.email) mapa.set(u.email.toLowerCase(), aCuenta(u));
    if (data.users.length < 1000) break;
  }
  return mapa;
}

// Avance de la academia de todos: lecciones vistas por alumno y total de lecciones.
export async function avanceAcademia(): Promise<{ total: number; vistas: Map<string, number> }> {
  const db = supabaseAdmin();
  const [{ count }, { data }] = await Promise.all([
    db.from("lecciones").select("id", { count: "exact", head: true }),
    db.from("progreso").select("user_id").eq("vista", true).limit(50000),
  ]);
  const vistas = new Map<string, number>();
  for (const r of data ?? []) vistas.set(r.user_id as string, (vistas.get(r.user_id as string) ?? 0) + 1);
  return { total: count ?? 0, vistas };
}
