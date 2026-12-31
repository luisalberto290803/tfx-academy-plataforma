import type { CSSProperties } from "react";
import { textos } from "@/lib/idioma-servidor";
import type { T } from "@/lib/idioma";
import Cab from "./Cab";
import s from "./landing.module.css";

// Secciones "El método" y "Curva de aprendizaje", con el temario 2026-2027 de Gustavo.

const pasos = (t: T) => [
  {
    n: "1",
    objeto: "banco",
    modulo: t("Módulo 1 · 15 clases", "Module 1 · 15 lessons"),
    verbo: t("Leer la economía", "Read the economy"),
    titulo: t("Marco macroeconómico", "Macroeconomic framework"),
    texto: t("Crecimiento, inflación, empleo, tasas y bancos centrales de las principales economías. Con eso armas una hipótesis de inversión: hacia dónde y por qué.", "Growth, inflation, employment, rates and central banks across the major economies. With that you build an investment hypothesis: which direction, and why."),
    objetivo: t("Evaluar, identificar y crear", "Evaluate, identify and create"),
    aprendes: t("Comprensión, análisis y exploración", "Understanding, analysis and exploration"),
  },
  {
    n: "2",
    objeto: "lupa",
    modulo: t("Módulo 2 · 6 clases", "Module 2 · 6 lessons"),
    verbo: t("Medir el mercado", "Measure the market"),
    titulo: t("Régimen de volatilidad y riesgo", "Volatility and risk regime"),
    texto: t("Volatilidad DoR y ATRP, sentimiento risk on y risk off, divisas refugio y el reporte COT. Sabes cuándo el mercado da eficiencia y cuándo pide pausa.", "DoR and ATRP volatility, risk-on and risk-off sentiment, safe-haven currencies and the COT report. You know when the market is efficient and when it calls for a pause."),
    objetivo: t("Diagnóstico, contexto y adaptación", "Diagnosis, context and adaptation"),
    aprendes: t("Interpretación, criterio y posicionamiento", "Interpretation, judgment and positioning"),
  },
  {
    n: "3",
    objeto: "velasOro",
    modulo: t("Módulo 3 · 9 clases", "Module 3 · 9 lessons"),
    verbo: t("Ejecutar con estructura", "Execute with structure"),
    titulo: t("Fundación técnica y ejecución", "Technical foundation and execution"),
    texto: t("Estructura de mercado, niveles relevantes, acción del precio y modelos de entrada con timing, siempre alineados al contexto que ya leíste.", "Market structure, relevant levels, price action and entry models with timing, always aligned with the context you've already read."),
    objetivo: t("Estructura, implementación y ejecución", "Structure, implementation and execution"),
    aprendes: t("Dominio, validación y eficiencia", "Mastery, validation and efficiency"),
  },
];

const curva = (t: T): [string, [string, string, string][]][] => [
  [
    t("Marco macroeconómico", "Macroeconomic framework"),
    [
      ["1", t("Evaluación", "Evaluation"), t("Evalúas el crecimiento de las economías del G7 y construyes una hipótesis direccional, larga o corta, con datos fundamentales.", "You evaluate growth in the G7 economies and build a directional hypothesis, long or short, from fundamental data.")],
      ["2", t("Identificación", "Identification"), t("Reconoces la narrativa activa del mercado y lo que buscan la política monetaria y la fiscal.", "You recognize the market's active narrative and what monetary and fiscal policy are aiming for.")],
      ["3", t("Creación", "Creation"), t("Armas escenarios completos con catalizadores, fundamentos, lógica de ejecución y plan de salida.", "You build complete scenarios with catalysts, fundamentals, execution logic and an exit plan.")],
    ],
  ],
  [
    t("Volatilidad y riesgo", "Volatility and risk"),
    [
      ["4", t("Diagnóstico", "Diagnosis"), t("Distingues cuándo la volatilidad se expande o se contrae y cómo cambia el comportamiento de los participantes.", "You can tell when volatility is expanding or contracting, and how participants' behavior changes.")],
      ["5", t("Contexto", "Context"), t("Entiendes cómo se refleja el sentimiento global en cada instrumento y cómo pesa en tus decisiones.", "You understand how global sentiment shows up in each instrument and how it weighs on your decisions.")],
      ["6", t("Adaptación", "Adaptation"), t("Ajustas tu operativa al régimen actual y reconoces cuándo el mercado pide pausa o precisión.", "You adjust your trading to the current regime and recognize when the market calls for a pause or for precision.")],
    ],
  ],
  [
    t("Técnica y ejecución", "Technicals and execution"),
    [
      ["7", t("Estructura", "Structure"), t("Lees la estructura del mercado y la acción del precio en varias temporalidades.", "You read market structure and price action across several timeframes.")],
      ["8", t("Implementación", "Implementation"), t("Usas herramientas técnicas profesionales y marcas los niveles que le importan al mercado.", "You use professional technical tools and mark the levels that matter to the market.")],
      ["9", t("Ejecución", "Execution"), t("Entras con modelos de alta probabilidad y buen timing, en los bloques de tiempo donde hay volatilidad.", "You enter with high-probability models and good timing, in the time blocks where there is volatility.")],
    ],
  ],
];

