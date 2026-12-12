import s from "./landing.module.css";

// Secciones "El método" y "Curva de aprendizaje", con el temario 2026-2027 de Gustavo.

const PASOS = [
  {
    n: "01",
    modulo: "Módulo 1 · 15 clases",
    verbo: "Leer la economía",
    titulo: "Marco macroeconómico",
    texto: "Crecimiento, inflación, empleo, tasas y bancos centrales de las principales economías. Con eso armas una hipótesis de inversión: hacia dónde y por qué.",
    objetivo: "Evaluar, identificar y crear",
    aprendes: "Comprensión, análisis y exploración",
  },
  {
    n: "02",
    modulo: "Módulo 2 · 6 clases",
    verbo: "Medir el mercado",
    titulo: "Régimen de volatilidad y riesgo",
    texto: "Volatilidad DoR y ATRP, sentimiento risk on y risk off, divisas refugio y el reporte COT. Sabes cuándo el mercado da eficiencia y cuándo pide pausa.",
    objetivo: "Diagnóstico, contexto y adaptación",
    aprendes: "Interpretación, criterio y posicionamiento",
  },
  {
    n: "03",
    modulo: "Módulo 3 · 9 clases",
    verbo: "Ejecutar con estructura",
    titulo: "Fundación técnica y ejecución",
    texto: "Estructura de mercado, niveles relevantes, acción del precio y modelos de entrada con timing, siempre alineados al contexto que ya leíste.",
    objetivo: "Estructura, implementación y ejecución",
    aprendes: "Dominio, validación y eficiencia",
  },
];

const CURVA: [string, [string, string, string][]][] = [
  [
    "Marco macroeconómico",
    [
      ["1", "Evaluación", "Evalúas el crecimiento de las economías del G7 y construyes una hipótesis direccional, larga o corta, con datos fundamentales."],
      ["2", "Identificación", "Reconoces la narrativa activa del mercado y lo que buscan la política monetaria y la fiscal."],
      ["3", "Creación", "Armas escenarios completos con catalizadores, fundamentos, lógica de ejecución y plan de salida."],
    ],
  ],
  [
    "Volatilidad y riesgo",
    [
      ["4", "Diagnóstico", "Distingues cuándo la volatilidad se expande o se contrae y cómo cambia el comportamiento de los participantes."],
      ["5", "Contexto", "Entiendes cómo se refleja el sentimiento global en cada instrumento y cómo pesa en tus decisiones."],
      ["6", "Adaptación", "Ajustas tu operativa al régimen actual y reconoces cuándo el mercado pide pausa o precisión."],
    ],
  ],
  [
    "Técnica y ejecución",
    [
      ["7", "Estructura", "Lees la estructura del mercado y la acción del precio en varias temporalidades."],
      ["8", "Implementación", "Usas herramientas técnicas profesionales y marcas los niveles que le importan al mercado."],
      ["9", "Ejecución", "Entras con modelos de alta probabilidad y buen timing, en los bloques de tiempo donde hay volatilidad."],
    ],
  ],
];

export default function Metodo() {
  return (
    <>
      <section id="metodo" className={s.seccion}>
        <div className={s.dentro}>
          <div className={s.cabSec}>
            <span className={s.ceja}>El método</span>
            <h2 className={s.h2}>
              Tres pasos, siempre en el <span style={{ color: "var(--gold)" }}>mismo orden</span>
            </h2>
            <p className={s.intro}>El programa sigue el proceso de un trader profesional: primero lees la economía, luego mides cómo se está moviendo el mercado y al final ejecutas con una estructura clara.</p>
          </div>
          <div className={s.pasos}>
            {PASOS.map((p) => (
              <article key={p.n} className={s.paso}>
                <div className={s.pasoCab}>
                  <span className={s.pasoN}>{p.n}</span>
                  <span className={s.pasoMod}>{p.modulo}</span>
                </div>
                <div className={s.pasoTit}>
                  <span>{p.verbo}</span>
                  <h3>{p.titulo}</h3>
                </div>
                <p>{p.texto}</p>
                <dl className={s.pasoPie}>
                  <dt>Objetivo</dt>
                  <dd>{p.objetivo}</dd>
                  <dt>Aprendes</dt>
                  <dd>{p.aprendes}</dd>
                </dl>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="curva" className={s.banda}>
        <div className={s.dentro}>
          <div className={s.cabSec}>
            <span className={s.ceja}>Curva de aprendizaje</span>
            <h2 className={s.h2}>
              Lo que vas a <span style={{ color: "var(--gold)" }}>poder hacer</span> al terminar
            </h2>
            <p className={s.intro}>Nueve objetivos, uno detrás de otro. Cada uno se apoya en el anterior, igual que el orden de las 30 clases.</p>
          </div>
          <div className={s.curva}>
            {CURVA.map(([pilar, items]) => (
              <div key={pilar} className={s.curvaCol}>
                <span className={s.curvaPilar}>{pilar}</span>
                {items.map(([n, t, d]) => (
                  <div key={n} className={s.objetivo}>
                    <div>
                      <span>{n}</span>
                      <b>{t}</b>
                    </div>
                    <p>{d}</p>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
