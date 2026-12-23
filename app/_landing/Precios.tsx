"use client";

import { useState } from "react";
import { useTextos } from "@/components/Idioma";
import s from "./landing.module.css";

export default function Precios() {
  const { t } = useTextos();
  const [cobro, setCobro] = useState<"anual" | "mensual">("anual");
  const anual = cobro === "anual";
  return (
    <>
      <div className={s.selector} role="radiogroup" aria-label={t("Forma de pago", "Billing")}>
        {(["mensual", "anual"] as const).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={cobro === k} onClick={() => setCobro(k)}>
            {k === "anual" ? t("Anual", "Annual") : t("Mensual", "Monthly")}
          </button>
        ))}
      </div>
      <div className={s.precios}>
        <div className={s.tarjeta}>
          <div className={s.tarjetaCab}>
            <span>{t("La sala", "The room")} · {anual ? t("Anual", "Annual") : t("Mensual", "Monthly")}</span>
            {anual && <span className={s.ahorro}>{t("Ahorras $4,800", "Save $4,800 MXN")}</span>}
          </div>
          <div className={s.monto}>
            {anual && <span className={s.tachado}>$2,400</span>}
            <span className={s.grande}>{anual ? "$2,000" : "$2,400"}</span>
            <span style={{ color: "var(--muted)" }}>{t("MXN al mes", "MXN a month")}</span>
          </div>
          <p>
            {anual
              ? t("Un solo pago de $24,000 MXN por doce meses de terminal, academia, ideas y comunidad.", "One payment of $24,000 MXN for twelve months of terminal, academy, ideas and community.")
              : t("Terminal, academia, ideas y comunidad. Se renueva cada mes y cancelas cuando quieras.", "Terminal, academy, ideas and community. Renews every month, and you can cancel whenever you want.")}
          </p>
          <a className={s.cta} style={{ textAlign: "center" }} href={`/planes?plan=${cobro}`}>
            {anual ? t("Quiero el plan anual", "I want the annual plan") : t("Empezar con el mensual", "Start with monthly")}
          </a>
        </div>
        <div className={s.comparar}>
          <span>{t("Lo que pagas en un año", "What you pay in a year")}</span>
          <div className={s.barraC}>
            <span>
              <span>{t("Mes a mes", "Month to month")}</span>
              <b>$28,800</b>
            </span>
            <i />
          </div>
          <div className={s.barraC}>
            <span>
              <span>{t("Anual", "Annual")}</span>
              <b style={{ color: "var(--gold)" }}>$24,000</b>
            </span>
            <i style={{ width: "83.3%", background: "var(--gold)" }} />
          </div>
        </div>
      </div>
      <p className={s.notaP}>{t("Pago seguro con Stripe. Cancelas cuando quieras desde tu cuenta.", "Secure payment with Stripe. Cancel whenever you want from your account.")}</p>
    </>
  );
}
