"use client";

import { useState } from "react";
import { useTextos } from "@/components/Idioma";
import { region } from "@/lib/idioma";
import type { Dia } from "@/lib/bitacora/analisis";
import { dinero } from "@/lib/bitacora/textos";
import s from "./bitacora.module.css";

const utc = (dia: string) => new Date(`${dia}T12:00:00Z`);

// Un mes a la vez, de lunes a viernes. El fin de semana solo sale si hubo operaciones (cripto).
export default function Calendario({ dias, abrir }: { dias: Dia[]; abrir: (dia: string) => void }) {
  const { t, idioma } = useTextos();
  const meses = [...new Set(dias.map((d) => d.dia.slice(0, 7)))].sort();
  const [i, setI] = useState(meses.length - 1);
  const mes = meses[i];
  const delMes = new Map(dias.filter((d) => d.dia.startsWith(mes)).map((d) => [d.dia, d]));
  const total = [...delMes.values()].reduce((x, d) => x + d.neto, 0);
  const tope = Math.max(...dias.map((d) => Math.abs(d.neto)), 1);
  const finde = dias.some((d) => [0, 6].includes(utc(d.dia).getUTCDay()));
  const columnas = finde ? 7 : 5;
  const col = (dia: string) => (utc(dia).getUTCDay() + 6) % 7; // lunes = 0
  const [ano, m] = mes.split("-").map(Number);
  const fechas = Array.from({ length: new Date(Date.UTC(ano, m, 0)).getUTCDate() }, (_, k) => `${mes}-${String(k + 1).padStart(2, "0")}`).filter((d) => col(d) < columnas);
  const nombre = (dia: string, op: Intl.DateTimeFormatOptions) => utc(dia).toLocaleDateString(region(idioma), { ...op, timeZone: "UTC" });
  const titulo = nombre(`${mes}-01`, { month: "long", year: "numeric" });

  return (
    <section className={s.panel} aria-label={t("Calendario de resultados", "Results calendar")}>
      <div className={s.panelCab}>
        <div>
          <h2>{titulo.replace(/^./, (c) => c.toUpperCase())}</h2>
          <span>{t("Total del mes", "Month total")}: {dinero(total, idioma, true)}</span>
        </div>
        <div className={s.flechas}>
          <button type="button" onClick={() => setI(i - 1)} disabled={i === 0} aria-label={t("Mes anterior", "Previous month")}>‹</button>
          <button type="button" onClick={() => setI(i + 1)} disabled={i === meses.length - 1} aria-label={t("Mes siguiente", "Next month")}>›</button>
        </div>
      </div>
      <div className={s.calendario} style={{ gridTemplateColumns: `repeat(${columnas}, minmax(0, 1fr))` }}>
        {Array.from({ length: columnas }, (_, k) => (
          <span key={k} className={s.diaSemana}>{nombre(`2026-11-${String(k + 2).padStart(2, "0")}`, { weekday: "short" })}</span>
        ))}
        {fechas.map((f, k) => {
          const d = delMes.get(f);
          const estilo = k === 0 ? { gridColumnStart: col(f) + 1 } : undefined;
          if (!d) return <span key={f} className={s.dia} style={estilo}><small>{Number(f.slice(8))}</small></span>;
          const fuerza = 12 + Math.round((Math.abs(d.neto) / tope) * 33);
          return (
            <button key={f} type="button" className={`${s.dia} ${s.diaCon}`} onClick={() => abrir(f)}
              style={{ ...estilo, background: `color-mix(in srgb, var(${d.neto < 0 ? "--cold" : "--gold"}) ${fuerza}%, var(--surface))` }}
              aria-label={`${nombre(f, { day: "numeric", month: "long" })}: ${dinero(d.neto, idioma, true)}, ${d.n} ${t("operaciones", "trades")}`}>
              <small>{Number(f.slice(8))}</small>
              <b>{dinero(d.neto, idioma, true)}</b>
              <span>{d.n} {t("op.", d.n === 1 ? "trade" : "trades")}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
