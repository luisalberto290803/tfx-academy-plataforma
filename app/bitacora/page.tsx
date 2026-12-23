import { redirect } from "next/navigation";
import { meta, textos } from "@/lib/idioma-servidor";
import Marco from "@/components/sala/Marco";
import { miembro } from "@/lib/miembro";
import { riesgo } from "@/lib/publicaciones";
import { fechaLarga } from "@/lib/sala";
import { analizar } from "@/lib/bitacora/analisis";
import { operacionesDemo } from "@/lib/bitacora/demo";
import { iaLista } from "@/lib/bitacora/ia";
import { dinero, hora, porciento, textoHabito } from "@/lib/bitacora/textos";
import { Curva, PorHora } from "./Graficas";
import Lectura from "./Lectura";
import s from "./bitacora.module.css";

export const generateMetadata = () => meta(["Bitácora · TFX Academy", "Journal · TFX Academy"]);
export const dynamic = "force-dynamic";

// Bitácora del alumno. Por ahora solo la ve el equipo, con una cuenta de ejemplo: falta la conexión con MetaTrader.
export default async function Bitacora() {
  const { t, idioma } = await textos();
  const m = await miembro("/bitacora");
  if (!m.rol) redirect("/inicio");
  const a = analizar(operacionesDemo());

  const metricas: [string, string, string][] = [
    [t("Resultado", "Result"), dinero(a.neto, idioma, true), `${a.n} ${t("operaciones", "trades")}`],
    [t("Acierto", "Win rate"), porciento(a.acierto), t("operaciones ganadas", "trades won")],
    [t("Factor de ganancia", "Profit factor"), a.factor === null ? t("Sin pérdidas", "No losses") : a.factor.toFixed(2), t("arriba de 1 gana", "above 1 is profitable")],
    [t("Ganancia media", "Average win"), dinero(a.ganaMedia, idioma), `${t("pérdida media", "average loss")} ${dinero(a.pierdeMedia, idioma)}`],
    [t("Mayor caída", "Largest drawdown"), dinero(a.caidaMax, idioma), t("con operaciones cerradas", "on closed trades")],
  ];

  return (
    <Marco m={m} activo="Bitácora" ceja={t("Bitácora", "Journal")} titulo={<>{t("Lo que dicen", "What your")} <span style={{ color: "var(--gold)" }}>{t("tus operaciones", "trades say")}</span></>}>
      <p className={s.aviso}>
        <b>{t("Cuenta de ejemplo.", "Sample account.")}</b> {t("Estas operaciones son inventadas y solo las ve el equipo. Los alumnos todavía no tienen esta sección.", "These trades are made up and only the team can see them. Members don't have this section yet.")}
      </p>
      <p className={s.nota}>{t("Del", "From")} {fechaLarga(a.desde, idioma)} {t("al", "to")} {fechaLarga(a.hasta, idioma)}</p>

      <dl className={s.metricas}>
        {metricas.map(([k, v, nota]) => (
          <div key={k} className={s.metrica}>
            <dt>{k}</dt>
            <dd>{v}</dd>
            <small>{nota}</small>
          </div>
        ))}
      </dl>

      <Lectura lista={iaLista()} />

      <section className={s.seccion}>
        <h2>{t("Hábitos que se repiten", "Habits that repeat")}</h2>
        {!a.suficiente ? (
          <p className={s.nota}>{t("Todavía hay pocas operaciones para señalar hábitos. Aparecen a partir de 30.", "There aren't enough trades yet to point out habits. They appear from 30 on.")}</p>
        ) : a.habitos.length === 0 ? (
          <p className={s.nota}>{t("No encontramos hábitos que te estén restando. Sigue así y revisa otra vez la próxima semana.", "We didn't find habits that are costing you. Keep it up and check again next week.")}</p>
        ) : (
          <>
            <ul className={s.habitos}>
              {a.habitos.map((h) => {
                const x = textoHabito(h, idioma);
                return (
                  <li key={h.clave} className={s.habito}>
                    <h3>{x.titulo}</h3>
                    {h.costo > 0 && (
                      <div className={s.costo}>
                        <b>{dinero(-h.costo, idioma)}</b>
                        <span>{h.clave === "lote" ? t("por el lote de más", "from the extra size") : t("en esas operaciones", "on those trades")}</span>
                      </div>
                    )}
                    <p>{x.dato}</p>
                    <p><b>{t("Prueba esto:", "Try this:")}</b> {x.prueba}</p>
                  </li>
                );
              })}
            </ul>
            <p className={s.nota}>{t("Una misma operación puede contar en varios hábitos, por eso las cantidades no se suman.", "The same trade can count toward several habits, so the amounts don't add up.")}</p>
          </>
        )}
      </section>

      <div className={s.dos}>
        <Curva puntos={a.curva} />
        <PorHora horas={a.horas} />
      </div>

      <details className={s.tabla}>
        <summary>{t("Ver los datos por hora en tabla", "See the hourly data as a table")}</summary>
        <table>
          <thead><tr><th>{t("Hora", "Hour")}</th><th>{t("Operaciones", "Trades")}</th><th>{t("Resultado", "Result")}</th></tr></thead>
          <tbody>
            {a.horas.map((h) => (
              <tr key={h.hora}><td>{hora(h.hora)}</td><td>{h.n}</td><td>{dinero(h.neto, idioma, true)}</td></tr>
            ))}
          </tbody>
        </table>
      </details>

      <p className={s.riesgo}>{riesgo(idioma)}</p>
    </Marco>
  );
}
