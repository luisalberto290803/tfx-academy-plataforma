import { textos } from "@/lib/idioma-servidor";
import SelectorIdioma from "@/components/Idioma";
import s from "./acceso.module.css";

export function Rayo({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size * 1.15} viewBox="0 0 30 34" aria-hidden="true">
      <path d="M24 2 6 18h9l-9 14 18-17h-9z" fill="none" stroke="var(--gold)" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

export default async function Marca() {
  const { t } = await textos();
  return (
    <section className={s.marca}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14 }}>
        <a href="/" className={s.logo}>
          <Rayo />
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
        <img src={t("/terminal-contexto-es.jpg", "/terminal-contexto-en.jpg")} alt={t("Pantalla de resumen de la terminal TFX con el sesgo macro y los indicadores", "Summary screen of the TFX terminal with the macro bias and the indicators")} />
        <figcaption>{t("Captura real de la terminal TFX", "Actual screenshot of the TFX terminal")}</figcaption>
      </figure>
    </section>
  );
}
