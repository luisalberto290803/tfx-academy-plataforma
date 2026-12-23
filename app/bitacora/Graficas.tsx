"use client";

import { useState } from "react";
import { useTextos } from "@/components/Idioma";
import { region } from "@/lib/idioma";
import { dinero } from "@/lib/bitacora/textos";
import { ZONA } from "@/lib/bitacora/analisis";
import s from "./bitacora.module.css";

const W = 640, H = 200, IZQ = 58, DER = 12, ARR = 12, ABA = 26;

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
  const fecha = (iso: string) => new Date(iso).toLocaleDateString(region(idioma), { day: "numeric", month: "short", timeZone: ZONA });
  const sel = i === null ? null : ps[i];
  return (
    <figure className={s.curva}>
      <figcaption>{sel ? `${fecha(sel.t)} · ${t("operación", "trade")} ${i} · ${dinero(sel.v, idioma, true)}` : t("Resultado acumulado, operación por operación", "Cumulative result, trade by trade")}</figcaption>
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
        <path d={`M${x(0)},${y(0)} ${ps.map((p, k) => `L${x(k)},${y(p.v)}`).join(" ")} L${x(ps.length - 1)},${y(0)} Z`} className={s.area} />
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

