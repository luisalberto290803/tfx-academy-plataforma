"use client";

import { useState } from "react";
import Tema from "@/components/Tema";
import { supabaseNavegador } from "@/lib/supabase/client";
import { CURSOS, RUTAS, rutaDe, type Respuestas } from "@/lib/rutas";
import s from "./bienvenida.module.css";

const PREGUNTAS: { k: keyof Respuestas; t: string; a: string; multi?: boolean; o: [string, string][] }[] = [
  { k: "exp", t: "¿Cuánto tiempo llevas operando?", a: "Para saber desde dónde arrancas.", o: [["nunca", "Nunca he operado"], ["menos1", "Menos de 1 año"], ["1a3", "De 1 a 3 años"], ["mas3", "Más de 3 años"]] },
  { k: "meta", t: "¿Qué buscas en la sala?", a: "Elige la que más se acerque.", o: [["cero", "Aprender desde cero"], ["consistencia", "Ser consistente"], ["fondeo", "Pasar una prueba de fondeo"], ["macro", "Operar con análisis macro"]] },
  { k: "inst", t: "¿Qué operas o quieres operar?", a: "Puedes elegir varias.", multi: true, o: [["divisas", "Divisas"], ["oro", "Oro"], ["indices", "Índices"], ["cripto", "Cripto"]] },
  { k: "tiempo", t: "¿Cuánto tiempo tienes a la semana?", a: "Con esto calculamos tu ritmo.", o: [["menos3", "Menos de 3 horas"], ["3a7", "De 3 a 7 horas"], ["mas7", "Más de 7 horas"], ["nose", "Todavía no sé"]] },
];

// Paradas del recorrido sobre la captura de la terminal (posiciones en % de la imagen).
const PARADAS = [
  { t: "El sesgo de la economía", d: "Aquí ves en qué régimen está la economía de EE. UU. y hacia dónde se mueve. Es lo primero que conviene revisar antes de pensar en una operación.", x: "1.4%", y: "37.8%", w: "53.2%", h: "61%" },
  { t: "El próximo dato fuerte", d: "La cuenta regresiva te avisa cuándo sale el siguiente dato que mueve el mercado. En Catalizador ves el consenso y los escenarios.", x: "68.5%", y: "2.2%", w: "18.4%", h: "5.8%" },
  { t: "Los indicadores por bloque", d: "Líderes, inflación, empleo y Fed, cada uno con su lectura: expansión, contracción o neutral. Así entiendes por qué el sesgo está donde está.", x: "55.8%", y: "37.8%", w: "42.8%", h: "61%" },
];

const ETAPAS = ["Bienvenida", "Diagnóstico", "Tu ruta", "Terminal", "Avisos", "Listo"];
const TAREAS = ["Abrir la terminal y leer la pantalla Hoy", "Seguir un dato en vivo en Catalizador", "Ver la primera lección del Programa profesional", "Leer la idea de la semana cuando se publique"];

type Props = { nombre: string; previas: Respuestas; avisosPrevios: Record<string, boolean> };

