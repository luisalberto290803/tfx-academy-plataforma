"use client";

import { useEffect, useRef, useState } from "react";
import { useTextos } from "@/components/Idioma";
import { region, type Idioma } from "@/lib/idioma";
import ListaMaterial from "@/components/sala/ListaMaterial";
import type { MaterialVista } from "@/lib/material-comun";
import { guardarAvance, guardarNota, marcarVista, preguntar, type PreguntaVista } from "../acciones";
import s from "../academia.module.css";

type StreamPlayer = {
  currentTime: number;
  duration: number;
  playbackRate: number;
  paused: boolean;
  play: () => Promise<void> | void;
  addEventListener: (ev: string, fn: () => void) => void;
  removeEventListener: (ev: string, fn: () => void) => void;
};
declare global {
  interface Window {
    Stream?: (el: HTMLIFrameElement) => StreamPlayer;
  }
}

type Props = {
  leccion: { id: number; orden: number; codigo: string; titulo: string; duracion: number; resumen: string | null; momentos: { s: number; t: string }[] };
  total: number;
  src: string;
  poster: string;
  vista: boolean;
  inicio: number;
  siguiente: string | null;
  marca: string;
  nota: string;
  preguntas: PreguntaVista[];
  material: MaterialVista[];
};

const SDK = "https://embed.cloudflarestream.com/embed/sdk.latest.js";
const VELOCIDADES = [1, 1.25, 1.5, 2];
const POSICIONES: [string, string][] = [["6%", "10%"], ["58%", "22%"], ["30%", "56%"], ["62%", "66%"], ["12%", "74%"]];

