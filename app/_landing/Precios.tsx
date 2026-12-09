"use client";

import { useState } from "react";
import s from "./landing.module.css";

export default function Precios() {
  const [cobro, setCobro] = useState<"anual" | "mensual">("anual");
  const anual = cobro === "anual";
  return (
    <>
      <div className={s.selector} role="radiogroup" aria-label="Forma de pago">
        {(["mensual", "anual"] as const).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={cobro === k} onClick={() => setCobro(k)}>
            {k === "anual" ? "Anual" : "Mensual"}
          </button>
        ))}
      </div>
      <div className={s.precios}>
        <div className={s.tarjeta}>
          <div className={s.tarjetaCab}>
            <span>La sala · {anual ? "Anual" : "Mensual"}</span>
            {anual && <span className={s.ahorro}>Ahorras $4,800</span>}
          </div>
          <div className={s.monto}>
            {anual && <span className={s.tachado}>$2,400</span>}
            <span className={s.grande}>{anual ? "$2,000" : "$2,400"}</span>
            <span style={{ color: "var(--muted)" }}>MXN al mes</span>
          </div>
          <p>
            {anual
              ? "Un solo pago de $24,000 MXN por doce meses de terminal, academia, ideas y comunidad."
              : "Terminal, academia, ideas y comunidad. Se renueva cada mes y cancelas cuando quieras."}
          </p>
          <a className={s.cta} style={{ textAlign: "center" }} href={`/planes?plan=${cobro}`}>
            {anual ? "Quiero el plan anual" : "Empezar con el mensual"}
          </a>
        </div>
        <div className={s.comparar}>
          <span>Lo que pagas en un año</span>
          <div className={s.barraC}>
            <span>
              <span>Mes a mes</span>
              <b>$28,800</b>
            </span>
            <i />
          </div>
          <div className={s.barraC}>
            <span>
              <span>Anual</span>
              <b style={{ color: "var(--gold)" }}>$24,000</b>
            </span>
            <i style={{ width: "83.3%", background: "var(--gold)" }} />
          </div>
        </div>
      </div>
      <p className={s.notaP}>Pago seguro con Stripe. Cancelas cuando quieras desde tu cuenta.</p>
    </>
  );
}
