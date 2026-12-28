import { meta, textos } from "@/lib/idioma-servidor";
import SelectorIdioma from "@/components/Idioma";
import { riesgo } from "@/lib/publicaciones";
import type { T } from "@/lib/idioma";
import Tema from "@/components/Tema";
import { cinta } from "@/lib/datos-terminal";
import { apertura, cuandoAbre, diaApertura } from "@/lib/apertura";
import Precios from "./_landing/Precios";
import Preregistro from "./_landing/Preregistro";
import MarketDesk from "./_landing/MarketDesk";
import Metodo from "./_landing/Metodo";
import Resultados from "./_landing/Resultados";
import s from "./_landing/landing.module.css";

export const generateMetadata = () => meta(["TFX Academy · Terminal macro, academia e ideas de trading", "TFX Academy · Macro terminal, academy and trading ideas"], ["Opera con el contexto de la economía: terminal macro, academia completa, ideas de cada semana y comunidad en una sola sala.", "Trade with the context of the economy: macro terminal, full academy, weekly ideas and community, all in one room."]);
export const dynamic = "force-dynamic";

const pilares = (t: T) => [
  ["01", t("Terminal macro", "Macro terminal"), t("Régimen de la economía, próximos datos con escenarios, posicionamiento de los fondos, carry, volatilidad y estacionalidad, actualizados solos cada día.", "Economic regime, upcoming releases with scenarios, fund positioning, carry, volatility and seasonality, updated automatically every day.")],
  ["02", t("Academia", "Academy"), t("El Programa profesional: 30 clases con indicadores macro, FRED, volatilidad, sentimiento, COT, análisis técnico y operativa profesional.", "The Professional Program: 30 lessons on macro indicators, FRED, volatility, sentiment, COT, technical analysis and professional trading practice.")],
  ["03", t("Ideas de trading", "Trading ideas"), t("Reportes diarios y semanales con las ideas que estamos viendo y el porqué detrás de cada una.", "Daily and weekly reports with the ideas we're watching and the reasoning behind each one.")],
  ["04", t("Comunidad", "Community"), t("Un espacio para preguntar, compartir operaciones y seguir el mercado con otros traders de la sala.", "A place to ask questions, share trades and follow the market with other traders in the room.")],
];

const faq = (t: T) => [
  [t("¿Necesito experiencia previa?", "Do I need previous experience?"), t("No. La academia arranca desde lo básico y la terminal abre con un resumen del día en lenguaje claro para quien está aprendiendo a leer el contexto.", "No. The academy starts with the basics, and the terminal opens with a plain-language summary of the day for people who are still learning to read the context.")],
  [t("¿Cómo cancelo?", "How do I cancel?"), t("Desde tu cuenta, en cualquier momento. Mantienes el acceso hasta que termina el periodo que ya pagaste.", "From your account, at any time. You keep access until the end of the period you already paid for.")],
  [t("¿La terminal me dice qué operar?", "Does the terminal tell me what to trade?"), t("No. Te muestra el contexto y lo que suele pasar según la historia. Las decisiones son tuyas.", "No. It shows you the context and what has tended to happen historically. The decisions are yours.")],
  [t("¿Cuánto cuesta la mentoría?", "How much does mentoring cost?"), t("Depende de tu punto de partida. Primero aplicas y agendamos una llamada de diagnóstico; si el programa es para ti, ahí te damos la propuesta.", "It depends on where you're starting from. You apply first and we schedule an assessment call; if the program is right for you, we give you the proposal there.")],
  [t("¿Qué es TFX Market Desk?", "What is TFX Market Desk?"), t("Es el programa en vivo de La sala. De lunes a viernes preparamos el mercado, revisamos ideas y explicamos el porqué de cada decisión. No damos señales. Está incluido en tu membresía, sin costo adicional.", "It's the room's live program. Monday to Friday we prepare for the market, review ideas and explain the reasoning behind every decision. We don't give signals. It's included in your membership at no extra cost.")],
  [t("¿Qué diferencia hay entre la sala y la mentoría?", "What's the difference between the room and mentoring?"), t("La sala es el acceso a la terminal, la academia, las ideas y la comunidad. La mentoría suma tres meses de trabajo individual sobre tu operativa.", "The room gives you access to the terminal, the academy, the ideas and the community. Mentoring adds three months of one-on-one work on your trading.")],
];

const SIMBOLOS = ["EURUSD", "GBPUSD", "USDJPY", "AUDUSD", "USDCAD", "USDCHF", "XAUUSD", "SPX500", "NAS100", "WTI"];