const reloj = (seg: number) => {
  const h = Math.floor(seg / 3600);
  const m = Math.floor((seg % 3600) / 60);
  const x = Math.floor(seg % 60);
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}` : `${m}:${String(x).padStart(2, "0")}`;
};

const fecha = (iso: string, idioma: Idioma) => new Date(iso).toLocaleDateString(region(idioma), { day: "numeric", month: "short", year: "numeric", timeZone: "America/Mexico_City" });

export default function Reproductor({ leccion, total, src, poster, vista: vistaInicial, inicio, siguiente, marca, nota: notaInicial, preguntas: pregsIniciales, material }: Props) {
  const { t, idioma } = useTextos();
  const iframe = useRef<HTMLIFrameElement>(null);
  const caja = useRef<HTMLDivElement>(null);
  const player = useRef<StreamPlayer | null>(null);
  const ultimoGuardado = useRef(inicio);
  const vistaRef = useRef(vistaInicial);
  const [vista, setVista] = useState(vistaInicial);
  const [velocidad, setVelocidad] = useState(1);
  const [pos, setPos] = useState(0);
  const [tab, setTab] = useState<"resumen" | "notas" | "preguntas" | "material">(leccion.resumen || leccion.momentos.length ? "resumen" : "preguntas");
  const [nota, setNota] = useState(notaInicial);
  const [notaEstado, setNotaEstado] = useState("");
  const [pregs, setPregs] = useState(pregsIniciales);
  const [texto, setTexto] = useState("");
  const [pregEstado, setPregEstado] = useState("");
  const [enviando, setEnviando] = useState(false);

  // La marca de agua con el correo cambia de lugar cada 20 segundos.
  useEffect(() => {
    const t = setInterval(() => setPos((p) => (p + 1) % POSICIONES.length), 20000);
    return () => clearInterval(t);
  }, []);

  // Conecta el reproductor de Stream para guardar el avance y marcar la lección como vista al llegar al 90%.
  useEffect(() => {
    let cancelado = false;
    let quitar = () => {};
    const conectar = () => {
      if (cancelado || !iframe.current || !window.Stream) return;
      const p = window.Stream(iframe.current);
      player.current = p;
      const alAvanzar = () => {
        const t = p.currentTime || 0;
        if (Math.abs(t - ultimoGuardado.current) >= 15) {
          ultimoGuardado.current = t;
          void guardarAvance(leccion.id, t);
        }
        if (!vistaRef.current && leccion.duracion > 0 && t >= leccion.duracion * 0.9) {
          vistaRef.current = true;
          setVista(true);
          void marcarVista(leccion.id, true);
        }
      };
      const alPausar = () => {
        ultimoGuardado.current = p.currentTime || 0;
        void guardarAvance(leccion.id, ultimoGuardado.current);
      };
      p.addEventListener("timeupdate", alAvanzar);
      p.addEventListener("pause", alPausar);
      quitar = () => {
        p.removeEventListener("timeupdate", alAvanzar);
        p.removeEventListener("pause", alPausar);
      };
    };
    if (window.Stream) conectar();
    else {
      let sc = document.querySelector<HTMLScriptElement>(`script[src="${SDK}"]`);
      if (!sc) {
        sc = document.createElement("script");
        sc.src = SDK;
        sc.async = true;
        document.head.appendChild(sc);
      }
      sc.addEventListener("load", conectar);
    }
    return () => {
      cancelado = true;
      quitar();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leccion.id]);

  const cambiarVelocidad = (v: number) => {
    setVelocidad(v);
    if (player.current) player.current.playbackRate = v;
  };

  const irA = (seg: number) => {
    if (!player.current) return;
    player.current.currentTime = seg;
    void player.current.play();
    caja.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const pantallaCompleta = () => {
    const el = caja.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.();
  };

  const alternarVista = async () => {
    const nueva = !vista;
    setVista(nueva);
    vistaRef.current = nueva;
    const ok = await marcarVista(leccion.id, nueva);
    if (!ok) {
      setVista(!nueva);
      vistaRef.current = !nueva;
    }
  };

  const salvarNota = async () => {
    setNotaEstado(t("Guardando…", "Saving…"));
    const ok = await guardarNota(leccion.id, nota);
    setNotaEstado(ok ? t("Guardada", "Saved") : t("No se pudo guardar. Intenta de nuevo.", "We couldn't save that. Try again."));
  };

  const enviarPregunta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (enviando) return;
    setEnviando(true);
    setPregEstado("");
    const r = await preguntar(leccion.id, texto);
    setEnviando(false);
    if (r.ok && r.pregunta) {
      setPregs((p) => [r.pregunta as PreguntaVista, ...p]);
      setTexto("");
      setPregEstado(t("Listo. Te respondemos aquí mismo.", "Done. We'll answer you right here."));
    } else setPregEstado(r.error ?? t("No se pudo enviar.", "We couldn't send it."));
  };

  const [x, y] = POSICIONES[pos];
  const hayResumen = !!leccion.resumen || leccion.momentos.length > 0;

  return (
    <main className={s.principal}>
      <div className={s.video} ref={caja}>
        <iframe
          ref={iframe}
          src={`${src}&poster=${encodeURIComponent(poster)}`}
          title={`${leccion.codigo} · ${leccion.titulo}`}
          allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture"
          loading="eager"
        />
        <span className={s.marcaAgua} style={{ left: x, top: y }} aria-hidden="true">
          {marca}
        </span>
      </div>

      <div className={s.bajoVideo}>
        <div className={s.velocidades} role="group" aria-label={t("Velocidad", "Speed")}>
          {VELOCIDADES.map((v) => (
            <button key={v} type="button" className={`${s.mini} ${v === velocidad ? s.miniOn : ""}`} aria-pressed={v === velocidad} onClick={() => cambiarVelocidad(v)}>
              {v}x
            </button>
          ))}
        </div>
        <span>
          {inicio > 0 ? `${t("Retomas en", "You resume at")} ${reloj(inicio)} · ` : ""}
          <button type="button" className={s.mini} onClick={pantallaCompleta}>
            {t("Pantalla completa", "Full screen")}
          </button>
        </span>
      </div>

      <div className={s.cabezaLec}>
        <div>
          <span className={s.ceja}>
            {t(`Lección ${leccion.orden} de ${total}`, `Lesson ${leccion.orden} of ${total}`)} · {leccion.codigo}
          </span>
          <h1 className={s.h1}>{leccion.titulo}</h1>
        </div>
        <div className={s.botones}>
          <button type="button" className={vista ? s.btnLinea : s.btnOro} onClick={alternarVista} aria-pressed={vista}>
            {vista ? t("Vista ✓", "Watched ✓") : t("Marcar como vista", "Mark as watched")}
          </button>
          {siguiente ? (
            <a className={s.btnLinea} href={siguiente}>
              {t("Siguiente lección", "Next lesson")}
            </a>
          ) : (
            <a className={s.btnLinea} href="/academia/fin">
              {t("Terminar el programa", "Finish the program")}
            </a>
          )}
        </div>
      </div>

      <div className={s.tabs} role="tablist">
        {(
          [
            ["resumen", t("Resumen", "Summary")],
            ["notas", t("Mis notas", "My notes")],
            ["preguntas", `${t("Preguntas", "Questions")}${pregs.length ? ` (${pregs.length})` : ""}`],
            ...(material.length ? ([["material", `Material (${material.length})`]] as const) : []),
          ] as const
        ).map(([k, texto]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={`${s.tab} ${tab === k ? s.tabOn : ""}`} onClick={() => setTab(k)}>
            {texto}
          </button>
        ))}
      </div>

      {tab === "resumen" && (
        <div className={s.panel} role="tabpanel">
          {hayResumen ? (
            <>
              {leccion.resumen &&
                leccion.resumen
                  .split(/\n\s*\n/)
                  .map((par) => par.trim())
                  .filter(Boolean)
                  .map((par, i) => (
                    <p key={i} className={s.parrafo}>
                      {par}
                    </p>
                  ))}
              {leccion.momentos.length > 0 && (
                <>
                  <span className={s.etiqueta}>{t("Momentos de la clase", "Key moments")}</span>
                  {leccion.momentos.map((mo) => (
                    <button key={mo.s} type="button" className={s.momento} onClick={() => irA(mo.s)}>
                      <span>{reloj(mo.s)}</span>
                      {mo.t}
                    </button>
                  ))}
                </>
              )}
            </>
          ) : (
            <p>{t("El resumen de esta clase todavía no está. Mientras, puedes dejar tus notas o preguntar lo que no te quede claro.", "This lesson's summary isn't ready yet. In the meantime, you can leave notes or ask about anything that isn't clear.")}</p>
          )}
        </div>
      )}

      {tab === "notas" && (
        <div className={s.panel} role="tabpanel">
          <label htmlFor="nota" className={s.etiqueta}>
            {t("Tus notas de esta lección", "Your notes for this lesson")}
          </label>
          <textarea
            id="nota"
            className={s.area}
            rows={6}
            value={nota}
            maxLength={10000}
            placeholder={t("Escribe aquí. Solo tú las ves.", "Write here. Only you can see them.")}
            onChange={(e) => {
              setNota(e.target.value);
              setNotaEstado("");
            }}
            onBlur={() => nota !== notaInicial && void salvarNota()}
          />
          <div className={s.fila2}>
            <button type="button" className={s.btnOro} onClick={salvarNota}>
              {t("Guardar notas", "Save notes")}
            </button>
            <span className={s.estadoTxt} role="status">
              {notaEstado}
            </span>
          </div>
        </div>
      )}

      {tab === "material" && (
        <div className={s.panel} role="tabpanel">
          <p>{t("Los archivos de esta clase. Todo el material del programa está en", "The files for this lesson. All of the program's material is in")} <a href="/academia/material" className={s.enlace}>{t("Material de estudio", "Study material")}</a>.</p>
          <ListaMaterial lista={material} />
        </div>
      )}

      {tab === "preguntas" && (
        <div className={s.panel} role="tabpanel">
          <p>{t("Pregunta sobre esta clase. La respuesta queda aquí para todos los que la vean después.", "Ask about this lesson. The answer stays here for everyone who watches it later.")}</p>
          <form className={s.fila2} onSubmit={enviarPregunta}>
            <label htmlFor="preg" className={s.oculto}>
              {t("Tu pregunta", "Your question")}
            </label>
            <input id="preg" className={s.entrada} value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={2000} placeholder={t("Escribe tu pregunta", "Type your question")} />
            <button type="submit" className={s.btnOro} disabled={enviando || texto.trim().length < 3}>
              {enviando ? t("Enviando…", "Sending…") : t("Preguntar", "Ask")}
            </button>
          </form>
          {pregEstado && (
            <span className={s.estadoTxt} role="status">
              {pregEstado}
            </span>
          )}
          {pregs.map((q) => (
            <div key={q.id} className={s.preg}>
              <small>
                {q.mia ? t("Tú", "You") : q.autor} · {fecha(q.creado, idioma)}
              </small>
              <span>{q.pregunta}</span>
              {q.respuesta ? (
                <>
                  <b>{t("Respuesta de TFX", "Answer from TFX")}</b>
                  <span>{q.respuesta}</span>
                </>
              ) : (
                <small>{t("Sin respuesta todavía", "No answer yet")}</small>
              )}
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
