import { exigirEquipo } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { fechaLarga } from "@/lib/sala";
import s from "../admin.module.css";

type Fila = {
  email: string;
  plan: string;
  estado: "activa" | "cancela" | "rechazado" | "vencida";
  fecha: string | null;
  mensual: number;
};

const FILTROS = [
  ["todos", "Todos"],
  ["activos", "Activos"],
  ["rechazado", "Pago rechazado"],
  ["vencidos", "Vencidos"],
] as const;

// Lo que cada miembro activo aporta al mes. El anual cuenta como una doceava parte (24,000 / 12).
const POR_MES: Record<string, number> = { mensual: 2400, anual: 2000 };
const pesos = (n: number) => n.toLocaleString("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 });

async function miembros(): Promise<Fila[]> {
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
    });
  }
  for (const m of manuales ?? []) {
    const email = m.email.toLowerCase();
    if (porCorreo.get(email)?.mensual) continue;
    const vigente = !m.vence || new Date(m.vence) > new Date();
    porCorreo.set(email, {
      email,
      plan: `Acceso directo${m.motivo ? ` · ${m.motivo}` : ""}`,
      estado: vigente ? (m.vence ? "cancela" : "activa") : "vencida",
      fecha: m.vence,
      mensual: 0,
    });
  }
  return [...porCorreo.values()];
}

const ETIQUETA: Record<Fila["estado"], [string, string]> = {
  activa: ["Activa", s.activa],
  cancela: ["Activa hasta su fecha", s.activa],
  rechazado: ["Pago rechazado", s.rechazado],
  vencida: ["Vencida", s.vencida],
};

export default async function Miembros({ searchParams }: { searchParams: Promise<{ filtro?: string }> }) {
  await exigirEquipo(true);
  const { filtro = "todos" } = await searchParams;
  const todas = await miembros();

  const activas = todas.filter((f) => f.estado === "activa" || f.estado === "cancela");
  const rechazadas = todas.filter((f) => f.estado === "rechazado");
  const recurrente = activas.reduce((suma, f) => suma + f.mensual, 0);

  const filas = todas
    .filter((f) =>
      filtro === "activos" ? activas.includes(f) : filtro === "rechazado" ? f.estado === "rechazado" : filtro === "vencidos" ? f.estado === "vencida" : true,
    )
    .sort((a, b) => a.email.localeCompare(b.email));

  return (
    <>
      <h1 className={s.titulo}>
        Miembros de la <span style={{ color: "var(--gold)" }}>sala</span>
      </h1>

      <div className={s.cifras}>
        <div className={s.cifra}>
          <span>Activos</span>
          <b>{activas.length}</b>
        </div>
        <div className={s.cifra}>
          <span>Recurrente equivalente al mes · meta 72,000</span>
          <b>{pesos(recurrente)}</b>
        </div>
        <div className={s.cifra}>
          <span>Con pago rechazado</span>
          <b>{rechazadas.length}</b>
        </div>
      </div>

      <div className={s.filtros} role="group" aria-label="Filtro">
        {FILTROS.map(([clave, texto]) => (
          <a key={clave} href={clave === "todos" ? "/admin/miembros" : `/admin/miembros?filtro=${clave}`} className={`${s.filtro} ${filtro === clave ? s.filtroOn : ""}`} aria-current={filtro === clave ? "page" : undefined}>
            {texto}
          </a>
        ))}
      </div>

      <div className={s.tabla}>
        {filas.length === 0 ? (
          <p className={s.vacio}>No hay miembros en este filtro.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Miembro</th>
                <th>Plan</th>
                <th>Estado</th>
                <th>Renueva o termina</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f.email}>
                  <td>{f.email}</td>
                  <td>{f.plan}</td>
                  <td>
                    <span className={`${s.estado} ${ETIQUETA[f.estado][1]}`}>{ETIQUETA[f.estado][0]}</span>
                  </td>
                  <td>{f.fecha ? fechaLarga(f.fecha) : "Sin fecha de fin"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <p className={s.nota}>Salen de los pagos de Stripe y de las altas manuales. El anual cuenta como 2,000 al mes. Las altas manuales no suman al recurrente.</p>
    </>
  );
}
