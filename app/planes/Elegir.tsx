"use client";

import { useState } from "react";
import s from "./planes.module.css";

const INCLUYE = [
  "Terminal macro con datos que se actualizan solos",
  "Academia completa con tu ruta personal",
  "Ideas de trading y reportes de cada semana",
  "Comunidad con otros traders de la sala",
  "Modo Simple para aprender y Pro cuando ya operas",
  "Cancelas cuando quieras desde tu cuenta",
];

export default function Elegir({ inicial }: { inicial: "mensual" | "anual" }) {
  const [plan, setPlan] = useState(inicial);
  const [enviando, setEnviando] = useState(false);
  const anual = plan === "anual";

  return (
    <div className={s.cuerpo}>
      <section className={s.izq}>
        <h1 className={s.titulo}>
          Elige cómo entrar <span style={{ color: "var(--gold)" }}>a la sala</span>
        </h1>
        <p className={s.sub}>Los dos planes incluyen lo mismo. Cambia solo cómo pagas.</p>
        <div role="radiogroup" aria-label="Forma de pago" className={s.selector}>
          {(["mensual", "anual"] as const).map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={plan === p}
              onClick={() => setPlan(p)}
              className={`${s.opcion} ${plan === p ? s.opcionOn : ""}`}
            >
              {p === "mensual" ? "Mensual" : "Anual"}
            </button>
          ))}
        </div>
        <div className={s.tarjeta}>
          <div className={s.fila}>
            <span className={s.etiqueta}>La sala · {anual ? "Anual" : "Mensual"}</span>
            {anual && <span className={s.pill}>Ahorras $4,800</span>}
          </div>
          <div className={s.precio}>
            {anual && <span className={s.tachado}>$2,400</span>}
            <span className={s.grande}>{anual ? "$2,000" : "$2,400"}</span>
            <span style={{ color: "var(--muted)" }}>MXN al mes</span>
          </div>
          <p className={s.sub} style={{ fontSize: 16 }}>
            {anual
              ? "Un solo pago de $24,000 MXN por doce meses."
              : "Se renueva cada mes. Sin plazo forzoso."}
          </p>
          <ul className={s.incluye}>
            {INCLUYE.map((t) => (
              <li key={t}>
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none", marginTop: 3 }}>
                  <path d="M5 12l4 4 10-10" fill="none" stroke="var(--gold)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {t}
              </li>
            ))}
          </ul>
        </div>
        <p className={s.nota}>
          ¿Buscas trabajo uno a uno durante tres meses? <a href="/#mentoria">Aplica a la mentoría</a>
        </p>
      </section>

      <form className={s.resumen} action="/api/checkout" method="post" onSubmit={() => setEnviando(true)}>
        <input type="hidden" name="plan" value={plan} />
        <h2 style={{ margin: 0, fontSize: 18 }}>Tu resumen</h2>
        <div className={s.linea}>
          <span style={{ color: "var(--muted)" }}>Plan</span>
          <span style={{ fontWeight: 600 }}>La sala · {anual ? "Anual" : "Mensual"}</span>
        </div>
        <div className={s.linea}>
          <span style={{ color: "var(--muted)" }}>Se renueva</span>
          <span>{anual ? "En 12 meses" : "Cada mes, mismo día"}</span>
        </div>
        {anual && (
          <>
            <div className={s.linea}>
              <span style={{ color: "var(--muted)" }}>12 meses a $2,400</span>
              <span style={{ color: "var(--muted)", textDecoration: "line-through" }}>$28,800</span>
            </div>
            <div className={s.linea} style={{ color: "var(--gold)", fontWeight: 700 }}>
              <span>Tu ahorro</span>
              <span>−$4,800</span>
            </div>
          </>
        )}
        <div className={`${s.linea} ${s.total}`}>
          <span>Total hoy</span>
          <span>{anual ? "$24,000" : "$2,400"} MXN</span>
        </div>
        <button type="submit" className={s.boton} disabled={enviando}>
          {enviando ? "Abriendo el pago…" : "Pagar con tarjeta"}
        </button>
        <p className={s.nota}>
          Pago seguro con Stripe. IVA incluido. Al pagar, crea tu cuenta con el mismo correo y entras a la sala.
        </p>
      </form>
    </div>
  );
}