export default async function Metodo() {
  const { t } = await textos();
  return (
    <>
      <section id="metodo" className={s.seccion}>
        <div className={s.dentro}>
          <Cab tema={t("El método", "The method")} sub={t("Programa profesional", "Professional Program")} tipo={t("30 clases", "30 lessons")} />
          <div className={s.cabSec}>
            <h2 className={s.h2}>
              {t("Tres pasos, siempre en el", "Three steps, always in the")} <span style={{ color: "var(--gold)" }}>{t("mismo orden", "same order")}</span>
            </h2>
            <p className={s.intro}>{t("El programa sigue el proceso de un trader profesional: primero lees la economía, luego mides cómo se está moviendo el mercado y al final ejecutas con una estructura clara.", "The program follows a professional trader's process: first you read the economy, then you measure how the market is moving, and finally you execute with a clear structure.")}</p>
          </div>
          <div className={s.pasos}>
            {pasos(t).map((p) => (
              <article key={p.n} className={s.paso}>
                <div className={`${s.objeto} ${s[p.objeto]}`} aria-hidden="true" />
                <div className={s.pasoTit}>
                  <h3>
                    {p.n}&ensp;{p.verbo}
                  </h3>
                  <b>{p.titulo}</b>
                  <span>{p.modulo}</span>
                </div>
                <p>{p.texto}</p>
                <dl className={s.pasoPie}>
                  <dt>{t("Objetivo", "Goal")}</dt>
                  <dd>{p.objetivo}</dd>
                  <dt>{t("Aprendes", "You learn")}</dt>
                  <dd>{p.aprendes}</dd>
                </dl>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="curva" className={s.seccion}>
        <div className={s.dentro}>
          <div className={s.cabSec}>
            <h2 className={s.h2}>
              {t("Lo que vas a", "What you'll")} <span style={{ color: "var(--gold)" }}>{t("poder hacer", "be able to do")}</span> <span className={s.gris}>{t("al terminar", "by the end")}</span>
            </h2>
            <p className={s.intro}>{t("Nueve objetivos, uno detrás de otro. Cada uno se apoya en el anterior, igual que el orden de las 30 clases.", "Nine goals, one after another. Each one builds on the last, just like the order of the 30 lessons.")}</p>
          </div>
          <div className={s.curva}>
            {curva(t).map(([pilar, items], m) => (
              <div key={pilar} className={s.curvaCol}>
                <div className={s.escalera} aria-hidden="true">
                  {items.map(([n]) => (
                    <i key={n} className={n === "9" ? s.cima : undefined} style={{ "--n": n } as CSSProperties}>
                      {n}
                    </i>
                  ))}
                </div>
                <h3>{pilar}</h3>
                <span className={s.curvaMod}>{t(`Módulo ${m + 1}`, `Module ${m + 1}`)}</span>
                <ol start={m * 3 + 1}>
                  {items.map(([n, nombre, d]) => (
                    <li key={n}>
                      <span aria-hidden="true">{n}</span>
                      <div>
                        <b>{nombre}</b>
                        <p>{d}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
