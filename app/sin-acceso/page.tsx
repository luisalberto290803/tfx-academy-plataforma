import { meta, textos } from "@/lib/idioma-servidor";
import { redirect } from "next/navigation";
import Marco, { type Seccion } from "@/components/sala/Marco";
import { miembro } from "@/lib/miembro";
import { fechaLarga } from "@/lib/sala";
import { apertura, cuandoAbre } from "@/lib/apertura";
import type { T } from "@/lib/idioma";
import s from "./sin-acceso.module.css";

export const generateMetadata = () => meta(["Tu sala · TFX Academy", "Your room · TFX Academy"]);
export const dynamic = "force-dynamic";

const lugares = (t: T): Record<string, { seccion: Seccion; ceja: string; titulo: string; que: string; ruta: string }> => ({
  terminal: { seccion: "Terminal", ceja: "Terminal", titulo: t("Hoy", "Today"), que: t("la terminal", "the terminal"), ruta: "/terminal" },
  academia: { seccion: "Academia", ceja: t("Academia", "Academy"), titulo: t("El programa profesional", "The Professional Program"), que: t("la academia", "the academy"), ruta: "/academia" },
  ideas: { seccion: "Ideas y reportes", ceja: t("Ideas y reportes", "Ideas and reports"), titulo: t("Biblioteca", "Library"), que: t("las ideas", "the ideas"), ruta: "/ideas" },
  comunidad: { seccion: "Comunidad", ceja: t("Comunidad", "Community"), titulo: t("Canales", "Channels"), que: t("la comunidad", "the community"), ruta: "/comunidad" },
  inicio: { seccion: "Inicio", ceja: t("Inicio", "Home"), titulo: t("Tu sala", "Your room"), que: t("tu sala", "your room"), ruta: "/inicio" },
});

export default async function SinAcceso({ searchParams }: { searchParams: Promise<{ lugar?: string }> }) {
  const { t, idioma } = await textos();
  const { lugar = "inicio" } = await searchParams;
  const L = lugares(t)[lugar] ?? lugares(t).inicio;
  const m = await miembro(`/sin-acceso?lugar=${lugar}`);
  if (m.sala.tipo === "activa") redirect(L.ruta);

  const sala = m.sala;
  const rechazado = sala.tipo === "rechazado";
  const fecha = sala.tipo !== "sin-plan" && sala.periodoFin ? fechaLarga(sala.periodoFin, idioma) : null;

  const { cerrada, fecha: abre } = apertura();
  const preregistro = cerrada && sala.tipo === "sin-plan";

  let t1: string, t2: string, texto: string;
  if (rechazado) {
    t1 = t("No pudimos cobrar", "We couldn't charge");
    t2 = t("tu sala", "your room");
    texto = t(
      `El banco rechazó el último cargo a tu tarjeta. Actualízala y vuelves a entrar a ${L.que} en ese momento.`,
      `Your bank declined the last charge to your card. Update it and you'll get back into ${L.que} right away.`,
    );
  } else if (sala.tipo === "vencida") {
    t1 = t("Tu sala", "Your room");
    t2 = t("venció", "has expired");
    texto = `${fecha ? t(`Tu acceso terminó el ${fecha}. `, `Your access ended on ${fecha}. `) : ""}${t("Renueva para volver a la terminal, la academia, las ideas y la comunidad.", "Renew to get back to the terminal, the academy, the ideas and the community.")}`;
  } else if (preregistro) {
    t1 = t("La sala está en", "The room is in");
    t2 = t("preregistro", "pre-registration");
    texto = `${cuandoAbre(abre, idioma)}. ${t("Tu cuenta todavía no tiene una sala pagada con este correo. Preregístrate y te avisamos en cuanto abra. Si ya pagaste con otro correo, escríbenos y lo juntamos.", "Your account doesn't have a paid room with this email yet. Pre-register and we'll let you know as soon as it opens. If you already paid with a different email, message us and we'll link them.")}`;
  } else {
    t1 = t("Activa tu", "Activate your");
    t2 = t("sala", "room");
    texto = t("Tu cuenta está lista, pero todavía no tiene una sala pagada con este correo. Si ya pagaste con otro correo, escríbenos y lo juntamos.", "Your account is ready, but it doesn't have a paid room with this email yet. If you already paid with a different email, message us and we'll link them.");
  }

  return (
    <Marco m={m} activo={L.seccion}>
      <div className={s.escena}>
        <div className={s.fondo} aria-hidden="true">
          <span>{L.ceja}</span>
          <span>{L.titulo}</span>
          <span />
        </div>
        <section className={s.caja} role="dialog" aria-labelledby="sa-t">
          <span className={s.donde}>
            {L.ceja} · {L.titulo}
          </span>
          <h1 id="sa-t">
            {t1} <span style={{ color: "var(--gold)" }}>{t2}</span>
          </h1>
          <p>{texto}</p>
          {rechazado ? (
            <div className={s.botones}>
              <form action="/api/portal" method="post">
                <button type="submit" className={s.principal}>
                  {t("Actualizar mi tarjeta", "Update my card")}
                </button>
              </form>
              <a className={s.secundario} href="/planes">
                {t("Pagar con otra tarjeta ahora", "Pay with another card now")}
              </a>
            </div>
          ) : preregistro ? (
            <div className={s.botones}>
              <a className={s.principal} href="/#preregistro">
                {t("Preregistrarme", "Pre-register")}
              </a>
            </div>
          ) : (
            <div className={s.botones}>
              <a className={s.principal} href="/planes?plan=anual">
                <span>{sala.tipo === "vencida" ? t("Renovar con el anual", "Renew with annual") : t("Entrar con el anual", "Join with annual")} · {t("$2,000 al mes", "$2,000 MXN a month")}</span>
                <small>{t("Un pago de $24,000 · ahorras $4,800", "One payment of $24,000 MXN · save $4,800")}</small>
              </a>
              <a className={s.secundario} href="/planes?plan=mensual">
                {sala.tipo === "vencida" ? t("Renovar mes a mes", "Renew month to month") : t("Entrar mes a mes", "Join month to month")} · {t("$2,400", "$2,400 MXN")}
              </a>
            </div>
          )}
          <div className={s.pie}>{t("Tu avance, tus notas y tu ruta se quedan guardados. Al pagar sigues donde te quedaste.", "Your progress, your notes and your path stay saved. Once you pay, you pick up where you left off.")}</div>
        </section>
      </div>
    </Marco>
  );
}
