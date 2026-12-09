import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { supabaseServidor } from "@/lib/supabase/server";
import { estadoDeSala, fechaLarga } from "@/lib/sala";
import { rolDe } from "@/lib/roles";

export const metadata: Metadata = { title: "Inicio · TFX Academy" };
export const dynamic = "force-dynamic";

const boton2 = {
  background: "transparent",
  color: "var(--ink)",
  border: "1px solid var(--line-strong)",
  borderRadius: 999,
  padding: "10px 16px",
  font: "600 14px var(--font-schibsted), Arial, sans-serif",
  cursor: "pointer",
} as const;

export default async function Inicio() {
  const supabase = await supabaseServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/acceso?siguiente=/inicio");

  const nombre = (user.user_metadata?.nombre as string | undefined)?.split(" ")[0] || "de nuevo";
  const [sala, rol] = await Promise.all([estadoDeSala(supabase, user), rolDe(supabase)]);

  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: "48px 24px", display: "flex", flexDirection: "column", gap: 24 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
        <span style={{ fontWeight: 700, fontSize: 17 }}>TFX Academy</span>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {rol && (
            <a href="/admin" style={{ ...boton2, textDecoration: "none" }}>
              Administración
            </a>
          )}
          {sala.tipo !== "sin-plan" && sala.clienteId && (
            <form action="/api/portal" method="post">
              <button type="submit" style={boton2}>
                Administrar pago
              </button>
            </form>
          )}
          <form action="/salir" method="post">
            <button type="submit" style={boton2}>
              Cerrar sesión
            </button>
          </form>
        </div>
      </div>

      <h1 style={{ margin: 0, fontSize: "clamp(28px, 3vw, 40px)" }}>
        Hola, <span style={{ color: "var(--gold)" }}>{nombre}</span>
      </h1>

      {sala.tipo === "activa" && (
        <>
          <p style={{ margin: 0, fontSize: 18, lineHeight: 1.6, color: "var(--text-2)" }}>
            Tu sala está activa. La terminal ya está abierta para ti; la academia y las ideas se suman aquí en los próximos días.
          </p>
          <div>
            <a className="btn" href="/terminal">
              Abrir la terminal
            </a>
          </div>
          <div style={{ border: "1px solid var(--line)", borderRadius: 14, padding: 18, background: "var(--surface)", display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ fontSize: 14, color: "var(--muted)" }}>Tu plan</span>
            <span style={{ fontWeight: 700 }}>
              La sala · {sala.plan === "anual" ? "Anual" : sala.plan === "manual" ? "Acceso directo" : sala.plan === "equipo" ? "Equipo" : "Mensual"}
            </span>
            {sala.periodoFin && (
              <span style={{ fontSize: 14, color: "var(--muted)" }}>
                {sala.cancelaAlFinal ? "Termina el " : "Se renueva el "}
                {fechaLarga(sala.periodoFin)}
              </span>
            )}
          </div>
        </>
      )}

      {sala.tipo === "rechazado" && (
        <div style={{ border: "1px solid var(--line-strong)", borderRadius: 16, padding: 24, background: "var(--surface)", display: "flex", flexDirection: "column", gap: 14, maxWidth: 560 }}>
          <h2 style={{ margin: 0, fontSize: 26 }}>
            No pudimos cobrar <span style={{ color: "var(--gold)" }}>tu sala</span>
          </h2>
          <p style={{ margin: 0, lineHeight: 1.6, color: "var(--text-2)" }}>
            El banco rechazó el último cargo. Actualiza tu tarjeta y vuelves a entrar en ese momento. Tu avance y tus notas siguen guardados.
          </p>
          <form action="/api/portal" method="post">
            <button type="submit" className="btn">
              Actualizar mi tarjeta
            </button>
          </form>
        </div>
      )}

      {(sala.tipo === "vencida" || sala.tipo === "sin-plan") && (
        <div style={{ border: "1px solid var(--line-strong)", borderRadius: 16, padding: 24, background: "var(--surface)", display: "flex", flexDirection: "column", gap: 14, maxWidth: 560 }}>
          <h2 style={{ margin: 0, fontSize: 26 }}>
            {sala.tipo === "vencida" ? (
              <>
                Tu sala <span style={{ color: "var(--gold)" }}>venció</span>
              </>
            ) : (
              <>
                Activa tu <span style={{ color: "var(--gold)" }}>sala</span>
              </>
            )}
          </h2>
          <p style={{ margin: 0, lineHeight: 1.6, color: "var(--text-2)" }}>
            {sala.tipo === "vencida"
              ? `Tu acceso terminó el ${fechaLarga(sala.periodoFin)}. Renueva para volver a la terminal, la academia, las ideas y la comunidad.`
              : "Tu cuenta está lista, pero todavía no tiene una sala pagada con este correo. Si ya pagaste con otro correo, escríbenos."}
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <a className="btn" href="/planes?plan=anual">
              Anual · $2,000 al mes
            </a>
            <a href="/planes?plan=mensual" style={{ ...boton2, textDecoration: "none", alignSelf: "center" }}>
              Mes a mes · $2,400
            </a>
          </div>
        </div>
      )}

      <p style={{ margin: 0, color: "var(--muted)" }}>Entraste como {user.email}</p>
    </main>
  );
}
