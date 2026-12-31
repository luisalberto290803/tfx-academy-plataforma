import Rayo from "@/components/Rayo";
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
  ["Comunidad", "/comunidad", "Community"],
  ["Mi cuenta", "/cuenta", "My account"],
] as const;

export type Seccion = (typeof SECCIONES)[number][0];

type Props = {
  m: Miembro;
  activo: Seccion;
  ceja?: string;
  titulo?: React.ReactNode;
  acciones?: React.ReactNode;
  children: React.ReactNode;
};

// Marco de las pantallas del miembro: menú lateral, tarjeta del plan y cabecera con modo día.
export default async function Marco({ m, activo, ceja, titulo, acciones, children }: Props) {
  const { t, idioma } = await textos();
  const plan = estadoPlan(m.sala, idioma);
  return (
    <div className={s.marco}>
      <aside className={s.lado}>
        <div className={s.ladoCabeza}>
        <a className={s.marca} href="/inicio">
          <Rayo ancho={20} />
          <span>TFX Academy<small>{t("La sala", "The room")}</small></span>
        </a>
        <Plegar className={s.plegar} />
        </div>
        <nav className={s.menu} aria-label={t("Menú del miembro", "Member menu")}>
          {SECCIONES.map(([clave, href, en]) => (
            <a key={href} href={href} className={`${s.item} ${clave === activo ? s.itemOn : ""}`} aria-current={clave === activo ? "page" : undefined}>
              {t<string>(clave, en)}
            </a>
          ))}
          {m.rol && (
            <a href="/admin" className={s.item}>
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
      <main className={s.cuerpo}>
        <div className={s.regla}>
          <span className={s.ceja}>{ceja}</span>
          <div className={s.acciones}>
            <SelectorIdioma />
            <Tema />
          </div>
        </div>
        {(titulo || acciones) && (
          <div className={s.cabeza}>
            {titulo ? <h1 className={s.titulo}>{titulo}</h1> : <span />}
            {acciones && <div className={s.acciones}>{acciones}</div>}
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
