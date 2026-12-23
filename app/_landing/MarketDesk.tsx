import s from "./landing.module.css";

// Programa en vivo de lunes a viernes. Textos aprobados el 23 dic 2026; Gustavo confirma lo que se ve cada día.
// El horario se fija en ET: al cambiar el horario de verano en Nueva York hay que ajustar la hora de CDMX.
const DIAS = [
  ["Lunes", "Preparación de mercado", "Market Preparation", "Los datos de la semana y los escenarios que vale la pena seguir."],
  ["Martes", "Análisis técnico", "Technical Research", "Estructura, niveles y volatilidad para saber cuándo tiene sentido ejecutar."],
  ["Miércoles", "Psicotrading", "", "Las decisiones que tomas bajo presión y cómo trabajarlas."],
  ["Jueves", "Macro global", "Global Macro", "Bancos centrales, crecimiento e inflación, y su efecto en el mercado."],
  ["Viernes", "Revisión de desempeño", "Trading Performance", "Qué funcionó, qué falló y qué ajustar la próxima semana."],
];

export default function MarketDesk() {
  return (
    <section id="market-desk" className={s.seccion}>
      <div className={s.dentro}>
        <div className={s.cabSec}>
          <span className={s.ceja}>En vivo</span>
          <h2 className={s.h2}>
            Cinco días para construir tu <span style={{ color: "var(--gold)" }}>proceso</span>
          </h2>
          <p className={s.intro}>En TFX Market Desk estudias el mercado con nosotros de lunes a viernes. Cada día trabaja una parte distinta de tu operativa, desde la tesis hasta la revisión.</p>
        </div>
        <ol className={s.semana}>
          {DIAS.map(([dia, nombre, etiqueta, texto]) => (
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
            <b>Desde el 4 de enero</b>
            <span>8:30 a 10:30 ET · 7:30 a 9:30 CDMX</span>
            <span>Incluido en La sala</span>
          </p>
          <a className={s.cta} href="#precios">
            Entrar a la sala
          </a>
        </div>
      </div>
    </section>
  );
}
