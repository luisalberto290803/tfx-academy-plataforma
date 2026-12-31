import { meta, textos } from "@/lib/idioma-servidor";
import Elegir from "./Elegir";
import s from "./planes.module.css";
import Rayo from "@/components/Rayo";
import SelectorIdioma from "@/components/Idioma";
import { riesgo } from "@/lib/publicaciones";
import { supabaseServidor } from "@/lib/supabase/server";
import { corteManual, estadoDeSala, fechaLarga } from "@/lib/sala";
import { apertura, puedePagar } from "@/lib/apertura";
import { paseValido } from "@/lib/preregistro";
import { redirect } from "next/navigation";

export const generateMetadata = () => meta(["Planes · TFX Academy", "Plans · TFX Academy"]);

export default async function Planes({ searchParams }: { searchParams: Promise<{ plan?: string; error?: string; pase?: string }> }) {
  const { t, idioma } = await textos();
  const { plan, error, pase } = await searchParams;
  const supabase = await supabaseServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  // Sala en preregistro: la gente nueva va al formulario; quien ya es o fue miembro sí puede pagar,
  // y quien se preregistró también, desde el día anticipado y con el enlace de su correo.
  if (apertura().cerrada && !puedePagar(user ? await estadoDeSala(supabase, user) : null) && !(await paseValido(pase))) redirect("/#preregistro");
  const corte = user ? await corteManual(supabase) : null;
  const diferido = corte && Date.parse(corte) - Date.now() > 49 * 3600 * 1000;
  return (
    <main className={s.pagina}>
      <div className={s.barra}>
        <a href="/" className={s.logo}>
          <Rayo ancho={20} />
          TFX Academy
        </a>
        <span style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <SelectorIdioma />
          <a href="/acceso" style={{ fontWeight: 600 }}>
            {t("Ya tengo cuenta", "I already have an account")}
          </a>
        </span>
      </div>
      {error && (
        <div role="alert" className={s.alerta}>
          {t("No pudimos abrir el pago. Intenta de nuevo en un momento y, si sigue, escríbenos.", "We couldn't open the payment page. Try again in a moment and, if it keeps happening, message us.")}
        </div>
      )}
      {corte && (
        <div role="status" className={s.alerta} style={{ borderColor: "var(--line-strong)", background: "var(--soft)", color: "var(--ink)" }}>
          {diferido
            ? t(
                `Tu acceso actual llega hasta el ${fechaLarga(corte)}. Si agregas tu tarjeta ahora, no se te cobra nada hoy: el primer cobro es ese día y la sala sigue sin cortes.`,
                `Your current access runs until ${fechaLarga(corte, "en")}. If you add your card now, you won't be charged anything today: the first charge is on that date and your room continues without interruption.`,
              )
            : t(
                `Tu acceso actual termina el ${fechaLarga(corte)}. Elige tu plan para seguir en la sala sin cortes.`,
                `Your current access ends on ${fechaLarga(corte, "en")}. Choose your plan to stay in the room without interruption.`,
              )}
        </div>
      )}
      <Elegir inicial={plan === "mensual" ? "mensual" : "anual"} pase={typeof pase === "string" ? pase : undefined} />
      <p className={s.riesgo}>
        {riesgo(idioma)}
      </p>
    </main>
  );
}