// Con la sala en preregistro, estas dos van primero.
const faqPreregistro = (t: T, dia: string | null, antes: string | null) => [
  [t("¿Cuándo puedo entrar a la sala?", "When can I join the room?"), antes && dia ? t(`Si te preregistras, el ${antes}. Ese día te mandamos por correo tu enlace para elegir tu plan y entrar. Para los demás, la sala abre el ${dia}.`, `If you pre-register, on ${antes}. That day we'll email you your link to choose your plan and join. For everyone else, the room opens on ${dia}.`) : dia ? t(`La sala abre el ${dia}. Preregístrate y ese día te mandamos por correo el enlace para elegir tu plan y entrar.`, `The room opens on ${dia}. Pre-register and that day we'll email you the link to choose your plan and join.`) : t("La sala abre pronto. Preregístrate y te mandamos por correo el enlace para elegir tu plan y entrar.", "The room opens soon. Pre-register and we'll email you the link to choose your plan and join.")],
  [t("Ya soy miembro, ¿cambia algo?", "I'm already a member. Does anything change?"), t("No. Entra con tu correo y tu contraseña como siempre. También puedes renovar o cambiar tu tarjeta desde tu cuenta.", "No. Sign in with your email and password as usual. You can also renew or change your card from your account.")],
];

export default async function Landing() {
  const { t, idioma } = await textos();
  const precios = await cinta(SIMBOLOS);
  const { cerrada, fecha, anticipo } = apertura();
  const antes = cerrada && anticipo ? diaApertura(anticipo, idioma) : null;
  const dia = cerrada && fecha ? diaApertura(fecha, idioma) : null;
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
          <nav className={s.nav} aria-label={t("Principal", "Main")}>
            <a href="#sala">{t("La sala", "The room")}</a>
            <a href="#metodo">{t("Método", "Method")}</a>
            <a href="#resultados">{t("Resultados", "Results")}</a>
            <a href="#mentoria">{t("Mentoría", "Mentoring")}</a>
            {cerrada ? <a href="#preregistro">{t("Preregistro", "Pre-register")}</a> : <a href="#precios">{t("Precios", "Pricing")}</a>}
            <a href="#faq">{t("Preguntas", "FAQ")}</a>
          </nav>
          <div className={s.botones}>
            <a className={s.entrar} href="/acceso">
              {t("Entrar", "Sign in")}
            </a>
            <a className={s.unirme} href={cerrada ? "#preregistro" : "#precios"}>
              {cerrada ? t("Preregistrarme", "Pre-register") : t("Unirme a la sala", "Join the room")}
            </a>
            <SelectorIdioma />
            <Tema />
          </div>
        </div>
        {precios.length > 0 && (
          <div className={s.cinta} aria-label={t("Último cierre diario", "Last daily close")}>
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
          <span className={s.ceja}>{cerrada ? cuandoAbre(fecha, idioma) : t("Criterio propio, con contexto y sin atajos", "Your own judgment, with context and no shortcuts")}</span>
          <h1 className={s.h1}>
            {t("Opera con el", "Trade with the")} <span style={{ color: "var(--gold)" }}>{t("contexto", "context")}</span> {t("de la economía", "of the economy")}
          </h1>
          <span className={s.raya} />
          <p className={s.lead}>
            {t("Siete años estudiando el mercado, puestos en una sola plataforma: la terminal macro, la academia completa y la comunidad donde se comparten las ideas de cada semana.", "Seven years of studying the market, brought together in one platform: the macro terminal, the full academy and the community where each week's ideas are shared.")}
          </p>
          <div className={s.ctas}>
            <a className={s.cta} href={cerrada ? "#preregistro" : "#precios"}>
              {cerrada ? t("Preregistrarme a la sala", "Pre-register for the room") : t("Entrar a la sala · desde $2,000 al mes", "Join the room · from $2,000 MXN a month")}
            </a>
            <a className={s.cta2} href="/mentoria">
              {t("Quiero mentoría 1 a 1", "I want 1-on-1 mentoring")}
            </a>
          </div>
        </div>
        <figure className={s.figura}>
          <div className={s.marcoImg}>
            <img src={t("/terminal-contexto-es.jpg", "/terminal-contexto-en.jpg")} alt={t("Pantalla Resumen de la terminal TFX con el sesgo macro, indicadores líderes, inflación, empleo y Fed", "Summary screen of the TFX terminal with the macro bias, leading indicators, inflation, employment and the Fed")} />
          </div>
          <figcaption>{t("Captura real de la terminal TFX, pantalla Resumen", "Actual screenshot of the TFX terminal, Summary screen")}</figcaption>
        </figure>
      </section>

      <section id="sala" className={s.banda}>
        <div className={s.dentro}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <span className={s.ceja}>{t("La sala", "The room")}</span>
            <h2 className={s.h2}>
              {t("Todo para operar,", "Everything you need to trade,")} <span style={{ color: "var(--gold)" }}>{t("un solo acceso", "one login")}</span>
            </h2>
          </div>
          <div className={s.pilares}>
            {pilares(t).map(([n, nombre, d]) => (
              <div key={n} className={s.pilar}>
                <span>{n}</span>
                <h3>{nombre}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <MarketDesk cerrada={cerrada} dia={dia} />
      <Metodo />
      <Resultados />

      <section id="mentoria" className={s.mentoria}>
        <div className={s.mentoriaTxt}>
          <span className={s.ceja}>{t("Mentoría 1 a 1", "1-on-1 mentoring")}</span>
          <h2 className={s.h2}>
            {t("Tres meses sobre tu", "Three months focused on your")} <span style={{ color: "var(--gold)" }}>{t("operativa", "trading")}</span>
          </h2>
          <p>
            {t("Para quien quiere ir más rápido que con las clases grabadas. Sesiones individuales, revisión de tus operaciones y un plan para presentar pruebas de fondeo. Incluye la sala durante todo el programa.", "For anyone who wants to move faster than with recorded lessons. Individual sessions, a review of your trades and a plan for taking prop firm challenges. Includes the room for the whole program.")}
          </p>
        </div>
        <div className={s.mentoriaCaja}>
          <small>{t("Solo por aplicación · cupo limitado", "By application only · limited spots")}</small>
          <b>{t("Primero una llamada de diagnóstico", "First, an assessment call")}</b>
          <p>{t("Revisamos dónde estás y qué quieres lograr. Si el programa es para ti, en la llamada te explicamos cómo funciona y la inversión.", "We look at where you are and what you want to achieve. If the program is right for you, we explain how it works and what it costs on the call.")}</p>
          <a className={s.cta} style={{ textAlign: "center" }} href="/mentoria">
            {t("Aplicar y agendar llamada", "Apply and schedule a call")}
          </a>
        </div>
      </section>

      {cerrada ? (
        <section id="preregistro" className={s.banda}>
          <div className={`${s.dentro} ${s.pre}`} style={{ flexDirection: "row" }}>
            <div className={s.preTxt}>
              <span className={s.ceja}>{t("Preregistro", "Pre-registration")}</span>
              <h2 className={s.h2}>
                {dia ? t("La sala abre", "The room opens") : t("La sala abre muy", "The room opens very")} <span style={{ color: "var(--gold)" }}>{dia ? t(`el ${dia}`, `on ${dia}`) : t("pronto", "soon")}</span>
              </h2>
              <p>
                {antes
                  ? t(`Por ahora nadie nuevo puede entrar. Si te preregistras, entras un poco antes que los demás: el ${antes}. Ese día te mandamos tu enlace por correo.`, `Nobody new can join for now. If you pre-register, you get in a little before everyone else: on ${antes}. That day we'll email you your link.`)
                  : t("Por ahora nadie nuevo puede entrar. Deja tu correo y te mandamos el enlace en cuanto se abra la puerta.", "Nobody new can join for now. Leave your email and we'll send you the link as soon as the doors open.")}
              </p>
              <p>{t("Al abrir, la sala cuesta $2,000 MXN al mes con el plan anual o $2,400 MXN mes a mes. Incluye la terminal, la academia, las ideas, la comunidad y TFX Market Desk en vivo.", "When it opens, the room costs $2,000 MXN a month on the annual plan or $2,400 MXN month to month. It includes the terminal, the academy, the ideas, the community and TFX Market Desk live.")}</p>
              <p>
                {t("¿Ya eres miembro?", "Already a member?")} <a href="/acceso">{t("Entra a tu sala", "Enter your room")}</a>
              </p>
            </div>
            <Preregistro dia={dia} antes={antes} />
          </div>
        </section>
      ) : (
        <section id="precios" className={s.banda}>
          <div className={s.dentro} style={{ gap: 32 }}>
            <h2 className={s.h2}>
              {t("Elige cómo", "Choose how to")} <span style={{ color: "var(--gold)" }}>{t("entrar", "join")}</span>
            </h2>
            <Precios />
          </div>
        </section>
      )}

      <section id="faq" className={s.faq}>
        <h2 className={s.h2} style={{ marginBottom: 16 }}>
          {t("Preguntas", "FAQ")}
        </h2>
        {[...(cerrada ? faqPreregistro(t, dia, antes) : []), ...faq(t)].map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </section>

      <footer className={s.pie}>
        <div className={s.pieIn}>
          <span>
            {riesgo(idioma)}
          </span>
          <nav aria-label={t("Legales", "Legal")}>
            <a href="/terminos">{t("Términos", "Terms")}</a>
            <a href="/privacidad">{t("Aviso de privacidad", "Privacy notice")}</a>
            <a href="/aviso-de-riesgo">{t("Aviso de riesgo", "Risk disclosure")}</a>
          </nav>
          <span>© 2026 TFX Academy</span>
        </div>
      </footer>
    </div>
  );
}
