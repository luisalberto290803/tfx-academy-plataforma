import Rayo from "@/components/Rayo";
import { meta, textos } from "@/lib/idioma-servidor";
import SelectorIdioma from "@/components/Idioma";
import { riesgo } from "@/lib/publicaciones";
import type { T } from "@/lib/idioma";
import Tema from "@/components/Tema";
import { cinta, velasDe } from "@/lib/datos-terminal";
import { apertura, cuandoAbre, diaApertura } from "@/lib/apertura";
import Velas from "@/components/Velas";
import Cab from "./_landing/Cab";
import Precios from "./_landing/Precios";
import Preregistro from "./_landing/Preregistro";
import MarketDesk from "./_landing/MarketDesk";
import Metodo from "./_landing/Metodo";
import Resultados from "./_landing/Resultados";
import s from "./_landing/landing.module.css";

export const generateMetadata = () => meta(["TFX Academy · Terminal macro, academia e ideas de trading", "TFX Academy · Macro terminal, academy and trading ideas"], ["Opera con el contexto de la economía: terminal macro, academia completa, ideas de cada semana y comunidad en una sola sala.", "Trade with the context of the economy: macro terminal, full academy, weekly ideas and community, all in one room."]);
export const dynamic = "force-dynamic";

const pilares = (t: T) => [
  [t("Terminal macro", "Macro terminal"), t("Régimen de la economía, próximos datos con escenarios, posicionamiento de los fondos, carry, volatilidad y estacionalidad, actualizados solos cada día.", "Economic regime, upcoming releases with scenarios, fund positioning, carry, volatility and seasonality, updated automatically every day.")],
  [t("Academia", "Academy"), t("El Programa profesional: 30 clases con indicadores macro, FRED, volatilidad, sentimiento, COT, análisis técnico y operativa profesional.", "The Professional Program: 30 lessons on macro indicators, FRED, volatility, sentiment, COT, technical analysis and professional trading practice.")],
  [t("Ideas de trading", "Trading ideas"), t("Reportes diarios y semanales con las ideas que estamos viendo y el porqué detrás de cada una.", "Daily and weekly reports with the ideas we're watching and the reasoning behind each one.")],
  [t("Comunidad", "Community"), t("Un espacio para preguntar, compartir operaciones y seguir el mercado con otros traders de la sala.", "A place to ask questions, share trades and follow the market with other traders in the room.")],
];

// Los mismos grupos del menú de la terminal.
const modulos = (t: T) => [
  [t("Contexto", "Context"), t("En qué régimen está la economía y hacia dónde va", "Which regime the economy is in and where it's heading")],
  [t("Catalizadores", "Catalysts"), t("El próximo dato, con consenso y escenarios", "The next release, with consensus and scenarios")],
  [t("Mercado", "Market"), t("Posicionamiento, carry, volatilidad, sectores", "Positioning, carry, volatility, sectors")],
  [t("Sentimiento", "Sentiment"), t("Si el mercado busca riesgo o refugio", "Whether the market is seeking risk or safety")],
];

const temario = (t: T): [string, number][] => [
  [t("Marco macroeconómico", "Macroeconomic framework"), 15],
  [t("Volatilidad y riesgo", "Volatility and risk"), 6],
  [t("Técnica y ejecución", "Technicals and execution"), 9],
];

