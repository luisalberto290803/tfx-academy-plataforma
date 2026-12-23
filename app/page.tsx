import type { Metadata } from "next";
import Tema from "@/components/Tema";
import { cinta } from "@/lib/datos-terminal";
import Precios from "./_landing/Precios";
import MarketDesk from "./_landing/MarketDesk";
import Metodo from "./_landing/Metodo";
import Resultados from "./_landing/Resultados";
import s from "./_landing/landing.module.css";

export const metadata: Metadata = {
  title: "TFX Academy · Terminal macro, academia e ideas de trading",
  description: "Opera con el contexto de la economía: terminal macro, academia completa, ideas de cada semana y comunidad en una sola sala.",
};
export const dynamic = "force-dynamic";

const PILARES = [
  ["01", "Terminal macro", "Régimen de la economía, próximos datos con escenarios, posicionamiento de los fondos, carry, volatilidad y estacionalidad, actualizados solos cada día."],
  ["02", "Academia", "El Programa profesional: 30 clases con indicadores macro, FRED, volatilidad, sentimiento, COT, análisis técnico y operativa profesional."],
  ["03", "Ideas de trading", "Reportes diarios y semanales con las ideas que estamos viendo y el porqué detrás de cada una."],
  ["04", "Comunidad", "Un espacio para preguntar, compartir operaciones y seguir el mercado con otros traders de la sala."],
];

const FAQ = [
  ["¿Necesito experiencia previa?", "No. La academia arranca desde lo básico y la terminal tiene un modo simple para quien está aprendiendo a leer el contexto."],
  ["¿Cómo cancelo?", "Desde tu cuenta, en cualquier momento. Mantienes el acceso hasta que termina el periodo que ya pagaste."],
  ["¿La terminal me dice qué operar?", "No. Te muestra el contexto y lo que suele pasar según la historia. Las decisiones son tuyas."],
  ["¿Cuánto cuesta la mentoría?", "Depende de tu punto de partida. Primero aplicas y agendamos una llamada de diagnóstico; si el programa es para ti, ahí te damos la propuesta."],
  ["¿Qué es TFX Market Desk?", "Es el programa en vivo de La sala. De lunes a viernes preparamos el mercado, revisamos ideas y explicamos el porqué de cada decisión. No damos señales. Está incluido en tu membresía, sin costo adicional."],
  ["¿Qué diferencia hay entre la sala y la mentoría?", "La sala es el acceso a la terminal, la academia, las ideas y la comunidad. La mentoría suma tres meses de trabajo individual sobre tu operativa."],
];

const SIMBOLOS = ["EURUSD", "GBPUSD", "USDJPY", "AUDUSD", "USDCAD", "USDCHF", "XAUUSD", "SPX500", "NAS100", "WTI"];

