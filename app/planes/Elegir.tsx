"use client";

import { useState } from "react";
import { useTextos } from "@/components/Idioma";
import type { T } from "@/lib/idioma";
import s from "./planes.module.css";

const incluye = (t: T) => [
  t("Terminal macro con datos que se actualizan solos", "Macro terminal with data that updates automatically"),
  t("Academia completa con tu ruta personal", "Full academy with your personal path"),
  t("Ideas de trading y reportes de cada semana", "Trading ideas and reports every week"),
  t("Comunidad con otros traders de la sala", "Community with other traders in the room"),
  t("Modo Simple para aprender y Pro cuando ya operas", "Simple mode for learning, and Pro once you're trading"),
  t("Cancelas cuando quieras desde tu cuenta", "Cancel whenever you want from your account"),
];

export default function Elegir({ inicial, pase }: { inicial: "mensual" | "anual"; pase?: string }) {
  const { t } = useTextos();
  const [plan, setPlan] = useState(inicial);
  const [enviando, setEnviando] = useState(false);
  const anual = plan === "anual";

  return (
    <div className={s.cuerpo}>
      <section className={s.izq}>
        <h1 className={s.titulo}>
          {t("Elige cómo entrar", "Choose how to join")} <span style={{ color: "var(--gold)" }}>{t("a la sala", "the room")}</span>
        </h1>
        <p className={s.sub}>{t("Los dos planes incluyen lo mismo. Cambia solo cómo pagas.", "Both plans include the same things. The only difference is how you pay.")}</p>
        <div role="radiogroup" aria-label={t("Forma de pago", "Billing")} className={s.selector}>
          {(["mensual", "anual"] as const).map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={plan === p}
              onClick={() => setPlan(p)}
              className={`${s.opcion} ${plan === p ? s.opcionOn : ""}`}
            >
              {p === "mensual" ? t("Mensual", "Monthly") : t("Anual", "Annual")}
            </button>
          ))}
        </div>
        <div className={s.tarjeta}>
          <div className={s.fila}>
            <span className={s.etiqueta}>{t("La sala", "The room")} · {anual ? t("Anual", "Annual") : t("Mensual", "Monthly")}</span>
            {anual && <span className={s.pill}>{t("Ahorras $4,800", "Save $4,800 MXN")}</span>}
          </div>
          <div className={s.precio}>
            {anual && <span className={s.tachado}>$2,400</span>}
            <span className={s.grande}>{anual ? "$2,000" : "$2,400"}</span>
            <span style={{ color: "var(--muted)" }}>{t("MXN al mes", "MXN a month")}</span>
          </div>
          <p className={s.sub} style={{ fontSize: 16 }}>
            {anual
              ? t("Un solo pago de $24,000 MXN por doce meses.", "One payment of $24,000 MXN for twelve months.")
              : t("Se renueva cada mes. Sin plazo forzoso.", "Renews every month. No minimum term.")}
          </p>
          <ul className={s.incluye}>
            {incluye(t).map((x) => (
              <li key={x}>
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none", marginTop: 3 }}>
                  <path d="M5 12l4 4 10-10" fill="none" stroke="var(--gold)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {x}
              </li>
            ))}
          </ul>
        </div>
        <p className={s.nota}>
          {t("¿Buscas trabajo uno a uno durante tres meses?", "Looking for three months of one-on-one work?")} <a href="/#mentoria">{t("Aplica a la mentoría", "Apply for mentoring")}</a>
        </p>
      </section>

      <form className={s.resumen} action="/api/checkout" method="post" onSubmit={() => setEnviando(true)}>
        <input type="hidden" name="plan" value={plan} />
        {pase && <input type="hidden" name="pase" value={pase} />}
        <h2 style={{ margin: 0, fontSize: 18 }}>{t("Tu resumen", "Your summary")}</h2>
        <div className={s.linea}>
          <span style={{ color: "var(--muted)" }}>Plan</span>
          <span style={{ fontWeight: 600 }}>{t("La sala", "The room")} · {anual ? t("Anual", "Annual") : t("Mensual", "Monthly")}</span>
        </div>
        <div className={s.linea}>
          <span style={{ color: "var(--muted)" }}>{t("Se renueva", "Renews")}</span>
          <span>{anual ? t("En 12 meses", "In 12 months") : t("Cada mes, mismo día", "Every month, same day")}</span>
        </div>
        {anual && (
          <>
            <div className={s.linea}>
              <span style={{ color: "var(--muted)" }}>{t("12 meses a $2,400", "12 months at $2,400")}</span>
              <span style={{ color: "var(--muted)", textDecoration: "line-through" }}>$28,800</span>
            </div>
            <div className={s.linea} style={{ color: "var(--gold)", fontWeight: 700 }}>
              <span>{t("Tu ahorro", "You save")}</span>
              <span>−$4,800</span>
            </div>
          </>
        )}
        <div className={`${s.linea} ${s.total}`}>
          <span>{t("Total hoy", "Total today")}</span>
          <span>{anual ? "$24,000" : "$2,400"} MXN</span>
        </div>
        <button type="submit" className={s.boton} disabled={enviando}>
          {enviando ? t("Abriendo el pago…", "Opening payment…") : t("Pagar con tarjeta", "Pay by card")}
        </button>
        <p className={s.nota}>
          {t("Pago seguro con Stripe. IVA incluido. Al pagar, crea tu cuenta con el mismo correo y entras a la sala.", "Secure payment with Stripe. VAT included. After paying, create your account with the same email and you're in.")}
        </p>
      </form>
    </div>
  );
}