const canalesMuestra = (t: T) => [
  ["chat-miembros", t("La conversación de cada día", "The daily conversation")],
  ["resultados", t("Trades ganadores y perdedores", "Winning and losing trades")],
  ["investigacion", t("Lo que cada quien está estudiando", "What each member is studying")],
  ["indicadores-economicos", t("Los datos que mueven el mercado", "The releases that move the market")],
  ["conceptos", t("Dudas y definiciones", "Questions and definitions")],
  ["recursos", t("Material para seguir aprendiendo", "Material to keep learning")],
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
  const [precios, oro] = await Promise.all([cinta(SIMBOLOS), velasDe("XAUUSD")]);
  const [terminal, academia, ideas, comunidad] = pilares(t);
  const { cerrada, fecha, anticipo } = apertura();
  const antes = cerrada && anticipo ? diaApertura(anticipo, idioma) : null;
  const dia = cerrada && fecha ? diaApertura(fecha, idioma) : null;
  return (
    <div className={s.pagina}>
      <header className={s.cabeza}>
        <div className={s.barra}>
          <a href="/" className={s.logo}>
            <Rayo ancho={24} />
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
        <div className={s.heroTxt}>
          <span className={s.aviso}>{cerrada ? cuandoAbre(fecha, idioma) : t("Criterio propio, con contexto y sin atajos", "Your own judgment, with context and no shortcuts")}</span>
          <h1 className={s.h1}>
            {t("Opera con el", "Trade with the")} <span style={{ color: "var(--gold)" }}>{t("contexto", "context")}</span> <span className={s.gris}>{t("de la economía", "of the economy")}</span>
          </h1>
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
            {(["noche", "dia"] as const).map((k) => (
              <img key={k} className={`de-${k}`} src={`/estilo/terminal-${t("es", "en")}-${k}.webp`} width={1440} height={900} loading="lazy" alt={t("Sección Contexto de la terminal TFX, con el sesgo macro y la escala del régimen", "Context section of the TFX terminal, with the macro bias and the regime scale")} />
            ))}
          </div>
          <figcaption>{t("La terminal TFX, sección Contexto", "The TFX terminal, Context section")}</figcaption>
        </figure>
      </section>

      <section id="sala" className={s.banda}>
        <div className={s.dentro}>
          <Cab tema={t("La sala", "The room")} sub={t("Lo que incluye", "What's included")} tipo={t("Terminal, academia, ideas y comunidad", "Terminal, academy, ideas and community")} />
          <h2 className={s.h2}>
            {t("Todo para operar,", "Everything you need to trade,")} <span style={{ color: "var(--gold)" }}>{t("un solo acceso", "one login")}</span>
          </h2>
          <div className={s.pilares}>
            <div className={`${s.pilar} ${s.pilarT}`}>
              <div className={s.pilarTxt}>
                <h3>{terminal[0]}</h3>
                <p>{terminal[1]}</p>
                <dl className={s.filas}>
                  {modulos(t).map(([a, b]) => (
                    <div key={a}>
                      <dt>{a}</dt>
                      <dd>{b}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className={s.pilarImg}>
                {["noche", "dia"].map((k) => (
                  <img key={k} className={`de-${k}`} src={`/estilo/cot-${k}.webp`} width={1500} height={1223} loading="lazy" alt={t("Posición de los fondos en el euro contra el precio, en la sección Posicionamiento de la terminal TFX", "Fund positioning in the euro against price, in the Positioning section of the TFX terminal")} />
                ))}
              </div>
            </div>
            <div className={`${s.pilar} ${s.pilarAc}`}>
              <h3>{academia[0]}</h3>
              <p>{academia[1]}</p>
              <ol className={s.temario}>
                {temario(t).map(([nombre, n]) => (
                  <li key={nombre}>
                    <span>
                      <b>{nombre}</b>
                      {t(`${n} clases`, `${n} lessons`)}
                    </span>
                    <span className={s.clases} aria-hidden="true">
                      {Array.from({ length: n }, (_, i) => (
                        <i key={i} />
                      ))}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
            <div className={`${s.pilar} ${s.pilarId}`}>
              <h3>{ideas[0]}</h3>
              <p>{ideas[1]}</p>
              <div className={s.pilarPie}>
                {oro.length > 5 && (
                  <span className={s.velasCab}>
                    <b>XAUUSD</b> {t("Oro, velas diarias", "Gold, daily candles")}
                  </span>
                )}
                <Velas filas={oro} idioma={idioma} nivel alt={t("Velas diarias del oro (XAUUSD) de las últimas semanas, con el último cierre marcado", "Daily candles for gold (XAUUSD) in recent weeks, with the last close marked")} />
              </div>
            </div>
            <div className={`${s.pilar} ${s.pilarCo}`}>
              <div className={s.pilarTxt}>
                <h3>{comunidad[0]}</h3>
                <p>{comunidad[1]}</p>
              </div>
              <ul className={s.canales}>
                {canalesMuestra(t).map(([c, d]) => (
                  <li key={c}>
                    <b># {c}</b>
                    {d}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <MarketDesk cerrada={cerrada} dia={dia} />
      <Metodo />
      <Resultados />

      <section id="mentoria" className={s.dentro}>
        <Cab tema={t("Mentoría", "Mentoring")} sub={t("1 a 1", "1-on-1")} tipo={t("Solo por aplicación", "By application only")} />
        <div className={s.mentoria}>
        <div className={s.mentoriaTxt}>
          <h2 className={s.h2}>
            {t("Tres meses sobre tu", "Three months focused on your")} <span style={{ color: "var(--gold)" }}>{t("operativa", "trading")}</span>
          </h2>
          <p>
            {t("Para quien quiere ir más rápido que con las clases grabadas. Sesiones individuales, revisión de tus operaciones y un plan para presentar pruebas de fondeo. Incluye la sala durante todo el programa.", "For anyone who wants to move faster than with recorded lessons. Individual sessions, a review of your trades and a plan for taking prop firm challenges. Includes the room for the whole program.")}
          </p>
        </div>
        <div className={s.mentoriaCaja}>
          <small>{t("Cupo limitado", "Limited spots")}</small>
          <b>{t("Primero una llamada de diagnóstico", "First, an assessment call")}</b>
          <p>{t("Revisamos dónde estás y qué quieres lograr. Si el programa es para ti, en la llamada te explicamos cómo funciona y la inversión.", "We look at where you are and what you want to achieve. If the program is right for you, we explain how it works and what it costs on the call.")}</p>
          <a className={s.cta} style={{ textAlign: "center" }} href="/mentoria">
            {t("Aplicar y agendar llamada", "Apply and schedule a call")}
          </a>
        </div>
        </div>
      </section>

      {cerrada ? (
        <section id="preregistro" className={s.horizonte}>
          <div className={s.dentro}>
          <Cab tema={t("Preregistro", "Pre-registration")} sub={t("La sala", "The room")} tipo={t("Sin pago ni tarjeta", "No payment or card")} />
          <div className={s.pre}>
            <div className={s.preTxt}>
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
          </div>
        </section>
      ) : (
        <section id="precios" className={s.banda}>
          <div className={s.dentro}>
            <Cab tema={t("Precios", "Pricing")} sub={t("La sala", "The room")} tipo={t("Mensual o anual", "Monthly or annual")} />
            <h2 className={s.h2}>
              {t("Elige cómo", "Choose how to")} <span style={{ color: "var(--gold)" }}>{t("entrar", "join")}</span>
            </h2>
            <Precios />
          </div>
        </section>
      )}

      <section id="faq" className={s.faq}>
        <Cab tema={t("Preguntas", "FAQ")} sub={t("Antes de entrar", "Before you join")} tipo={t("La sala y la mentoría", "The room and mentoring")} />
        {[...(cerrada ? faqPreregistro(t, dia, antes) : []), ...faq(t)].map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </section>

      <footer className={s.pie}>
        <div className={s.pieIn}>
          <p className={s.lema}>
            {t("Aprende a", "Learn to")} <span style={{ color: "var(--gold)" }}>{t("ver más allá", "see beyond")}</span> {t("del gráfico", "the chart")}
          </p>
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