export default async function Landing() {
  const precios = await cinta(SIMBOLOS);
  return (
    <div className={s.pagina}>
      <div className={s.piso} aria-hidden="true" />
      <div className={s.halo} aria-hidden="true" />

      <header className={s.cabeza}>
        <div className={s.barra}>
          <a href="/" className={s.logo}>
            <svg width="30" height="34" viewBox="0 0 30 34" aria-hidden="true">
              <path d="M24 2 6 18h9l-9 14 18-17h-9z" fill="none" stroke="var(--gold)" strokeWidth="2" strokeLinejoin="round" />
            </svg>
            TFX Academy
          </a>
          <nav className={s.nav} aria-label="Principal">
            <a href="#sala">La sala</a>
            <a href="#metodo">Método</a>
            <a href="#resultados">Resultados</a>
            <a href="#mentoria">Mentoría</a>
            <a href="#precios">Precios</a>
            <a href="#faq">Preguntas</a>
          </nav>
          <div className={s.botones}>
            <a className={s.entrar} href="/acceso">
              Entrar
            </a>
            <a className={s.unirme} href="#precios">
              Unirme a la sala
            </a>
            <Tema />
          </div>
        </div>
        {precios.length > 0 && (
          <div className={s.cinta} aria-label="Último cierre diario">
            <div className={s.cintaIn}>
              {[...precios, ...precios].map((p, i) => (
                <span key={i} aria-hidden={i >= precios.length}>
                  <b>{p.simbolo}</b>
                  {p.precio}
                  <span className={p.cambio >= 0 ? s.sube : s.baja}>
                    {p.cambio >= 0 ? "▲" : "▼"} {Math.abs(p.cambio).toFixed(2)}%
                  </span>
                </span>
              ))}
            </div>
          </div>
        )}
      </header>

      <section id="inicio" className={s.hero}>
        <div className={s.agua} aria-hidden="true">
          Macro
        </div>
        <div className={s.heroTxt}>
          <span className={s.ceja}>Criterio propio, con contexto y sin atajos</span>
          <h1 className={s.h1}>
            Opera con el <span style={{ color: "var(--gold)" }}>contexto</span> de la economía
          </h1>
          <span className={s.raya} />
          <p className={s.lead}>
            Siete años estudiando el mercado, puestos en una sola plataforma: la terminal macro, la academia completa y la comunidad donde se comparten las ideas de cada semana.
          </p>
          <div className={s.ctas}>
            <a className={s.cta} href="#precios">
              Entrar a la sala · desde $2,000 al mes
            </a>
            <a className={s.cta2} href="/mentoria">
              Quiero mentoría 1 a 1
            </a>
          </div>
        </div>
        <figure className={s.figura}>
          <div className={s.marcoImg}>
            <img src="/terminal-resumen.jpg" alt="Pantalla Resumen de la terminal TFX con el sesgo macro, indicadores líderes, inflación, empleo y Fed" />
          </div>
          <figcaption>Captura real de la terminal TFX, pantalla Resumen</figcaption>
        </figure>
      </section>

      <section id="sala" className={s.banda}>
        <div className={s.dentro}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <span className={s.ceja}>La sala</span>
            <h2 className={s.h2}>
              Todo para operar, <span style={{ color: "var(--gold)" }}>un solo acceso</span>
            </h2>
          </div>
          <div className={s.pilares}>
            {PILARES.map(([n, t, d]) => (
              <div key={n} className={s.pilar}>
                <span>{n}</span>
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <MarketDesk />
      <Metodo />
      <Resultados />

      <section id="mentoria" className={s.mentoria}>
        <div className={s.mentoriaTxt}>
          <span className={s.ceja}>Mentoría 1 a 1</span>
          <h2 className={s.h2}>
            Tres meses sobre tu <span style={{ color: "var(--gold)" }}>operativa</span>
          </h2>
          <p>
            Para quien quiere ir más rápido que con las clases grabadas. Sesiones individuales, revisión de tus operaciones y un plan para presentar pruebas de fondeo. Incluye la sala durante todo el programa.
          </p>
        </div>
        <div className={s.mentoriaCaja}>
          <small>Solo por aplicación · cupo limitado</small>
          <b>Primero una llamada de diagnóstico</b>
          <p>Revisamos dónde estás y qué quieres lograr. Si el programa es para ti, en la llamada te explicamos cómo funciona y la inversión.</p>
          <a className={s.cta} style={{ textAlign: "center" }} href="/mentoria">
            Aplicar y agendar llamada
          </a>
        </div>
      </section>

      <section id="precios" className={s.banda}>
        <div className={s.dentro} style={{ gap: 32 }}>
          <h2 className={s.h2}>
            Elige cómo <span style={{ color: "var(--gold)" }}>entrar</span>
          </h2>
          <Precios />
        </div>
      </section>

      <section id="faq" className={s.faq}>
        <h2 className={s.h2} style={{ marginBottom: 16 }}>
          Preguntas
        </h2>
        {FAQ.map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </section>

      <footer className={s.pie}>
        <div className={s.pieIn}>
          <span>
            El trading de divisas, materias primas e índices con CFDs implica alto riesgo y puede causar la pérdida de todo o parte del capital. Los resultados pasados no garantizan resultados futuros. Contenido educativo, no asesoría de inversión personalizada.
          </span>
          <nav aria-label="Legales">
            <a href="/terminos">Términos</a>
            <a href="/privacidad">Aviso de privacidad</a>
            <a href="/aviso-de-riesgo">Aviso de riesgo</a>
          </nav>
          <span>© 2026 TFX Academy</span>
        </div>
      </footer>
    </div>
  );
}
