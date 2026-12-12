import type { Metadata } from "next";
import Marco from "@/components/sala/Marco";
import Vacio from "@/components/sala/Vacio";
import { miembro } from "@/lib/miembro";
import { supabaseServidor } from "@/lib/supabase/server";
import { PROGRAMA, pct, temario } from "@/lib/academia";
import { duracionTexto, reloj } from "@/lib/stream";
import { materiales } from "@/lib/material";
import s from "./academia.module.css";

export const metadata: Metadata = { title: "Academia · TFX Academy" };
export const dynamic = "force-dynamic";

export default async function Academia() {
  const m = await miembro("/academia", "academia");
  const supabase = await supabaseServidor();
  const [{ lecciones, avance, vistas, siguiente, total, error }, material] = await Promise.all([temario(supabase), materiales()]);
  const conMaterial = new Map<number, number>();
  material.forEach((x) => x.lecciones.forEach((n) => conMaterial.set(n, (conMaterial.get(n) ?? 0) + 1)));

  const titulo = (
    <>
      El programa <span style={{ color: "var(--gold)" }}>profesional</span>
    </>
  );

  if (error || lecciones.length === 0) {
    return (
      <Marco m={m} activo="Academia" ceja="Academia" titulo={titulo}>
        <Vacio titulo="Estamos subiendo las clases">
          En cuanto estén listas, aquí vas a ver las lecciones del programa en orden, con tu avance guardado en cada una.
        </Vacio>
      </Marco>
    );
  }

  const empezado = vistas > 0 || [...avance.values()].some((a) => a.segundos > 30);
  const p = pct(vistas, lecciones.length);

  return (
    <Marco m={m} activo="Academia" ceja="Academia" titulo={titulo}>
      <p className={s.intro}>{PROGRAMA.descripcion} Las clases van en orden: avanza de arriba hacia abajo.</p>

      <section className={s.resumen} aria-label="Tu avance">
        <div className={s.resumenTxt}>
          <b>
            {vistas} de {lecciones.length} lecciones vistas
          </b>
          <div className={s.barra} role="progressbar" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100} aria-label="Avance del programa">
            <i style={{ width: `${p}%` }} />
          </div>
          <span>
            {duracionTexto(total)} de clases en total
            {siguiente && empezado ? ` · Te toca ${siguiente.codigo}, ${siguiente.titulo}` : ""}
          </span>
        </div>
        {siguiente ? (
          <a className={s.btnOro} href={`/academia/${siguiente.orden}`}>
            {empezado ? "Continuar" : "Empezar el programa"}
          </a>
        ) : (
          <a className={s.btnOro} href="/academia/fin">
            Ver tu constancia
          </a>
        )}
      </section>

      {material.length > 0 && (
        <a className={s.matAcceso} href="/academia/material">
          <span>
            <b>Material de estudio</b>
            <small>{material.length} archivos: los PDF de cada clase y las hojas de Excel para practicar.</small>
          </span>
          <span className={s.filaCta}>Ver material</span>
        </a>
      )}

      <ol className={s.lista} aria-label="Lecciones del programa">
        {lecciones.map((l) => {
          const a = avance.get(l.id);
          const estado = a?.vista ? "Vista" : a && a.segundos > 30 ? `Vas en ${reloj(a.segundos)}` : "";
          return (
            <li key={l.id}>
              <a className={s.fila} href={`/academia/${l.orden}`}>
                <span className={s.filaN}>{String(l.orden).padStart(2, "0")}</span>
                <span className={s.filaTxt}>
                  <b>{l.titulo}</b>
                  <span>
                    {l.codigo} · {duracionTexto(l.duracion)}
                  </span>
                </span>
                {conMaterial.get(l.orden) ? <span className={s.filaMat}>Con material</span> : null}
                {estado && <span className={`${s.filaEstado} ${a?.vista ? s.filaHecha : ""}`}>{a?.vista ? "✓ Vista" : estado}</span>}
                <span className={s.filaCta}>{a?.vista ? "Repasar" : a && a.segundos > 30 ? "Continuar" : "Ver"}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </Marco>
  );
}
