"use client";

import { useState } from "react";
import { useTextos } from "@/components/Idioma";
import { region } from "@/lib/idioma";
import { dinero, hora } from "@/lib/bitacora/textos";
import type { Hora } from "@/lib/bitacora/analisis";
import s from "./bitacora.module.css";

const W = 640, H = 220, IZQ = 58, DER = 12, ARR = 12, ABA = 26;

// Marcas redondas del eje que cubren de min a max.
function marcas(min: number, max: number) {
  const bruto = (max - min || 1) / 4, e = 10 ** Math.floor(Math.log10(bruto));
  const paso = [1, 2, 5, 10].map((x) => x * e).find((x) => x >= bruto)!;
  const out: number[] = [];
  for (let v = Math.floor(min / paso) * paso; v <= Math.ceil(max / paso) * paso + paso / 2; v += paso) out.push(Math.round(v));
  return out;
}

function Eje({ ys, y }: { ys: number[]; y: (v: number) => number }) {
  const { idioma } = useTextos();
  return (
    <>
      {ys.map((v) => (
        <g key={v}>
          <line x1={IZQ} x2={W - DER} y1={y(v)} y2={y(v)} className={v === 0 ? s.cero : s.reja} />
          <text x={IZQ - 8} y={y(v) + 4} textAnchor="end" className={s.eje}>{dinero(v, idioma)}</text>
        </g>
      ))}
    </>
  );
}

export function Curva({ puntos }: { puntos: { t: string; v: number }[] }) {
  const { t, idioma } = useTextos();
  const [i, setI] = useState<number | null>(null);
  const ps = [{ t: puntos[0].t, v: 0 }, ...puntos];
  const ys = marcas(Math.min(...ps.map((p) => p.v)), Math.max(...ps.map((p) => p.v)));
  const y = (v: number) => ARR + ((ys[ys.length - 1] - v) / (ys[ys.length - 1] - ys[0])) * (H - ARR - ABA);
  const x = (k: number) => IZQ + (k / (ps.length - 1)) * (W - IZQ - DER);
  const fecha = (iso: string) => new Date(iso).toLocaleDateString(region(idioma), { day: "numeric", month: "short", timeZone: "America/Mexico_City" });
  const sel = i === null ? null : ps[i];
  return (
    <figure className={s.panel}>
      <figcaption>
        <h2>{t("Resultado acumulado", "Cumulative result")}</h2>
        <span>{sel ? `${fecha(sel.t)} · ${t("operación", "trade")} ${i} · ${dinero(sel.v, idioma, true)}` : t("Operación por operación, en dólares", "Trade by trade, in dollars")}</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t(`Resultado acumulado: ${dinero(ps[ps.length - 1].v, idioma, true)} en ${puntos.length} operaciones`, `Cumulative result: ${dinero(ps[ps.length - 1].v, idioma, true)} over ${puntos.length} trades`)}
        onPointerLeave={() => setI(null)}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const k = Math.round((((e.clientX - r.left) / r.width) * W - IZQ) / (W - IZQ - DER) * (ps.length - 1));
          setI(Math.max(0, Math.min(ps.length - 1, k)));
        }}>
        <Eje ys={ys} y={y} />
        <text x={IZQ} y={H - 6} className={s.eje}>{fecha(ps[0].t)}</text>
        <text x={W - DER} y={H - 6} textAnchor="end" className={s.eje}>{fecha(ps[ps.length - 1].t)}</text>
        <polyline points={ps.map((p, k) => `${x(k)},${y(p.v)}`).join(" ")} className={s.linea} />
        {sel && i !== null && (
          <>
            <line x1={x(i)} x2={x(i)} y1={ARR} y2={H - ABA} className={s.cero} />
            <circle cx={x(i)} cy={y(sel.v)} r="5" className={s.punto} />
          </>
        )}
      </svg>
    </figure>
  );
}

export function PorHora({ horas }: { horas: Hora[] }) {
  const { t, idioma } = useTextos();
  const [sel, setSel] = useState<Hora | null>(null);
  const h0 = horas[0].hora, h1 = horas[horas.length - 1].hora, n = h1 - h0 + 1;
  const ys = marcas(Math.min(0, ...horas.map((h) => h.neto)), Math.max(0, ...horas.map((h) => h.neto)));
  const y = (v: number) => ARR + ((ys[ys.length - 1] - v) / (ys[ys.length - 1] - ys[0])) * (H - ARR - ABA);
  const ancho = (W - IZQ - DER) / n, barra = Math.min(24, ancho - 4);
  return (
    <figure className={s.panel}>
      <figcaption>
        <h2>{t("Resultado por hora de entrada", "Result by entry hour")}</h2>
        <span>{sel ? `${hora(sel.hora)} · ${sel.n} ${t("operaciones", "trades")} · ${dinero(sel.neto, idioma, true)}` : t("Hora de Ciudad de México. Dorado suma, azul resta.", "Mexico City time. Gold adds, blue subtracts.")}</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={t("Resultado por hora de entrada", "Result by entry hour")} onPointerLeave={() => setSel(null)}>
        <Eje ys={ys} y={y} />
        {Array.from({ length: n }, (_, k) => h0 + k).map((hh) => {
          const d = horas.find((h) => h.hora === hh);
          const cx = IZQ + (hh - h0 + 0.5) * ancho;
          const alto = d ? Math.abs(y(d.neto) - y(0)) : 0, r = Math.min(4, alto);
          const a = cx - barra / 2, b = cx + barra / 2, y0 = y(0), s1 = d && d.neto < 0 ? 1 : -1, yf = y0 + s1 * alto;
          return (
            <g key={hh} tabIndex={d ? 0 : undefined} role={d ? "img" : undefined} aria-label={d ? `${hora(hh)}: ${d.n} ${t("operaciones", "trades")}, ${dinero(d.neto, idioma, true)}` : undefined}
              onPointerEnter={() => setSel(d ?? null)} onFocus={() => setSel(d ?? null)} onBlur={() => setSel(null)}>
              <rect x={cx - ancho / 2} y={ARR} width={ancho} height={H - ARR - ABA} fill="transparent" />
              {d && <path d={`M${a},${y0} V${yf - s1 * r} Q${a},${yf} ${a + r},${yf} H${b - r} Q${b},${yf} ${b},${yf - s1 * r} V${y0} Z`} className={d.neto < 0 ? s.resta : s.gana} opacity={sel && sel.hora !== hh ? 0.45 : 1} />}
              {(n <= 12 || (hh - h0) % 2 === 0) && <text x={cx} y={H - 6} textAnchor="middle" className={s.eje}>{hh}</text>}
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
