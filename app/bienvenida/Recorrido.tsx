"use client";

import { useState } from "react";
import { useTextos } from "@/components/Idioma";
import SelectorIdioma from "@/components/Idioma";
import type { T } from "@/lib/idioma";
import Tema from "@/components/Tema";
import { supabaseNavegador } from "@/lib/supabase/client";
import { cursos, nombreRuta, preguntas, rutaDe, rutas, type Respuestas } from "@/lib/rutas";
import s from "./bienvenida.module.css";


// Paradas del recorrido sobre la captura de la terminal (posiciones en % de la imagen).
const paradas = (t: T) => [
  { t: t("El sesgo de la economía", "The economy's bias"), d: t("Aquí ves en qué régimen está la economía de EE. UU. y hacia dónde se mueve. Es lo primero que conviene revisar antes de pensar en una operación.", "Here you see which regime the US economy is in and where it's heading. It's the first thing to check before thinking about a trade."), x: "18.1%", y: "33%", w: "44.9%", h: "64.8%" },
  { t: t("El próximo dato fuerte", "The next big release"), d: t("La cuenta regresiva te avisa cuándo sale el siguiente dato que mueve el mercado. En Catalizador ves el consenso y los escenarios.", "The countdown tells you when the next market-moving release comes out. In Catalyst you can see the consensus and the scenarios."), x: "18.1%", y: "0.9%", w: "15%", h: "5%" },
  { t: t("Los indicadores por bloque", "The indicators by block"), d: t("Líderes, inflación, empleo y Fed, cada uno con su lectura: expansión, contracción o neutral. Así entiendes por qué el sesgo está donde está.", "Leading, inflation, employment and Fed, each with its own reading: expansion, contraction or neutral. That's how you understand why the bias is where it is."), x: "63.1%", y: "33%", w: "36.1%", h: "64.8%" },
];

const etapas = (t: T) => t(["Bienvenida", "Diagnóstico", "Tu ruta", "Terminal", "Avisos", "Listo"], ["Welcome", "Assessment", "Your path", "Terminal", "Notices", "Done"]);
const tareas = (t: T) =>
  t(
    ["Abrir la terminal y leer la pantalla Hoy", "Seguir un dato en vivo en Catalizador", "Ver la primera lección del Programa profesional", "Leer la idea de la semana cuando se publique"],
    ["Open the terminal and read the Today screen", "Follow a live release in Catalyst", "Watch the first lesson of the Professional Program", "Read the idea of the week when it's published"],
  );

type Props = { nombre: string; previas: Respuestas; avisosPrevios: Record<string, boolean> };

