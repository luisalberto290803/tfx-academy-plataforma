import type { Metadata } from "next";
import Marco from "@/components/sala/Marco";
import { miembro, nombrePlan } from "@/lib/miembro";
import { fechaLarga } from "@/lib/sala";
import { stripe } from "@/lib/stripe";
import Datos from "./Datos";
import { CURSOS, RUTAS, type Onboarding } from "@/lib/rutas";
import s from "./cuenta.module.css";

export const metadata: Metadata = { title: "Mi cuenta · TFX Academy" };
export const dynamic = "force-dynamic";

// Últimos 4 dígitos de la tarjeta con la que se cobra la sala (si Stripe responde).
async function tarjeta(cliente: string | null): Promise<string | null> {
  if (!cliente) return null;
  try {
    const subs = await stripe().subscriptions.list({ customer: cliente, status: "all", limit: 1, expand: ["data.default_payment_method"] });
    const pm = subs.data[0]?.default_payment_method;
    if (pm && typeof pm !== "string" && pm.card) return pm.card.last4;
  } catch {
    // sin llave de Stripe (vista previa) o Stripe no respondió
  }
  return null;
}

export default async function Cuenta() {
  const m = await miembro("/cuenta");
  const sala = m.sala;
  const cliente = sala.tipo === "sin-plan" ? null : sala.clienteId;
  const ultimos4 = await tarjeta(cliente);
  const desde = new Date(m.user.created_at).toLocaleDateString("es-MX", { month: "long", year: "numeric", timeZone: "America/Mexico_City" });
  const meta = m.user.user_metadata ?? {};
  const ob = meta.onboarding as Onboarding | undefined;

  const portal = (texto: string, clase: string) => (
    <form action="/api/portal" method="post" style={{ display: "contents" }}>
      <button type="submit" className={clase}>
        {texto}
      </button>
    </form>
  );

  let detalle = "";
  if (sala.tipo === "activa") {
    if (sala.plan === "anual") detalle = "$24,000 MXN al año";
    else if (sala.plan === "mensual") detalle = "$2,400 MXN al mes";
    else if (sala.plan === "manual") detalle = "Acceso dado de alta por el equipo";
    else if (sala.plan === "equipo") detalle = "Acceso del equipo";
    if (sala.periodoFin) detalle += ` · ${sala.cancelaAlFinal ? "termina el" : "próximo cobro el"} ${fechaLarga(sala.periodoFin)}`;
    if (ultimos4) detalle += ` · tarjeta terminada en ${ultimos4}`;
  }

  return (
    <Marco m={m} activo="Mi cuenta" titulo={<>Mi <span style={{ color: "var(--gold)" }}>cuenta</span></>} ceja={`Miembro desde ${desde}`}>
      {sala.tipo === "rechazado" && (
        <div className={s.aviso} role="status">
          <span>
            <b>No pudimos cobrar tu renovación</b>
            <small>Actualiza tu tarjeta antes de que se pause tu acceso.</small>
          </span>
          {portal("Actualizar tarjeta", s.boton)}
        </div>
      )}
      {sala.tipo === "vencida" && (
        <div className={s.aviso} role="status">
          <span>
            <b>Tu acceso a la sala está en pausa</b>
            <small>Tu avance y tus notas siguen guardados. Vuelve cuando quieras.</small>
          </span>
          <a className={s.boton} href="/planes">
            Volver a la sala
          </a>
        </div>
      )}

      <section className={s.caja}>
        <h2>Tu plan</h2>
        {sala.tipo === "activa" && (
          <>
            <div className={s.plan}>
              <b>{nombrePlan(sala)}</b>
              {detalle && <span>{detalle}</span>}
            </div>
            {sala.plan === "manual" && sala.periodoFin && (
              <>
                <div className={s.botones}>
                  <a className={s.boton} href="/planes">
                    Agregar mi tarjeta
                  </a>
                </div>
                <span className={s.nota}>
                  Tu acceso termina el {fechaLarga(sala.periodoFin)}. Si agregas tu tarjeta antes, el primer cobro cae ese día y no pierdes la sala.
                </span>
              </>
            )}
            {cliente && (
              <>
                <div className={s.botones}>
                  {portal("Cambiar tarjeta", s.boton)}
                  {sala.plan === "mensual" && portal("Pasar a anual y ahorrar $4,800", s.boton2)}
                  {portal(sala.cancelaAlFinal ? "Reactivar suscripción" : "Cancelar suscripción", s.boton3)}
                </div>
                <span className={s.nota}>
                  Cambiar tarjeta, cambiar de plan y cancelar abren el portal seguro de Stripe. Si cancelas, conservas la sala hasta el final del periodo que ya pagaste.
                </span>
              </>
            )}
          </>
        )}
        {sala.tipo === "rechazado" && (
          <>
            <div className={s.plan}>
              <b>{nombrePlan(sala)}</b>
              <span>El último cobro no pasó. Stripe lo vuelve a intentar en los próximos días.</span>
            </div>
            <div className={s.botones}>{portal("Actualizar tarjeta", s.boton)}</div>
          </>
        )}
        {(sala.tipo === "vencida" || sala.tipo === "sin-plan") && (
          <>
            <div className={s.plan}>
              <b>Sin plan activo</b>
              <span>
                {sala.tipo === "vencida" && sala.periodoFin ? `Tu suscripción terminó el ${fechaLarga(sala.periodoFin)}. ` : ""}
                Tu avance y tus notas siguen guardados.
              </span>
            </div>
            <div className={s.botones}>
              <a className={s.boton} href="/planes">
                {sala.tipo === "vencida" ? "Volver a la sala" : "Elegir un plan"}
              </a>
            </div>
          </>
        )}
      </section>

      <section className={s.caja}>
        <h2>Sesiones iniciadas</h2>
        <p style={{ margin: 0, color: "var(--text-2)" }}>Tu cuenta puede estar abierta en 2 lugares a la vez. Ve dónde está abierta y cierra la que ya no uses.</p>
        <a href="/cuenta/sesiones" style={{ color: "var(--gold)", fontWeight: 600 }}>
          Ver mis sesiones →
        </a>
      </section>

      <section className={s.caja}>
        <h2>Tu ruta</h2>
        {ob?.ruta ? (
          <>
            <div className={s.plan}>
              <b>Ruta {ob.ruta}</b>
              <span>
                Empiezas con {CURSOS[RUTAS[ob.ruta].cursos[0]][0]} · terminal en modo {RUTAS[ob.ruta].nivel === "pro" ? "Pro" : "Simple"}
              </span>
            </div>
            <div className={s.botones}>
              <a className={s.boton2} href="/bienvenida">
                Rehacer el diagnóstico
              </a>
            </div>
            <span className={s.nota}>Si cambias de ruta, tu avance en el programa se conserva.</span>
          </>
        ) : (
          <>
            <div className={s.plan}>
              <span>Todavía no haces el diagnóstico. Son cuatro preguntas y te armamos tu ruta.</span>
            </div>
            <div className={s.botones}>
              <a className={s.boton} href="/bienvenida">
                Hacer el diagnóstico
              </a>
            </div>
          </>
        )}
      </section>

      <Datos
        nombre={(meta.nombre as string) ?? ""}
        correo={m.user.email ?? ""}
        whatsapp={(meta.whatsapp as string) ?? ""}
        avisos={{ ideas: true, semanal: true, vivo: true, comunidad: true, anuncios: true, ...((meta.avisos as Record<string, boolean>) ?? {}) }}
      />

      <div className={s.pie}>
        <form action="/salir" method="post">
          <button type="submit">Cerrar sesión</button>
        </form>
        <span>
          <a href="/terminos">Términos</a> · <a href="/privacidad">Aviso de privacidad</a> · <a href="/aviso-de-riesgo">Aviso de riesgo</a>
        </span>
      </div>
    </Marco>
  );
}
