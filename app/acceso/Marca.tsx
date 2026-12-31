import Rayo from "@/components/Rayo";
import { textos } from "@/lib/idioma-servidor";
import SelectorIdioma from "@/components/Idioma";
import s from "./acceso.module.css";

export default async function Marca() {
  const { t } = await textos();
  return (
    <section className={s.marca}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14 }}>
        <a href="/" className={s.logo}>
          <Rayo ancho={22} />
          TFX Academy
        </a>
        <SelectorIdioma />
      </div>
      <h1 className={s.marcaTitulo}>
        {t("Criterio propio, con contexto y", "Your own judgment, with context and")} <span style={{ color: "var(--gold)" }}>{t("sin atajos", "no shortcuts")}</span>
      </h1>
      <p className={s.marcaTexto}>
        {t("Tu sala: la terminal macro, la academia completa, las ideas de cada semana y la comunidad, con una sola cuenta.", "Your room: the macro terminal, the full academy, weekly ideas and the community, with a single account.")}
      </p>
      <figure className={s.captura}>
        {["noche", "dia"].map((k) => (
          <img key={k} className={`de-${k}`} src={`/estilo/terminal-${t("es", "en")}-${k}.webp`} width={2000} height={1250} alt={t("Pantalla de resumen de la terminal TFX con el sesgo macro y los indicadores", "Summary screen of the TFX terminal with the macro bias and the indicators")} />
        ))}
        <figcaption>{t("La terminal TFX, sección Contexto", "The TFX terminal, Context section")}</figcaption>
      </figure>
    </section>
  );
}
