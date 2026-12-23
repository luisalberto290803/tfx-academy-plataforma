import Tema from "@/components/Tema";
import SelectorIdioma from "@/components/Idioma";
import { textos } from "@/lib/idioma-servidor";
import s from "./legal.module.css";

export type Seccion = [titulo: string, texto: string, falta?: string];

const DOCS = [
  ["/terminos", "Términos", "Terms"],
  ["/privacidad", "Privacidad", "Privacy"],
  ["/aviso-de-riesgo", "Aviso de riesgo", "Risk disclosure"],
] as const;

// Página legal. "falta" marca lo que todavía hay que completar con datos reales y revisión de un abogado.
export default async function Documento({ ruta, titulo, fecha, secciones, borrador }: { ruta: string; titulo: string; fecha: string; secciones: Seccion[]; borrador?: boolean }) {
  const { t } = await textos();
  return (
    <>
      <header className={s.cabeza}>
        <div className={s.barra}>
          <a href="/" className={s.logo}>
            <svg width="24" height="28" viewBox="0 0 30 34" aria-hidden="true">
              <path d="M24 2 6 18h9l-9 14 18-17h-9z" fill="none" stroke="var(--gold)" strokeWidth="2" strokeLinejoin="round" />
            </svg>
            TFX Academy
          </a>
          <nav className={s.tabs} aria-label={t("Documentos legales", "Legal documents")}>
            {DOCS.map(([href, es, en]) => (
              <a key={href} href={href} aria-current={href === ruta ? "page" : undefined}>
                {t<string>(es, en)}
              </a>
            ))}
          </nav>
          <SelectorIdioma />
          <Tema />
        </div>
      </header>
      <main className={s.cuerpo}>
        <nav className={s.indice} aria-label={t("En esta página", "On this page")}>
          <span>{t("En esta página", "On this page")}</span>
          {secciones.map(([nombre], i) => (
            <a key={nombre} href={`#s${i + 1}`}>
              {nombre}
            </a>
          ))}
        </nav>
        <article className={s.doc}>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <h1>{titulo}</h1>
            <span className={s.fecha}>{t("Última actualización", "Last updated")}: {fecha}</span>
          </div>
          {secciones.map(([nombre, p, falta], i) => (
            <section key={nombre} id={`s${i + 1}`} className={s.sec}>
              <h2>
                {i + 1}. {nombre}
              </h2>
              <p>
                {p}
                {falta && <span className={s.falta}>{p ? " " : ""}{t("Por completar", "To be completed")}: {falta}</span>}
              </p>
            </section>
          ))}
          {t(null, <p className={s.borrador}>This English version is for reference. The Spanish version is the one that applies.</p>)}
          {borrador && <p className={s.borrador}>{t("Borrador. El texto final lo tiene que revisar un abogado antes de abrir la venta.", "Draft. A lawyer has to review the final text before sales open.")}</p>}
        </article>
      </main>
    </>
  );
}
