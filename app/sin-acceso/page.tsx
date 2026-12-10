import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Marco, { type Seccion } from "@/components/sala/Marco";
import { miembro } from "@/lib/miembro";
import { fechaLarga } from "@/lib/sala";
import s from "./sin-acceso.module.css";

export const metadata: Metadata = { title: "Tu sala · TFX Academy" };
export const dynamic = "force-dynamic";

const LUGARES: Record<string, { seccion: Seccion; ceja: string; titulo: string; que: string; ruta: string }> = {
  terminal: { seccion: "Terminal", ceja: "Terminal", titulo: "Hoy", que: "la terminal", ruta: "/terminal" },
  academia: { seccion: "Academia", ceja: "Academia", titulo: "El programa profesional", que: "la academia", ruta: "/academia" },
  ideas: { seccion: "Ideas y reportes", ceja: "Ideas y reportes", titulo: "Biblioteca", que: "las ideas", ruta: "/ideas" },
  comunidad: { seccion: "Comunidad", ceja: "Comunidad", titulo: "Canales", que: "la comunidad", ruta: "/comunidad" },
  inicio: { seccion: "Inicio", ceja: "Inicio", titulo: "Tu sala", que: "tu sala", ruta: "/inicio" },
};

export default async function SinAcceso({ searchParams }: { searchParams: Promise<{ lugar?: string }> }) {
  const { lugar = "inicio" } = await searchParams;
  const L = LUGARES[lugar] ?? LUGARES.inicio;
  const m = await miembro(`/sin-acceso?lugar=${lugar}`);
  if (m.sala.tipo === "activa") redirect(L.ruta);

  const sala = m.sala;
  const rechazado = sala.tipo === "rechazado";
  const fecha = sala.tipo !== "sin-plan" && sala.periodoFin ? fechaLarga(sala.periodoFin) : null;

  let t1: string, t2: string, texto: string;
  if (rechazado) {
    t1 = "No pudimos cobrar";
    t2 = "tu sala";
    texto = `El banco rechazó el último cargo a tu tarjeta. Actualízala y vuelves a entrar a ${L.que} en ese momento.`;
  } else if (sala.tipo === "vencida") {
    t1 = "Tu sala";
    t2 = "venció";
    texto = `${fecha ? `Tu acceso terminó el ${fecha}. ` : ""}Renueva para volver a la terminal, la academia, las ideas y la comunidad.`;
  } else {
    t1 = "Activa tu";
    t2 = "sala";
    texto = "Tu cuenta está lista, pero todavía no tiene una sala pagada con este correo. Si ya pagaste con otro correo, escríbenos y lo juntamos.";
  }

  return (
    <Marco m={m} activo={L.seccion}>
      <div className={s.escena}>
        <div className={s.fondo} aria-hidden="true">
          <span>{L.ceja}</span>
          <span>{L.titulo}</span>
          <span />
        </div>
        <section className={s.caja} role="dialog" aria-labelledby="sa-t">
          <span className={s.donde}>
            {L.ceja} · {L.titulo}
          </span>
          <h1 id="sa-t">
            {t1} <span style={{ color: "var(--gold)" }}>{t2}</span>
          </h1>
          <p>{texto}</p>
          {rechazado ? (
            <div className={s.botones}>
              <form action="/api/portal" method="post">
                <button type="submit" className={s.principal}>
                  Actualizar mi tarjeta
                </button>
              </form>
              <a className={s.secundario} href="/planes">
                Pagar con otra tarjeta ahora
              </a>
            </div>
          ) : (
            <div className={s.botones}>
              <a className={s.principal} href="/planes?plan=anual">
                <span>{sala.tipo === "vencida" ? "Renovar" : "Entrar"} con el anual · $2,000 al mes</span>
                <small>Un pago de $24,000 · ahorras $4,800</small>
              </a>
              <a className={s.secundario} href="/planes?plan=mensual">
                {sala.tipo === "vencida" ? "Renovar" : "Entrar"} mes a mes · $2,400
              </a>
            </div>
          )}
          <div className={s.pie}>Tu avance, tus notas y tu ruta se quedan guardados. Al pagar sigues donde te quedaste.</div>
        </section>
      </div>
    </Marco>
  );
}
