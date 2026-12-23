"use client";

import { useState } from "react";
import { useTextos } from "@/components/Idioma";
import { region } from "@/lib/idioma";
import { ZONA, type Analisis, type ClaveHabito, type Grupo, type Operacion } from "@/lib/bitacora/analisis";
import { comparacion, dinero, duracion, etiquetaHabito, hora, nombreRegla, porciento, textoHabito, veredicto } from "@/lib/bitacora/textos";
import Calendario from "./Calendario";
import { Curva } from "./Graficas";
import Lectura from "./Lectura";
import s from "./bitacora.module.css";

type Vista = "resumen" | "habitos" | "operaciones";
type Filtro = { tipo: "todas" } | { tipo: "habito"; clave: ClaveHabito } | { tipo: "dia"; dia: string };
const POR_PAGINA = 12;
// En pantallas angostas la lista queda arriba y el detalle abajo: al elegir, la página baja sola.
const irA = (id: string, angosta = false) => requestAnimationFrame(() => {
  if (!angosta || matchMedia("(max-width: 1080px)").matches) document.getElementById(id)?.scrollIntoView({ block: angosta ? "start" : "nearest" });
});
const diaLocal = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: ZONA });

function Estado({ mal }: { mal: boolean }) {
  const { t } = useTextos();
  return (
    <span className={`${s.estado} ${mal ? s.estadoMal : s.estadoBien}`}>
      <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        {mal ? <path d="M12 5v9M12 19h.01" /> : <path d="m5 13 4 4L19 7" />}
      </svg>
      {mal ? t("Revisar", "Review") : t("Bien", "Good")}
    </span>
  );
}

export default function Tablero({ a, ops, ia }: { a: Analisis; ops: Operacion[]; ia: boolean }) {
  const { t } = useTextos();
  const [vista, setVista] = useState<Vista>("resumen");
  const [clave, setClave] = useState<ClaveHabito | null>(a.reglas[0]?.clave ?? null);
  const [filtro, setFiltro] = useState<Filtro>({ tipo: "todas" });
  const pestanas: [Vista, string][] = [["resumen", t("Resumen", "Overview")], ["habitos", t("Hábitos", "Habits")], ["operaciones", t("Operaciones", "Trades")]];
  const verHabito = (k: ClaveHabito) => { setClave(k); setVista("habitos"); irA("pestanas-bitacora"); irA("detalle-habito", true); };
  const verOperaciones = (f: Filtro) => { setFiltro(f); setVista("operaciones"); irA("pestanas-bitacora"); };

  return (
    <>
      <div id="pestanas-bitacora" className={s.pestanas} role="tablist" aria-label={t("Secciones de la bitácora", "Journal sections")}
        onKeyDown={(e) => {
          const paso = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
          if (!paso) return;
          const k = (pestanas.findIndex(([v]) => v === vista) + paso + pestanas.length) % pestanas.length;
          setVista(pestanas[k][0]);
          document.getElementById(`pestana-${pestanas[k][0]}`)?.focus();
        }}>
        {pestanas.map(([v, nombre]) => (
          <button key={v} id={`pestana-${v}`} type="button" role="tab" aria-selected={v === vista} aria-controls="vista-bitacora" tabIndex={v === vista ? 0 : -1}
            onClick={() => { setVista(v); if (v === "operaciones") setFiltro({ tipo: "todas" }); }}>
            {nombre}
          </button>
        ))}
      </div>
      <div id="vista-bitacora" role="tabpanel" aria-labelledby={`pestana-${vista}`} className={s.vista}>
        {vista === "resumen" && <Resumen a={a} ia={ia} verHabito={verHabito} verDia={(dia) => verOperaciones({ tipo: "dia", dia })} />}
        {vista === "habitos" && <Habitos a={a} clave={clave} elegir={(k) => { setClave(k); irA("detalle-habito", true); }} verTodas={(k) => verOperaciones({ tipo: "habito", clave: k })} />}
        {vista === "operaciones" && <Operaciones key={JSON.stringify(filtro)} a={a} ops={ops} filtro={filtro} filtrar={setFiltro} />}
      </div>
    </>
  );
}

