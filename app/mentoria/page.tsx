import { meta, textos } from "@/lib/idioma-servidor";
import Tema from "@/components/Tema";
import SelectorIdioma from "@/components/Idioma";
import { riesgo } from "@/lib/publicaciones";
import { region, type Idioma, type T } from "@/lib/idioma";
import Aplicacion from "./Aplicacion";
import s from "./mentoria.module.css";

export const generateMetadata = () => meta(["Mentoría 1 a 1 · TFX Academy", "1-on-1 mentoring · TFX Academy"], ["Tres meses trabajando tu operativa de cerca. Solo por aplicación y después de una llamada de diagnóstico.", "Three months working closely on your trading. By application only, after an assessment call."]);
export const dynamic = "force-dynamic";

const meses = (t: T) => [
  ["01", t("Diagnóstico y plan", "Assessment and plan"), t("Revisamos tus operaciones y tu gestión del riesgo, y armamos tu plan de trabajo.", "We review your trades and your risk management, and build your work plan.")],
  ["02", t("Operativa con contexto macro", "Trading with macro context"), t("Aplicas la terminal y el análisis macro a tus pares, con revisión semanal de tus operaciones.", "You apply the terminal and macro analysis to your pairs, with a weekly review of your trades.")],
  ["03", t("Preparación para fondeo", "Prop firm preparation"), t("Simulamos las reglas de una prueba y ajustamos tu proceso hasta que lo puedas repetir.", "We simulate the rules of a challenge and adjust your process until you can repeat it.")],
];

// Próximos 5 días hábiles en horario de Ciudad de México, empezando mañana.
function diasHabiles(idioma: Idioma) {
  const dias: { fecha: string; dia: string; num: number; mes: string }[] = [];
  const hoy = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Mexico_City" }));
  for (let i = 1; dias.length < 5 && i < 14; i++) {
    const d = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + i);
    if (d.getDay() === 0 || d.getDay() === 6) continue;
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    dias.push({
      fecha: `${d.getFullYear()}-${mm}-${dd}`,
      dia: d.toLocaleDateString(region(idioma), { weekday: "short" }).replace(".", "").replace(/^./, (c) => c.toUpperCase()),
      num: d.getDate(),
      mes: d.toLocaleDateString(region(idioma), { month: "long" }),
    });
  }
  return dias;
}

export default async function Mentoria() {
  const { t, idioma } = await textos();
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
            <a href="/planes">{t("Ver la sala", "See the room")}</a>
            <SelectorIdioma />
            <Tema />
          </div>
        </div>
      </header>
      <main className={s.cuerpo}>
        <section className={s.info}>
          <span className={s.ceja}>{t("Mentoría 1 a 1 · 3 meses", "1-on-1 mentoring · 3 months")}</span>
          <h1>
            {t("Tres meses trabajando", "Three months working closely on")} <span style={{ color: "var(--gold)" }}>{t("tu operativa", "your trading")}</span>{t(" de cerca", "")}
          </h1>
          <p>
            {t("Para quien quiere ir más rápido que con las clases grabadas. Revisamos tus operaciones, armamos tu plan y te preparamos para presentar pruebas de fondeo. La sala va incluida durante los tres meses.", "For anyone who wants to move faster than with recorded lessons. We review your trades, build your plan and prepare you for prop firm challenges. The room is included for all three months.")}
          </p>
          <ol className={s.meses}>
            {meses(t).map(([n, nombre, d]) => (
              <li key={n}>
                <span>{n}</span>
                <span>
                  <b>{nombre}</b>
                  <small>{d}</small>
                </span>
              </li>
            ))}
          </ol>
          <div className={s.cupo}>
            <b>{t("Solo por aplicación · cupo limitado", "By application only · limited spots")}</b>
            <span>{t("No todos entran. En la llamada hacemos tu diagnóstico y, si el programa es para ti, te presentamos la propuesta y la inversión.", "Not everyone gets in. On the call we do your assessment and, if the program is right for you, we present the proposal and the cost.")}</span>
          </div>
          <p className={s.nota}>{t("No prometemos resultados ni que vas a pasar una prueba de fondeo. Trabajamos tu proceso, tu gestión del riesgo y tu criterio.", "We don't promise results or that you'll pass a prop firm challenge. We work on your process, your risk management and your judgment.")}</p>
        </section>
        <Aplicacion dias={diasHabiles(idioma)} />
      </main>
      <footer className={s.pie}>
        <p>
          {riesgo(idioma)}
        </p>
      </footer>
    </div>
  );
}
