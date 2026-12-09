import Tema from "@/components/Tema";
import s from "./legal.module.css";

export type Seccion = [titulo: string, texto: string, falta?: string];

const DOCS = [
  ["/terminos", "Términos"],
  ["/privacidad", "Privacidad"],
  ["/aviso-de-riesgo", "Aviso de riesgo"],
] as const;

// Página legal. "falta" marca lo que todavía hay que completar con datos reales y revisión de un abogado.
export default function Documento({ ruta, titulo, fecha, secciones, borrador }: { ruta: string; titulo: string; fecha: string; secciones: Seccion[]; borrador?: boolean }) {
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
          <nav className={s.tabs} aria-label="Documentos legales">
            {DOCS.map(([href, t]) => (
              <a key={href} href={href} aria-current={href === ruta ? "page" : undefined}>
                {t}
              </a>
            ))}
          </nav>
          <Tema />
        </div>
      </header>
      <main className={s.cuerpo}>
        <nav className={s.indice} aria-label="En esta página">
          <span>En esta página</span>
          {secciones.map(([t], i) => (
            <a key={t} href={`#s${i + 1}`}>
              {t}
            </a>
          ))}
        </nav>
        <article className={s.doc}>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <h1>{titulo}</h1>
            <span className={s.fecha}>Última actualización: {fecha}</span>
          </div>
          {secciones.map(([t, p, falta], i) => (
            <section key={t} id={`s${i + 1}`} className={s.sec}>
              <h2>
                {i + 1}. {t}
              </h2>
              <p>
                {p}
                {falta && <span className={s.falta}>{p ? " " : ""}Por completar: {falta}</span>}
              </p>
            </section>
          ))}
          {borrador && <p className={s.borrador}>Borrador. El texto final lo tiene que revisar un abogado antes de abrir la venta.</p>}
        </article>
      </main>
    </>
  );
}