function Resumen({ a, ia, verHabito, verDia }: { a: Analisis; ia: boolean; verHabito: (k: ClaveHabito) => void; verDia: (d: string) => void }) {
  const { t, idioma } = useTextos();
  const v = veredicto(a, idioma);
  const cifras: [string, string][] = [
    [t("Ganas", "You win"), t(`${Math.round(a.acierto * 10)} de cada 10`, `${Math.round(a.acierto * 10)} out of 10`)],
    [t("Por cada $1 que pierdes", "For every $1 you lose"), a.factor === null ? t("Sin pérdidas", "No losses") : t(`ganas $${a.factor.toFixed(2)}`, `you make $${a.factor.toFixed(2)}`)],
    [t("Tu peor bache", "Your worst stretch"), dinero(-a.caidaMax, idioma)],
  ];
  const nombres = nombreRegla(idioma);
  const bien = a.reglas.filter((r) => !r.senalada).length;
  return (
    <div className={s.rejilla}>
      <section className={`${s.panel} ${s.principal}`} aria-label={t("Tu resultado", "Your result")}>
        <div className={s.resultado}>
          <div className={s.total}>
            <span>{t("Resultado", "Result")} · {a.n} {t("operaciones", "trades")}</span>
            <strong>{dinero(a.neto, idioma, true)}</strong>
          </div>
          <div className={s.conclusion}>
            <b>{v.como}</b>
            <span>{v.que}</span>
          </div>
        </div>
        {ia && <Lectura />}
        <Curva puntos={a.curva} />
        <dl className={s.cifras}>
          {cifras.map(([k, x]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{x}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={s.panel} aria-label={t("Tus reglas", "Your rules")}>
        <div className={s.panelCab}>
          <div>
            <h2>{t("Tus reglas", "Your rules")}</h2>
            <span>{a.suficiente ? t(`Cumples ${bien} de ${a.reglas.length}`, `You follow ${bien} of ${a.reglas.length}`) : t("Se miden desde 30 operaciones", "Measured from 30 trades on")}</span>
          </div>
        </div>
        <ul className={s.reglas}>
          {a.reglas.map((r) => (
            <li key={r.clave}>
              <button type="button" onClick={() => verHabito(r.clave)}>
                <span>{nombres[r.clave]}</span>
                <Estado mal={r.senalada} />
              </button>
            </li>
          ))}
        </ul>
      </section>

      <Calendario dias={a.dias} abrir={verDia} />
      <Donde a={a} />
    </div>
  );
}

// Un solo cuadro para comparar por hora, día, instrumento o dirección.
function Donde({ a }: { a: Analisis }) {
  const { t, idioma } = useTextos();
  const [por, setPor] = useState<keyof Analisis["grupos"]>("hora");
  const opciones: [keyof Analisis["grupos"], string][] = [["hora", t("Hora", "Hour")], ["semana", t("Día", "Day")], ["simbolo", t("Instrumento", "Instrument")], ["lado", t("Dirección", "Direction")]];
  const nombre = (g: Grupo) =>
    por === "hora" ? hora(Number(g.clave))
    : por === "semana" ? new Date(Date.UTC(2026, 10, 1 + Number(g.clave), 12)).toLocaleDateString(region(idioma), { weekday: "long", timeZone: "UTC" }).replace(/^./, (c) => c.toUpperCase())
    : por === "lado" ? (g.clave === "compra" ? t("Compras", "Buys") : t("Ventas", "Sells"))
    : g.clave;
  // Con muchas horas se muestran las 7 con más operaciones; el resto se junta para no perder nada.
  const todos = a.grupos[por];
  const fuertes = todos.length > 8 ? [...todos].sort((x, y) => y.n - x.n).slice(0, 7) : todos;
  const visibles = todos.filter((g) => fuertes.includes(g));
  const resto = todos.filter((g) => !fuertes.includes(g));
  const filas = [
    ...visibles.map((g) => ({ ...g, nombre: nombre(g) })),
    ...(resto.length ? [{ clave: "resto", nombre: t("Otras", "Other"), n: resto.reduce((x, g) => x + g.n, 0), ganadas: resto.reduce((x, g) => x + g.ganadas, 0), neto: resto.reduce((x, g) => x + g.neto, 0) }] : []),
  ];
  const tope = Math.max(...filas.map((g) => Math.abs(g.neto)), 1);
  return (
    <section className={s.panel} aria-label={t("Dónde ganas y dónde pierdes", "Where you win and lose")}>
      <h2>{t("Dónde ganas y dónde pierdes", "Where you win and lose")}</h2>
      <div className={s.segmentos} role="group" aria-label={t("Comparar por", "Compare by")}>
        {opciones.map(([k, x]) => (
          <button key={k} type="button" aria-pressed={k === por} onClick={() => setPor(k)}>{x}</button>
        ))}
      </div>
      <table className={s.barras}>
        <thead className={s.oculto}>
          <tr><th>{opciones.find(([k]) => k === por)?.[1]}</th><th>{t("Resultado", "Result")}</th><th>{t("Operaciones y acierto", "Trades and win rate")}</th></tr>
        </thead>
        <tbody>
          {filas.map((g) => (
            <tr key={g.clave}>
              <th scope="row">{g.nombre}</th>
              <td>
                <span className={s.pista} aria-hidden="true">
                  <i className={g.neto < 0 ? s.resta : s.gana} style={{ width: `${(Math.abs(g.neto) / tope) * 50}%`, [g.neto < 0 ? "right" : "left"]: "50%" }} />
                </span>
                <b>{dinero(g.neto, idioma, true)}</b>
              </td>
              <td><small>{g.n} op. · {porciento(g.ganadas / g.n)}</small></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={s.nota}>{t("Dorado suma, azul resta. El porcentaje es de operaciones ganadas.", "Gold adds, blue subtracts. The percentage is trades won.")}{por === "hora" && ` ${t("Hora de Ciudad de México.", "Mexico City time.")}`}</p>
    </section>
  );
}

function Habitos({ a, clave, elegir, verTodas }: { a: Analisis; clave: ClaveHabito | null; elegir: (k: ClaveHabito) => void; verTodas: (k: ClaveHabito) => void }) {
  const { t, idioma } = useTextos();
  const nombres = nombreRegla(idioma);
  const regla = a.reglas.find((r) => r.clave === clave);
  if (!regla) return <p className={s.nota}>{veredicto(a, idioma).que}</p>;
  const h = a.habitos.find((x) => x.clave === clave);
  const x = h && textoHabito(h, idioma);
  const c = h && comparacion(h, idioma);
  const tope = c ? Math.max(...c.filas.map((f) => f[1]), 0.0001) : 1;
  return (
    <div className={s.maestro}>
      <ul className={s.reglas}>
        {a.reglas.map((r) => (
          <li key={r.clave}>
            <button type="button" aria-pressed={r.clave === clave} onClick={() => elegir(r.clave)}>
              <span>{nombres[r.clave]}</span>
              <Estado mal={r.senalada} />
            </button>
          </li>
        ))}
      </ul>
      <article id="detalle-habito" className={`${s.panel} ${s.detalle}`} aria-live="polite">
        {h && x && c ? (
          <>
            <div className={s.detalleCab}>
              <h2>{x.titulo}</h2>
              {h.costo > 0 && (
                <div className={s.costo}>
                  <strong>{dinero(-h.costo, idioma)}</strong>
                  <span>{h.clave === "lote" ? t("por el lote de más", "from the extra size") : t("en esas operaciones", "on those trades")}</span>
                </div>
              )}
            </div>
            <figure className={s.compara}>
              <figcaption>{c.nota}</figcaption>
              {c.filas.map(([nombre, valor, texto], k) => (
                <div key={nombre}>
                  <span>{nombre}</span>
                  <span className={s.pistaPlena} aria-hidden="true"><i className={k === 0 ? s.resta : s.neutra} style={{ width: `${(valor / tope) * 100}%` }} /></span>
                  <b>{texto}</b>
                </div>
              ))}
            </figure>
            <p className={s.texto}>{x.dato}</p>
            <p className={s.prueba}><b>{t("Prueba esto", "Try this")}</b>{x.prueba}</p>
            <button type="button" className="btn2" onClick={() => verTodas(h.clave)}>{t(`Ver las ${h.ids.length} operaciones`, `See the ${h.ids.length} trades`)}</button>
            <p className={s.nota}>{t("Una misma operación puede contar en varios hábitos, por eso las cantidades no se suman.", "The same trade can count toward several habits, so the amounts don't add up.")}</p>
          </>
        ) : (
          <>
            <h2>{nombres[regla.clave]}</h2>
            <p className={s.texto}>
              {regla.veces === 0
                ? t("Vas bien. No encontramos casos en tus operaciones.", "You're doing well. We found no cases in your trades.")
                : t(`Vas bien. Encontramos ${regla.veces} de ${regla.de} casos, muy pocos para señalarlo como hábito.`, `You're doing well. We found ${regla.veces} of ${regla.de} cases, too few to call it a habit.`)}
            </p>
          </>
        )}
      </article>
    </div>
  );
}

function Operaciones({ a, ops, filtro, filtrar }: { a: Analisis; ops: Operacion[]; filtro: Filtro; filtrar: (f: Filtro) => void }) {
  const { t, idioma } = useTextos();
  const [cuantas, setCuantas] = useState(POR_PAGINA);
  const etiquetas = etiquetaHabito(idioma);
  const deHabito = new Map(a.habitos.map((h) => [h.clave, new Set(h.ids)]));
  const lista = ops
    .filter((o) => (filtro.tipo === "todas" ? true : filtro.tipo === "dia" ? diaLocal(o.cierra) === filtro.dia : deHabito.get(filtro.clave)?.has(o.id)))
    .sort((x, y) => Date.parse(y.abre) - Date.parse(x.abre));
  const fecha = (iso: string) => new Date(iso).toLocaleString(region(idioma), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: ZONA });
  const neto = lista.reduce((x, o) => x + o.neto, 0);
  return (
    <>
      <div className={s.filtros} role="group" aria-label={t("Filtrar operaciones", "Filter trades")}>
        <button type="button" aria-pressed={filtro.tipo === "todas"} onClick={() => filtrar({ tipo: "todas" })}>{t("Todas", "All")}</button>
        {filtro.tipo === "dia" && (
          <button type="button" aria-pressed="true" onClick={() => filtrar({ tipo: "todas" })}>
            {new Date(`${filtro.dia}T12:00:00Z`).toLocaleDateString(region(idioma), { day: "numeric", month: "long", timeZone: "UTC" })} ×
          </button>
        )}
        {a.habitos.map((h) => (
          <button key={h.clave} type="button" aria-pressed={filtro.tipo === "habito" && filtro.clave === h.clave} onClick={() => filtrar({ tipo: "habito", clave: h.clave })}>{etiquetas[h.clave]}</button>
        ))}
      </div>
      <section className={s.panel}>
        <div className={s.panelCab}>
          <h2>{lista.length} {lista.length === 1 ? t("operación", "trade") : t("operaciones", "trades")} · {dinero(neto, idioma, true)}</h2>
        </div>
        <div className={s.tabla}>
          <table>
            <thead>
              <tr>
                <th>{t("Entrada", "Entry")}</th>
                <th>{t("Instrumento", "Instrument")}</th>
                <th className={s.ancha}>{t("Lotes", "Lots")}</th>
                <th className={s.ancha}>{t("Duró", "Lasted")}</th>
                <th className={s.num}>{t("Resultado", "Result")}</th>
                <th className={s.ancha}>{t("Qué revisar", "What to review")}</th>
              </tr>
            </thead>
            <tbody>
              {lista.slice(0, cuantas).map((o) => (
                <tr key={o.id}>
                  <td>{fecha(o.abre)}</td>
                  <td><b>{o.simbolo}</b> <small>{o.lado === "compra" ? t("Compra", "Buy") : t("Venta", "Sell")}</small></td>
                  <td className={s.ancha}>{o.lotes.toFixed(2)}</td>
                  <td className={s.ancha}>{duracion((Date.parse(o.cierra) - Date.parse(o.abre)) / 60000)}</td>
                  <td className={s.num}><i className={o.neto < 0 ? s.resta : s.gana} aria-hidden="true" /><b>{dinero(o.neto, idioma, true)}</b></td>
                  <td className={s.ancha}>
                    <span className={s.etiquetas}>{a.habitos.filter((h) => h.ids.includes(o.id)).map((h) => <small key={h.clave}>{etiquetas[h.clave]}</small>)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {lista.length > cuantas && <button type="button" className="btn2" onClick={() => setCuantas(cuantas + 24)}>{t("Ver más", "See more")}</button>}
      </section>
    </>
  );
}
