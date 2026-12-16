import type { Miembro } from "@/lib/miembro";
import { estadoPlan, nombrePlan } from "@/lib/miembro";
import Tema from "@/components/Tema";
import Plegar from "./Plegar";
import s from "./sala.module.css";

export const SECCIONES = [
  ["Inicio", "/inicio"],
  ["Terminal", "/terminal"],
  ["Academia", "/academia"],
  ["Ideas y reportes", "/ideas"],
  ["Comunidad", "/comunidad"],
  ["Mi cuenta", "/cuenta"],
] as const;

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
export default function Marco({ m, activo, ceja, titulo, acciones, cuadricula, children }: Props) {
  const plan = estadoPlan(m.sala);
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
        <nav className={s.menu} aria-label="Menú del miembro">
          {SECCIONES.map(([t, href]) => (
            <a key={href} href={href} className={`${s.item} ${t === activo ? s.itemOn : ""}`} aria-current={t === activo ? "page" : undefined}>
              <i aria-hidden="true" />
              {t}
            </a>
          ))}
          {m.rol && (
            <a href="/admin" className={s.item}>
              <i aria-hidden="true" />
              Administración
            </a>
          )}
        </nav>
        <div className={s.plan}>
          <span>Tu plan · {plan.corto}</span>
          <b>{nombrePlan(m.sala)}</b>
          {plan.nota && <span>{plan.nota}</span>}
          <a href="/cuenta">{m.sala.tipo === "activa" ? "Administrar mi plan" : "Ver mi cuenta"}</a>
        </div>
        <form action="/salir" method="post" className={s.salir}>
          <button type="submit">Cerrar sesión</button>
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
            <Tema />
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}
