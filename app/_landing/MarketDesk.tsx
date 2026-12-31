import { textos } from "@/lib/idioma-servidor";
import type { T } from "@/lib/idioma";
import Cab from "./Cab";
import s from "./landing.module.css";

// Programa en vivo de lunes a viernes. Textos aprobados el 23 dic 2026; Gustavo confirma lo que se ve cada día.
// El horario se fija en ET: al cambiar el horario de verano en Nueva York hay que ajustar la hora de CDMX.
const dias = (t: T) => [
  [t("Lunes", "Monday"), t("Preparación de mercado", "Market Preparation"), t("Market Preparation", ""), t("Los datos de la semana y los escenarios que vale la pena seguir.", "The week's data and the scenarios worth following.")],
  [t("Martes", "Tuesday"), t("Análisis técnico", "Technical Research"), t("Technical Research", ""), t("Estructura, niveles y volatilidad para saber cuándo tiene sentido ejecutar.", "Structure, levels and volatility, so you know when it makes sense to execute.")],
  [t("Miércoles", "Wednesday"), t("Psicotrading", "Trading psychology"), "", t("Las decisiones que tomas bajo presión y cómo trabajarlas.", "The decisions you make under pressure and how to work on them.")],
  [t("Jueves", "Thursday"), t("Macro global", "Global Macro"), t("Global Macro", ""), t("Bancos centrales, crecimiento e inflación, y su efecto en el mercado.", "Central banks, growth and inflation, and their effect on the market.")],
  [t("Viernes", "Friday"), t("Revisión de desempeño", "Trading Performance"), t("Trading Performance", ""), t("Qué funcionó, qué falló y qué ajustar la próxima semana.", "What worked, what didn't and what to adjust next week.")],
];

export default async function MarketDesk({ cerrada, dia }: { cerrada: boolean; dia: string | null }) {
  const { t } = await textos();
  return (
    <section id="market-desk" className={s.seccion}>
      <div className={s.dentro}>
        <Cab tema="TFX Market Desk" sub={t("En vivo", "Live")} tipo={t("De lunes a viernes", "Monday to Friday")} />
        <div className={s.cabSec}>
          <h2 className={s.h2}>
            {t("Cinco días para construir tu", "Five days to build your")} <span style={{ color: "var(--gold)" }}>{t("proceso", "process")}</span>
          </h2>
          <p className={s.intro}>{t("En TFX Market Desk estudias el mercado con nosotros de lunes a viernes. Cada día trabaja una parte distinta de tu operativa, desde la tesis hasta la revisión.", "At TFX Market Desk you study the market with us Monday to Friday. Each day works on a different part of your trading, from the thesis to the review.")}</p>
        </div>
        <ol className={s.semana}>
          {dias(t).map(([dia, nombre, etiqueta, texto]) => (
            <li key={dia}>
              <span className={s.semanaDia}>{dia}</span>
              <div>
                <h3>{nombre}</h3>
                {etiqueta && <small lang="en">{etiqueta}</small>}
              </div>
              <p>{texto}</p>
            </li>
          ))}
        </ol>
        <div className={s.semanaPie}>
          <p>
            <b>{cerrada ? t("Desde el 4 de enero para miembros", "Starting January 4 for members") : t("Desde el 4 de enero", "Starting January 4")}</b>
            <span>{t("8:30 a 10:30 ET · 7:30 a 9:30 CDMX", "8:30 to 10:30 a.m. ET · 7:30 to 9:30 a.m. Mexico City")}</span>
            <span>{t("Incluido en La sala", "Included in the room")}</span>
            {dia && <span>{t(`Si eres nuevo, entras desde el ${dia}`, `New here? Join from ${dia}`)}</span>}
          </p>
          <a className={s.cta} href={cerrada ? "#preregistro" : "#precios"}>
            {cerrada ? t("Preregistrarme", "Pre-register") : t("Entrar a la sala", "Join the room")}
          </a>
        </div>
      </div>
    </section>
  );
}