export default function Recorrido({ nombre, previas, avisosPrevios }: Props) {
  const [paso, setPaso] = useState(0); // 0 bienvenida, 1-4 preguntas, 5 ruta, 6 terminal, 7 avisos, 8 listo
  const [parada, setParada] = useState(0);
  const [r, setR] = useState<Respuestas>(previas);
  const [av, setAv] = useState<Record<string, boolean>>(avisosPrevios);
  const [falla, setFalla] = useState("");

  const ruta = rutaDe(r);
  const R = RUTAS[ruta];
  const etapa = paso === 0 ? 0 : paso <= 4 ? 1 : paso === 5 ? 2 : paso === 6 ? 3 : paso === 7 ? 4 : 5;

  const guardar = async (extra: Record<string, unknown>) => {
    const { error } = await supabaseNavegador().auth.updateUser({ data: { onboarding: { respuestas: r, ruta, ...extra }, avisos: av } });
    if (error) {
      setFalla("No pudimos guardar tus respuestas. Revisa tu conexión e intenta de nuevo.");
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

  const q = PREGUNTAS[paso - 1];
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
          <ol className={s.etapas} aria-label="Pasos de la bienvenida">
            {ETAPAS.map((t, i) => (
              <li key={t} className={i === etapa ? s.actual : i < etapa ? s.hecha : ""} aria-current={i === etapa ? "step" : undefined}>
                <span aria-hidden="true">{i < etapa ? "✓" : i + 1}</span>
                {t}
              </li>
            ))}
          </ol>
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
              <span className={s.ceja}>Ya estás dentro de la sala</span>
              <h1 className={s.h1}>
                Bienvenido{nombre ? ", " : " a la "}
                <span style={{ color: "var(--gold)" }}>{nombre || "sala"}</span>
              </h1>
              <p className={s.texto}>En unos minutos armamos tu ruta y te enseñamos a leer la terminal. Son cuatro preguntas rápidas y listo.</p>
              <div className={s.fila}>
                <button type="button" className={s.boton} onClick={() => setPaso(1)}>
                  Empezar
                </button>
                <span style={{ color: "var(--muted)" }}>Toma unos 5 minutos</span>
              </div>
              <button type="button" className={s.saltar} onClick={omitir} style={{ alignSelf: "flex-start" }}>
                Ahora no, llévame a mi inicio
              </button>
            </div>
            <figure className={s.captura}>
              <img src="/terminal-resumen.jpg" alt="Pantalla Resumen de la terminal TFX" />
            </figure>
          </section>
        )}

        {q && (
          <section className={s.pregunta} key={q.k}>
            <span className={s.ceja}>Pregunta {paso} de 4</span>
            <h1 className={s.h2}>{q.t}</h1>
            <p className={s.texto} style={{ fontSize: 17 }}>
              {q.a}
            </p>
            <div className={s.opciones} role="group" aria-label={q.t}>
              {q.o.map(([v, t]) => (
                <button key={v} type="button" aria-pressed={elegido(v)} onClick={() => elegir(v)}>
                  {t}
                  <i aria-hidden="true" />
                </button>
              ))}
            </div>
            <div className={s.entre}>
              <button type="button" className={s.boton2} onClick={() => setPaso(paso - 1)}>
                Atrás
              </button>
              <button type="button" className={s.boton} disabled={!respondida} onClick={() => setPaso(paso + 1)}>
                Continuar
              </button>
            </div>
          </section>
        )}

        {paso === 5 && (
          <section className={s.ruta}>
            <div style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 720 }}>
              <span className={s.ceja}>Tu ruta quedó lista</span>
              <h1 className={s.h1}>
                Ruta <span style={{ color: "var(--gold)" }}>{ruta}</span>
              </h1>
              <p className={s.texto}>{R.porque}</p>
            </div>
            <ol className={s.cursos}>
              {R.cursos.map((id, i) => (
                <li key={id}>
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  <span>
                    <b>{CURSOS[id][0]}</b>
                    <small>{CURSOS[id][1]} {CURSOS[id][1] === 1 ? "lección" : "lecciones"}</small>
                  </span>
                  <span>{i === 0 ? "Empiezas aquí" : "Después"}</span>
                </li>
              ))}
            </ol>
            <div className={s.entre} style={{ flexWrap: "wrap", alignItems: "center" }}>
              <span className={s.modo}>{R.modo}</span>
              <div className={s.fila}>
                <button type="button" className={s.boton2} onClick={() => setPaso(4)}>
                  Atrás
                </button>
                <button type="button" className={s.boton} onClick={() => setPaso(6)}>
                  Conocer la terminal
                </button>
              </div>
            </div>
          </section>
        )}

        {paso === 6 && (
          <section className={s.tour}>
            <div className={s.tourImg}>
              <img src="/terminal-resumen.jpg" alt="Pantalla Resumen de la terminal TFX" />
              <div className={s.foco} aria-hidden="true" style={{ left: PARADAS[parada].x, top: PARADAS[parada].y, width: PARADAS[parada].w, height: PARADAS[parada].h }} />
            </div>
            <div className={s.tourTxt}>
              <span className={s.ceja}>La terminal · {parada + 1} de 3</span>
              <h2 className={s.h2}>{PARADAS[parada].t}</h2>
              <p>{PARADAS[parada].d}</p>
              <div className={s.fila}>
                <button type="button" className={s.boton2} onClick={() => (parada > 0 ? setParada(parada - 1) : setPaso(5))}>
                  Atrás
                </button>
                <button type="button" className={s.boton} onClick={() => (parada < 2 ? setParada(parada + 1) : setPaso(7))}>
                  {parada < 2 ? "Siguiente" : "Continuar"}
                </button>
              </div>
            </div>
          </section>
        )}

        {paso === 7 && (
          <section className={s.pregunta}>
            <span className={s.ceja}>Avisos</span>
            <h1 className={s.h2}>Que no se te pase nada</h1>
            <div className={s.caja}>
              {(
                [
                  ["ideas", "Correo con ideas nuevas y datos importantes"],
                  ["semanal", "Resumen semanal de la idea de la semana"],
                  ["vivo", "Correo cuando empieza una sesión en vivo"],
                  ["comunidad", "Correo con los avisos del equipo en la comunidad"],
                ] as const
              ).map(([k, t]) => (
                <button key={k} type="button" role="switch" aria-checked={Boolean(av[k])} className={s.switch} onClick={() => setAv({ ...av, [k]: !av[k] })}>
                  {t}
                  <span className={s.pista} aria-hidden="true">
                    <i />
                  </span>
                </button>
              ))}
            </div>
            {falla && <span className={s.error} role="alert">{falla}</span>}
            <div className={s.entre}>
              <button type="button" className={s.boton2} onClick={() => setPaso(6)}>
                Atrás
              </button>
              <button type="button" className={s.boton} onClick={terminar}>
                Terminar
              </button>
            </div>
          </section>
        )}

        {paso === 8 && (
          <section className={s.pregunta}>
            <h1 className={s.h1}>
              Todo <span style={{ color: "var(--gold)" }}>listo</span>
            </h1>
            <p className={s.texto}>Tu ruta {ruta} ya quedó guardada en tu cuenta. Para tus primeros días:</p>
            <ul className={s.tareas}>
              {TAREAS.map((t) => (
                <li key={t}>
                  <i aria-hidden="true" />
                  {t}
                </li>
              ))}
            </ul>
            <div className={s.fila}>
              <a className={s.boton} href="/terminal">
                Abrir la terminal
              </a>
              <a className={s.boton2} href="/inicio" style={{ textDecoration: "none" }}>
                Ir a mi inicio
              </a>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
