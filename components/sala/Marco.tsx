import type { Miembro } from "@/lib/miembro";
import { estadoPlan, nombrePlan } from "@/lib/miembro";
import Tema from "@/components/Tema";
import SelectorIdioma from "@/components/Idioma";
import { textos } from "@/lib/idioma-servidor";
import Plegar from "./Plegar";
import s from "./sala.module.css";

// Clave de la sección (la que recibe `activo`), dirección y nombre en inglés.
export const SECCIONES = [
  ["Inicio", "/inicio", "Home"],
  ["Terminal", "/terminal", "Terminal"],
  ["Academia", "/academia", "Academy"],
  ["Ideas y reportes", "/ideas", "Ideas and reports"],
  ["Bitácora", "/bitacora", "Journal"],
  ["Comunidad", "/comunidad", "Community"],
  ["Mi cuenta", "/cuenta", "My account"],
] as const;

// Secciones que todavía no se abren a los alumnos: en el menú solo las ve el equipo.
const SOLO_EQUIPO: readonly string[] = ["Bitácora"];

export type Seccion = (typeof SECCIONES)[number][0];

type Props = {
  m: Miembro;
  activo: Seccion;
  ceja?: string;
  titulo?: React.ReactNode;
  acciones?: React.ReactNode;
  cuadricula?: boolean;
  children: React.ReactNode;
};

// Marco de las pantallas del miembro: menú lateral, tarjeta del plan y cabecera con modo día.
export default async function Marco({ m, activo, ceja, titulo, acciones, cuadricula, children }: Props) {
  const { t, idioma } = await textos();
  const plan = estadoPlan(m.sala, idioma);
  return (
    <div className={s.marco}>
      <aside className={s.lado}>
        <div className={s.ladoCabeza}>
        <a className={s.marca} href="/inicio">
          <svg width="26" height="30" viewBox="0 0 30 34" aria-hidden="true">
            <path d="M24 2 6 18h9l-9 14 18-17h-9z" fill="none" stroke="var(--gold)" strokeWidth="2" strokeLinejoin="round" />
          </svg>
          <span>TFX Academy</span>
        </a>
        <Plegar className={s.plegar} />
        </div>
        <nav className={s.menu} aria-label={t("Menú del miembro", "Member menu")}>
          {SECCIONES.filter(([clave]) => m.rol || !SOLO_EQUIPO.includes(clave)).map(([clave, href, en]) => (
            <a key={href} href={href} className={`${s.item} ${clave === activo ? s.itemOn : ""}`} aria-current={clave === activo ? "page" : undefined}>
              <i aria-hidden="true" />
              {t<string>(clave, en)}
            </a>
          ))}
          {m.rol && (
            <a href="/admin" className={s.item}>
              <i aria-hidden="true" />
              {t("Administración", "Admin")}
            </a>
          )}
        </nav>
        <div className={s.plan}>
          <span>{t("Tu plan", "Your plan")} · {plan.corto}</span>
          <b>{nombrePlan(m.sala, idioma)}</b>
          {plan.nota && <span>{plan.nota}</span>}
          <a href="/cuenta">{m.sala.tipo === "activa" ? t("Administrar mi plan", "Manage my plan") : t("Ver mi cuenta", "See my account")}</a>
        </div>
        <form action="/salir" method="post" className={s.salir}>
          <button type="submit">{t("Cerrar sesión", "Sign out")}</button>
        </form>
      </aside>
      <main className={`${s.cuerpo} ${cuadricula ? s.cuadricula : ""}`}>
        <div className={s.cabeza}>
          {titulo ? (
            <div className={s.cabezaTxt}>
              {ceja && <span className={s.ceja}>{ceja}</span>}
              <h1 className={s.titulo}>{titulo}</h1>
            </div>
          ) : (
            <span />
          )}
          <div className={s.acciones}>
            {acciones}
            <SelectorIdioma />
            <Tema />
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}
