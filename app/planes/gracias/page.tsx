import { meta, textos } from "@/lib/idioma-servidor";
import { stripe } from "@/lib/stripe";
import { supabaseServidor } from "@/lib/supabase/server";
import s from "../planes.module.css";
import { Rayo } from "../../acceso/Marca";

export const generateMetadata = () => meta(["Pago recibido · TFX Academy", "Payment received · TFX Academy"]);
export const dynamic = "force-dynamic";

export default async function Gracias({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const { t } = await textos();
  const { session_id } = await searchParams;
  let correo: string | null = null;
  let pagado = false;
  if (session_id) {
    try {
      const sesion = await stripe().checkout.sessions.retrieve(session_id);
      correo = sesion.customer_details?.email ?? null;
      pagado = sesion.status === "complete";
    } catch {
      // sesión inválida: se muestra el mensaje genérico
    }
  }
  const supabase = await supabaseServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <main className={s.pagina} style={{ maxWidth: 640 }}>
      <a href="/" className={s.logo}>
        <Rayo size={22} />
        TFX Academy
      </a>
      <div style={{ display: "flex", flexDirection: "column", gap: 18, animation: "up .48s cubic-bezier(.16,1,.3,1) both" }}>
        <h1 className={s.titulo}>
          {pagado ? (
            <>
              {t("Pago", "Payment")} <span style={{ color: "var(--gold)" }}>{t("recibido", "received")}</span>
            </>
          ) : (
            <>
              {t("Estamos confirmando", "We're confirming")} <span style={{ color: "var(--gold)" }}>{t("tu pago", "your payment")}</span>
            </>
          )}
        </h1>
        {user ? (
          <>
            <p className={s.sub}>{t("Tu sala ya está activa en la cuenta", "Your room is now active on the account")} {user.email}. {t("Puede tardar unos segundos en aparecer.", "It may take a few seconds to show up.")}</p>
            <a className="btn" href="/inicio" style={{ alignSelf: "flex-start" }}>
              {t("Entrar a la sala", "Enter the room")}
            </a>
          </>
        ) : (
          <>
            <p className={s.sub}>
              {t("Último paso: crea tu cuenta con", "Last step: create your account with")} {correo ? <strong>{correo}</strong> : t("el mismo correo con el que pagaste", "the same email you paid with")}.{" "}
              {t("Con ese correo la plataforma reconoce tu pago y te abre la sala.", "That email is how the platform recognizes your payment and opens the room for you.")}
            </p>
            <a className="btn" href="/acceso?modo=crear" style={{ alignSelf: "flex-start" }}>
              {t("Crear mi cuenta", "Create my account")}
            </a>
            <p className={s.nota}>
              {t("¿Ya tenías cuenta?", "Already had an account?")} <a href="/acceso">{t("Entra aquí", "Sign in here")}</a>.
            </p>
          </>
        )}
        <p className={s.nota}>{t("Te mandamos el recibo a tu correo. Si algo no cuadra, escríbenos.", "We've sent the receipt to your email. If something doesn't look right, message us.")}</p>
      </div>
    </main>
  );
}
