import s from "./acceso.module.css";

export function Rayo({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size * 1.15} viewBox="0 0 30 34" aria-hidden="true">
      <path d="M24 2 6 18h9l-9 14 18-17h-9z" fill="none" stroke="var(--gold)" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

export default function Marca() {
  return (
    <section className={s.marca}>
      <a href="/" className={s.logo}>
        <Rayo />
        TFX Academy
      </a>
      <h1 className={s.marcaTitulo}>
        Criterio propio, con contexto y <span style={{ color: "var(--gold)" }}>sin atajos</span>
      </h1>
      <p className={s.marcaTexto}>
        Tu sala: la terminal macro, la academia completa, las ideas de cada semana y la comunidad, con una sola cuenta.
      </p>
      <figure className={s.captura}>
        <img src="/terminal-resumen.jpg" alt="Pantalla de resumen de la terminal TFX con el sesgo macro y los indicadores" />
        <figcaption>Captura real de la terminal TFX</figcaption>
      </figure>
    </section>
  );
}