export default function Recorrido({ nombre, previas, avisosPrevios }: Props) {
  const { t, idioma } = useTextos();
  const ETAPAS = etapas(t);
  const PARADAS = paradas(t);
  const CURSOS = cursos(idioma);
  const [paso, setPaso] = useState(0); // 0 bienvenida, 1-4 preguntas, 5 ruta, 6 terminal, 7 avisos, 8 listo
  const [parada, setParada] = useState(0);
  const [r, setR] = useState<Respuestas>(previas);
  const [av, setAv] = useState<Record<string, boolean>>(avisosPrevios);
  const [falla, setFalla] = useState("");

  const ruta = rutaDe(r);
  const R = rutas(idioma)[ruta];
  const etapa = paso === 0 ? 0 : paso <= 4 ? 1 : paso === 5 ? 2 : paso === 6 ? 3 : paso === 7 ? 4 : 5;

  const guardar = async (extra: Record<string, unknown>) => {
    const { error } = await supabaseNavegador().auth.updateUser({ data: { onboarding: { respuestas: r, ruta, ...extra }, avisos: av } });
    if (error) {
      setFalla(t("No pudimos guardar tus respuestas. Revisa tu conexión e intenta de nuevo.", "We couldn't save your answers. Check your connection and try again."));
      return false;
    }
    try {
      localStorage.setItem("tfx-mon-nivel", JSON.stringify(R.nivel)); // la terminal abre en Simple o Pro según tu ruta
    } catch {}
    return true;
  };

  const omitir = async () => {
    await supabaseNavegador().auth.updateUser({ data: { onboarding: { omitido: true } } });
    window.location.href = "/inicio";
  };

  const terminar = async () => {
    setFalla("");
    if (await guardar({ completado: new Date().toISOString() })) setPaso(8);
  };

  const q = preguntas(idioma)[paso - 1];
  const sel = q ? r[q.k] : undefined;
  const elegido = (v: string) => (q?.multi ? ((sel as string[] | undefined) ?? []).includes(v) : sel === v);
  const respondida = q ? (q.multi ? ((sel as string[] | undefined) ?? []).length > 0 : Boolean(sel)) : true;
  const elegir = (v: string) => {
    if (!q) return;
    if (q.multi) {
      const actual = (r[q.k] as string[] | undefined) ?? [];
      setR({ ...r, [q.k]: actual.includes(v) ? actual.filter((x) => x !== v) : [...actual, v] });
    } else setR({ ...r, [q.k]: v });
  };

  return (
    <div className={s.pagina}>
      <header>
        <div className={s.barra}>
          <span className={s.logo}>
            <svg width="24" height="28" viewBox="0 0 30 34" aria-hidden="true">
              <path d="M24 2 6 18h9l-9 14 18-17h-9z" fill="none" stroke="var(--gold)" strokeWidth="2" strokeLinejoin="round" />
            </svg>
            TFX Academy
          </span>
          <ol className={s.etapas} aria-label={t("Pasos de la bienvenida", "Welcome steps")}>
            {ETAPAS.map((e, i) => (
              <li key={e} className={i === etapa ? s.actual : i < etapa ? s.hecha : ""} aria-current={i === etapa ? "step" : undefined}>
                <span aria-hidden="true">{i < etapa ? "✓" : i + 1}</span>
                {e}
              </li>
            ))}
          </ol>
          <SelectorIdioma />
          <Tema />
        </div>
        <div className={s.progreso} aria-hidden="true">
          <i style={{ width: `${Math.round((etapa / (ETAPAS.length - 1)) * 100)}%` }} />
        </div>
      </header>

      <main className={s.cuerpo} aria-live="polite">
        {paso === 0 && (
          <section className={s.dos}>
            <div className={s.col}>
              <span className={s.ceja}>{t("Ya estás dentro de la sala", "You're in the room")}</span>
              <h1 className={s.h1}>
                {t("Bienvenido", "Welcome")}{nombre ? ", " : t(" a la ", " to the ")}
                <span style={{ color: "var(--gold)" }}>{nombre || t("sala", "room")}</span>
              </h1>
              <p className={s.texto}>{t("En unos minutos armamos tu ruta y te enseñamos a leer la terminal. Son cuatro preguntas rápidas y listo.", "In a few minutes we'll build your path and show you how to read the terminal. Four quick questions and you're set.")}</p>
              <div className={s.fila}>
                <button type="button" className={s.boton} onClick={() => setPaso(1)}>
                  {t("Empezar", "Start")}
                </button>
                <span style={{ color: "var(--muted)" }}>{t("Toma unos 5 minutos", "Takes about 5 minutes")}</span>
              </div>
              <button type="button" className={s.saltar} onClick={omitir} style={{ alignSelf: "flex-start" }}>
                {t("Ahora no, llévame a mi inicio", "Not now, take me to my home")}
              </button>
            </div>
            <figure className={s.captura}>
              <img src={t("/terminal-contexto-es.jpg", "/terminal-contexto-en.jpg")} alt={t("Pantalla Resumen de la terminal TFX", "Summary screen of the TFX terminal")} />
            </figure>
          </section>
        )}

        {q && (
          <section className={s.pregunta} key={q.k}>
            <span className={s.ceja}>{t(`Pregunta ${paso} de 4`, `Question ${paso} of 4`)}</span>
            <h1 className={s.h2}>{q.t}</h1>
            <p className={s.texto} style={{ fontSize: 17 }}>
              {q.a}
            </p>
            <div className={s.opciones} role="group" aria-label={q.t}>
              {q.o.map(([v, texto]) => (
                <button key={v} type="button" aria-pressed={elegido(v)} onClick={() => elegir(v)}>
                  {texto}
                  <i aria-hidden="true" />
                </button>
              ))}
            </div>
            <div className={s.entre}>
              <button type="button" className={s.boton2} onClick={() => setPaso(paso - 1)}>
                {t("Atrás", "Back")}
              </button>
              <button type="button" className={s.boton} disabled={!respondida} onClick={() => setPaso(paso + 1)}>
                {t("Continuar", "Continue")}
              </button>
            </div>
          </section>
        )}

        {paso === 5 && (
          <section className={s.ruta}>
            <div style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 720 }}>
              <span className={s.ceja}>{t("Tu ruta quedó lista", "Your path is ready")}</span>
              <h1 className={s.h1}>
                {t(<>Ruta <span style={{ color: "var(--gold)" }}>{nombreRuta(ruta)}</span></>, <><span style={{ color: "var(--gold)" }}>{nombreRuta(ruta, "en")}</span> path</>)}
              </h1>
              <p className={s.texto}>{R.porque}</p>
            </div>
            <ol className={s.cursos}>
              {R.cursos.map((id, i) => (
                <li key={id}>
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  <span>
                    <b>{CURSOS[id][0]}</b>
                    <small>{CURSOS[id][1]} {CURSOS[id][1] === 1 ? t("lección", "lesson") : t("lecciones", "lessons")}</small>
                  </span>
                  <span>{i === 0 ? t("Empiezas aquí", "You start here") : t("Después", "Later")}</span>
                </li>
              ))}
            </ol>
            <div className={s.entre} style={{ flexWrap: "wrap", alignItems: "center" }}>
              <span className={s.modo}>{R.modo}</span>
              <div className={s.fila}>
                <button type="button" className={s.boton2} onClick={() => setPaso(4)}>
                  {t("Atrás", "Back")}
                </button>
                <button type="button" className={s.boton} onClick={() => setPaso(6)}>
                  {t("Conocer la terminal", "Meet the terminal")}
                </button>
              </div>
            </div>
          </section>
        )}

        {paso === 6 && (
          <section className={s.tour}>
            <div className={s.tourImg}>
              <img src={t("/terminal-contexto-es.jpg", "/terminal-contexto-en.jpg")} alt={t("Pantalla Resumen de la terminal TFX", "Summary screen of the TFX terminal")} />
              <div className={s.foco} aria-hidden="true" style={{ left: PARADAS[parada].x, top: PARADAS[parada].y, width: PARADAS[parada].w, height: PARADAS[parada].h }} />
            </div>
            <div className={s.tourTxt}>
              <span className={s.ceja}>{t("La terminal", "The terminal")} · {parada + 1} {t("de", "of")} 3</span>
              <h2 className={s.h2}>{PARADAS[parada].t}</h2>
              <p>{PARADAS[parada].d}</p>
              <div className={s.fila}>
                <button type="button" className={s.boton2} onClick={() => (parada > 0 ? setParada(parada - 1) : setPaso(5))}>
                  {t("Atrás", "Back")}
                </button>
                <button type="button" className={s.boton} onClick={() => (parada < 2 ? setParada(parada + 1) : setPaso(7))}>
                  {parada < 2 ? t("Siguiente", "Next") : t("Continuar", "Continue")}
                </button>
              </div>
            </div>
          </section>
        )}

        {paso === 7 && (
          <section className={s.pregunta}>
            <span className={s.ceja}>{t("Avisos", "Notices")}</span>
            <h1 className={s.h2}>{t("Que no se te pase nada", "Don't miss a thing")}</h1>
            <div className={s.caja}>
              {(
                [
                  ["ideas", t("Correo con ideas nuevas y datos importantes", "Email with new ideas and important releases")],
                  ["semanal", t("Resumen semanal de la idea de la semana", "Weekly recap of the idea of the week")],
                  ["vivo", t("Correo cuando empieza una sesión en vivo", "Email when a live session starts")],
                  ["comunidad", t("Correo con los avisos del equipo en la comunidad", "Email with the team's notices in the community")],
                ] as const
              ).map(([k, texto]) => (
                <button key={k} type="button" role="switch" aria-checked={Boolean(av[k])} className={s.switch} onClick={() => setAv({ ...av, [k]: !av[k] })}>
                  {texto}
                  <span className={s.pista} aria-hidden="true">
                    <i />
                  </span>
                </button>
              ))}
            </div>
            {falla && <span className={s.error} role="alert">{falla}</span>}
            <div className={s.entre}>
              <button type="button" className={s.boton2} onClick={() => setPaso(6)}>
                {t("Atrás", "Back")}
              </button>
              <button type="button" className={s.boton} onClick={terminar}>
                {t("Terminar", "Finish")}
              </button>
            </div>
          </section>
        )}

        {paso === 8 && (
          <section className={s.pregunta}>
            <h1 className={s.h1}>
              {t("Todo", "All")} <span style={{ color: "var(--gold)" }}>{t("listo", "set")}</span>
            </h1>
            <p className={s.texto}>{t(`Tu ruta ${nombreRuta(ruta)} ya quedó guardada en tu cuenta. Para tus primeros días:`, `Your ${nombreRuta(ruta, "en")} path is saved in your account. For your first few days:`)}</p>
            <ul className={s.tareas}>
              {tareas(t).map((x) => (
                <li key={x}>
                  <i aria-hidden="true" />
                  {x}
                </li>
              ))}
            </ul>
            <div className={s.fila}>
              <a className={s.boton} href="/terminal">
                {t("Abrir la terminal", "Open the terminal")}
              </a>
              <a className={s.boton2} href="/inicio" style={{ textDecoration: "none" }}>
                {t("Ir a mi inicio", "Go to my home")}
              </a>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
