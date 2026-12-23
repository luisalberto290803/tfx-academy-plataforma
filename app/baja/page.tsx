import { meta, textos } from "@/lib/idioma-servidor";
import { Rayo } from "../acceso/Marca";
import s from "../planes/planes.module.css";

export const generateMetadata = async () => ({ ...(await meta(["Salir de la lista · TFX Academy", "Leave the list · TFX Academy"])), robots: { index: false } });

export default async function Baja({ searchParams }: { searchParams: Promise<{ c?: string; listo?: string; error?: string }> }) {
  const { t } = await textos();
  const { c, listo, error } = await searchParams;
  return (
    <main className={s.pagina} style={{ maxWidth: 640 }}>
      <a href="/" className={s.logo}>
        <Rayo size={22} />
        TFX Academy
      </a>
      {listo ? (
        <>
          <h1 className={s.titulo}>
            {t("Ya no estás en", "You're no longer on")} <span style={{ color: "var(--gold)" }}>{t("la lista", "the list")}</span>
          </h1>
          <p className={s.sub}>{t("Borramos tus datos del preregistro y no te vamos a escribir más sobre la apertura.", "We deleted your pre-registration details and won't write to you about the opening again.")}</p>
        </>
      ) : error === "enlace" || typeof c !== "string" || !c ? (
        <>
          <h1 className={s.titulo}>{t("Este enlace no funciona", "This link doesn't work")}</h1>
          <p className={s.sub}>{t("Ábrelo otra vez desde el correo que te mandamos.", "Open it again from the email we sent you.")}</p>
        </>
      ) : (
        <>
          <h1 className={s.titulo}>
            {t("¿Quieres salir de", "Do you want to leave")} <span style={{ color: "var(--gold)" }}>{t("la lista", "the list")}</span>?
          </h1>
          <p className={s.sub}>{t("Borramos tu nombre, tu correo y tu WhatsApp del preregistro. También dejas de tener la entrada anticipada.", "We'll delete your name, email and WhatsApp from the pre-registration. You'll also lose your early access.")}</p>
          {error && (
            <div role="alert" className={s.alerta}>
              {t("No pudimos quitarte de la lista. Intenta de nuevo en un momento.", "We couldn't remove you from the list. Try again in a moment.")}
            </div>
          )}
          <form action={`/api/preregistro/baja?c=${encodeURIComponent(c)}`} method="post">
            <button type="submit" className={s.boton} style={{ maxWidth: 320 }}>
              {t("Salir de la lista", "Leave the list")}
            </button>
          </form>
        </>
      )}
    </main>
  );
}
