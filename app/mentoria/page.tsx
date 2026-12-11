import type { Metadata } from "next";
import Tema from "@/components/Tema";
import Aplicacion from "./Aplicacion";
import s from "./mentoria.module.css";

export const metadata: Metadata = {
  title: "Mentoría 1 a 1 · TFX Academy",
  description: "Tres meses trabajando tu operativa de cerca. Solo por aplicación y después de una llamada de diagnóstico.",
};
export const dynamic = "force-dynamic";

const MESES = [
  ["01", "Diagnóstico y plan", "Revisamos tus operaciones y tu gestión del riesgo, y armamos tu plan de trabajo."],
  ["02", "Operativa con contexto macro", "Aplicas la terminal y el análisis macro a tus pares, con revisión semanal de tus operaciones."],
  ["03", "Preparación para fondeo", "Simulamos las reglas de una prueba y ajustamos tu proceso hasta que lo puedas repetir."],
];

// Próximos 5 días hábiles en horario de Ciudad de México, empezando mañana.
function diasHabiles() {
  const dias: { fecha: string; dia: string; num: number; mes: string }[] = [];
  const hoy = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Mexico_City" }));
  for (let i = 1; dias.length < 5 && i < 14; i++) {
    const d = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + i);
    if (d.getDay() === 0 || d.getDay() === 6) continue;
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    dias.push({
      fecha: `${d.getFullYear()}-${mm}-${dd}`,
      dia: d.toLocaleDateString("es-MX", { weekday: "short" }).replace(".", "").replace(/^./, (c) => c.toUpperCase()),
      num: d.getDate(),
      mes: d.toLocaleDateString("es-MX", { month: "long" }),
    });
  }
  return dias;
}

export default function Mentoria() {
  return (
    <div className={s.pagina}>
      <header className={s.cabeza}>
        <div className={s.barra}>
          <a href="/" className={s.logo}>
            <svg width="24" height="28" viewBox="0 0 30 34" aria-hidden="true">
              <path d="M24 2 6 18h9l-9 14 18-17h-9z" fill="none" stroke="var(--gold)" strokeWidth="2" strokeLinejoin="round" />
            </svg>
            TFX Academy
          </a>
          <div className={s.acciones}>
            <a href="/planes">Ver la sala</a>
            <Tema />
          </div>
        </div>
      </header>
      <main className={s.cuerpo}>
        <section className={s.info}>
          <span className={s.ceja}>Mentoría 1 a 1 · 3 meses</span>
          <h1>
            Tres meses trabajando <span style={{ color: "var(--gold)" }}>tu operativa</span> de cerca
          </h1>
          <p>
            Para quien quiere ir más rápido que con las clases grabadas. Revisamos tus operaciones, armamos tu plan y te preparamos para presentar pruebas de fondeo. La sala va incluida durante los tres meses.
          </p>
          <ol className={s.meses}>
            {MESES.map(([n, t, d]) => (
              <li key={n}>
                <span>{n}</span>
                <span>
                  <b>{t}</b>
                  <small>{d}</small>
                </span>
              </li>
            ))}
          </ol>
          <div className={s.cupo}>
            <b>Solo por aplicación · cupo limitado</b>
            <span>No todos entran. En la llamada hacemos tu diagnóstico y, si el programa es para ti, te presentamos la propuesta y la inversión.</span>
          </div>
          <p className={s.nota}>No prometemos resultados ni que vas a pasar una prueba de fondeo. Trabajamos tu proceso, tu gestión del riesgo y tu criterio.</p>
        </section>
        <Aplicacion dias={diasHabiles()} />
      </main>
      <footer className={s.pie}>
        <p>
          El trading de divisas, materias primas e índices con CFDs implica alto riesgo y puede causar la pérdida de todo o parte del capital. Los resultados pasados no garantizan resultados futuros. Contenido educativo, no asesoría de inversión personalizada.
        </p>
      </footer>
    </div>
  );
}
