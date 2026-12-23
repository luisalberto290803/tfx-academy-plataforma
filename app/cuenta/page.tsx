import { meta, textos } from "@/lib/idioma-servidor";
import { apertura } from "@/lib/apertura";
import Marco from "@/components/sala/Marco";
import { miembro, nombrePlan } from "@/lib/miembro";
import { fechaLarga } from "@/lib/sala";
import { stripe } from "@/lib/stripe";
import Datos from "./Datos";
import { cursos, nombreRuta, rutas, type Onboarding } from "@/lib/rutas";
import { region } from "@/lib/idioma";
import s from "./cuenta.module.css";

export const generateMetadata = () => meta(["Mi cuenta · TFX Academy", "My account · TFX Academy"]);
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
  const { t, idioma } = await textos();
  const m = await miembro("/cuenta");
  const sala = m.sala;
  const cliente = sala.tipo === "sin-plan" ? null : sala.clienteId;
  const ultimos4 = await tarjeta(cliente);
  const desde = new Date(m.user.created_at).toLocaleDateString(region(idioma), { month: "long", year: "numeric", timeZone: "America/Mexico_City" });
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
    if (sala.plan === "anual") detalle = t("$24,000 MXN al año", "$24,000 MXN a year");
    else if (sala.plan === "mensual") detalle = t("$2,400 MXN al mes", "$2,400 MXN a month");
    else if (sala.plan === "manual") detalle = t("Acceso dado de alta por el equipo", "Access granted by the team");
    else if (sala.plan === "equipo") detalle = t("Acceso del equipo", "Team access");
    if (sala.periodoFin) detalle += ` · ${sala.cancelaAlFinal ? t("termina el", "ends on") : t("próximo cobro el", "next charge on")} ${fechaLarga(sala.periodoFin, idioma)}`;
    if (ultimos4) detalle += ` · ${t("tarjeta terminada en", "card ending in")} ${ultimos4}`;
  }

  return (
    <Marco m={m} activo="Mi cuenta" titulo={<>{t("Mi", "My")} <span style={{ color: "var(--gold)" }}>{t("cuenta", "account")}</span></>} ceja={`${t("Miembro desde", "Member since")} ${desde}`}>
      {sala.tipo === "rechazado" && (
        <div className={s.aviso} role="status">
          <span>
            <b>{t("No pudimos cobrar tu renovación", "We couldn't charge your renewal")}</b>
            <small>{t("Actualiza tu tarjeta antes de que se pause tu acceso.", "Update your card before your access is paused.")}</small>
          </span>
          {portal(t("Actualizar tarjeta", "Update card"), s.boton)}
        </div>
      )}
      {sala.tipo === "vencida" && (
        <div className={s.aviso} role="status">
          <span>
            <b>{t("Tu acceso a la sala está en pausa", "Your access to the room is paused")}</b>
            <small>{t("Tu avance y tus notas siguen guardados. Vuelve cuando quieras.", "Your progress and notes are still saved. Come back whenever you want.")}</small>
          </span>
          <a className={s.boton} href="/planes">
            {t("Volver a la sala", "Return to the room")}
          </a>
        </div>
      )}

      <section className={s.caja}>
        <h2>{t("Tu plan", "Your plan")}</h2>
        {sala.tipo === "activa" && (
          <>
            <div className={s.plan}>
              <b>{nombrePlan(sala, idioma)}</b>
              {detalle && <span>{detalle}</span>}
            </div>
            {sala.plan === "manual" && sala.periodoFin && (
              <>
                <div className={s.botones}>
                  <a className={s.boton} href="/planes">
                    {t("Agregar mi tarjeta", "Add my card")}
                  </a>
                </div>
                <span className={s.nota}>
                  {t("Tu acceso termina el", "Your access ends on")} {fechaLarga(sala.periodoFin, idioma)}. {t("Si agregas tu tarjeta antes, el primer cobro cae ese día y no pierdes la sala.", "If you add your card before then, the first charge falls on that day and you keep the room.")}
                </span>
              </>
            )}
            {cliente && (
              <>
                <div className={s.botones}>
                  {portal(t("Cambiar tarjeta", "Change card"), s.boton)}
                  {sala.plan === "mensual" && portal(t("Pasar a anual y ahorrar $4,800", "Switch to annual and save $4,800 MXN"), s.boton2)}
                  {portal(sala.cancelaAlFinal ? t("Reactivar suscripción", "Reactivate subscription") : t("Cancelar suscripción", "Cancel subscription"), s.boton3)}
                </div>
                <span className={s.nota}>
                  {t("Cambiar tarjeta, cambiar de plan y cancelar abren el portal seguro de Stripe. Si cancelas, conservas la sala hasta el final del periodo que ya pagaste.", "Changing your card, switching plans and cancelling open Stripe's secure portal. If you cancel, you keep the room until the end of the period you already paid for.")}
                </span>
              </>
            )}
          </>
        )}
        {sala.tipo === "rechazado" && (
          <>
            <div className={s.plan}>
              <b>{nombrePlan(sala, idioma)}</b>
              <span>{t("El último cobro no pasó. Stripe lo vuelve a intentar en los próximos días.", "The last charge didn't go through. Stripe will try again over the next few days.")}</span>
            </div>
            <div className={s.botones}>{portal(t("Actualizar tarjeta", "Update card"), s.boton)}</div>
          </>
        )}
        {(sala.tipo === "vencida" || sala.tipo === "sin-plan") && (
          <>
            <div className={s.plan}>
              <b>{t("Sin plan activo", "No active plan")}</b>
              <span>
                {sala.tipo === "vencida" && sala.periodoFin ? `${t("Tu suscripción terminó el", "Your subscription ended on")} ${fechaLarga(sala.periodoFin, idioma)}. ` : ""}
                {t("Tu avance y tus notas siguen guardados.", "Your progress and notes are still saved.")}
              </span>
            </div>
            <div className={s.botones}>
              <a className={s.boton} href="/planes">
                {sala.tipo === "vencida" ? t("Volver a la sala", "Return to the room") : apertura().cerrada ? t("Preregistrarme", "Pre-register") : t("Elegir un plan", "Choose a plan")}
              </a>
            </div>
          </>
        )}
      </section>

      <section className={s.caja}>
        <h2>{t("Sesiones iniciadas", "Active sessions")}</h2>
        <p style={{ margin: 0, color: "var(--text-2)" }}>{t("Tu cuenta puede estar abierta en 2 lugares a la vez. Ve dónde está abierta y cierra la que ya no uses.", "Your account can be open in 2 places at once. See where it's open and close the one you no longer use.")}</p>
        <a href="/cuenta/sesiones" style={{ color: "var(--gold)", fontWeight: 600 }}>
          {t("Ver mis sesiones →", "See my sessions →")}
        </a>
      </section>

      <section className={s.caja}>
        <h2>{t("Tu ruta", "Your path")}</h2>
        {ob?.ruta ? (
          <>
            <div className={s.plan}>
              <b>{t(`Ruta ${ob.ruta}`, `${nombreRuta(ob.ruta, "en")} path`)}</b>
              <span>
                {t("Empiezas con", "You start with")} {cursos(idioma)[rutas(idioma)[ob.ruta].cursos[0]][0]} · {t("terminal en modo", "terminal mode:")} {rutas(idioma)[ob.ruta].nivel === "pro" ? "Pro" : "Simple"}
              </span>
            </div>
            <div className={s.botones}>
              <a className={s.boton2} href="/bienvenida">
                {t("Rehacer el diagnóstico", "Redo the assessment")}
              </a>
            </div>
            <span className={s.nota}>{t("Si cambias de ruta, tu avance en el programa se conserva.", "If you change paths, you keep your progress in the program.")}</span>
          </>
        ) : (
          <>
            <div className={s.plan}>
              <span>{t("Todavía no haces el diagnóstico. Son cuatro preguntas y te armamos tu ruta.", "You haven't done the assessment yet. It's four questions and we'll build your path.")}</span>
            </div>
            <div className={s.botones}>
              <a className={s.boton} href="/bienvenida">
                {t("Hacer el diagnóstico", "Do the assessment")}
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
          <button type="submit">{t("Cerrar sesión", "Sign out")}</button>
        </form>
        <span>
          <a href="/terminos">{t("Términos", "Terms")}</a> · <a href="/privacidad">{t("Aviso de privacidad", "Privacy notice")}</a> · <a href="/aviso-de-riesgo">{t("Aviso de riesgo", "Risk disclosure")}</a>
        </span>
      </div>
    </Marco>
  );
}
