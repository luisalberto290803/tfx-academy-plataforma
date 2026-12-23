import { meta, textos } from "@/lib/idioma-servidor";
import Marco from "@/components/sala/Marco";
import Vacio from "@/components/sala/Vacio";
import { miembro } from "@/lib/miembro";
import { supabaseServidor } from "@/lib/supabase/server";
import { pct, programa, temario } from "@/lib/academia";
import { duracionTexto, reloj } from "@/lib/stream";
import { materiales } from "@/lib/material";
import s from "./academia.module.css";

export const generateMetadata = () => meta(["Academia · TFX Academy", "Academy · TFX Academy"]);
export const dynamic = "force-dynamic";

export default async function Academia() {
  const { t, idioma } = await textos();
  const PROGRAMA = programa(idioma);
  const m = await miembro("/academia", "academia");
  const supabase = await supabaseServidor();
  const [{ lecciones, avance, vistas, siguiente, total, error }, material] = await Promise.all([temario(supabase), materiales()]);
  const conMaterial = new Map<number, number>();
  material.forEach((x) => x.lecciones.forEach((n) => conMaterial.set(n, (conMaterial.get(n) ?? 0) + 1)));

  const titulo = (
    <>
      {t("El programa", "The Professional")} <span style={{ color: "var(--gold)" }}>{t("profesional", "Program")}</span>
    </>
  );

  if (error || lecciones.length === 0) {
    return (
      <Marco m={m} activo="Academia" ceja={t("Academia", "Academy")} titulo={titulo}>
        <Vacio titulo={t("Estamos subiendo las clases", "We're uploading the lessons")}>
          {t("En cuanto estén listas, aquí vas a ver las lecciones del programa en orden, con tu avance guardado en cada una.", "As soon as they're ready, you'll see the program's lessons here in order, with your progress saved in each one.")}
        </Vacio>
      </Marco>
    );
  }

  const empezado = vistas > 0 || [...avance.values()].some((a) => a.segundos > 30);
  const p = pct(vistas, lecciones.length);

  return (
    <Marco m={m} activo="Academia" ceja={t("Academia", "Academy")} titulo={titulo}>
      <p className={s.intro}>{PROGRAMA.descripcion} {t("Las clases van en orden: avanza de arriba hacia abajo.", "The lessons go in order: work from top to bottom.")}</p>

      <section className={s.resumen} aria-label={t("Tu avance", "Your progress")}>
        <div className={s.resumenTxt}>
          <b>
            {t(`${vistas} de ${lecciones.length} lecciones vistas`, `${vistas} of ${lecciones.length} lessons watched`)}
          </b>
          <div className={s.barra} role="progressbar" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100} aria-label={t("Avance del programa", "Program progress")}>
            <i style={{ width: `${p}%` }} />
          </div>
          <span>
            {duracionTexto(total)} {t("de clases en total", "of lessons in total")}
            {siguiente && empezado ? ` · ${t("Te toca", "Up next:")} ${siguiente.codigo}, ${siguiente.titulo}` : ""}
          </span>
        </div>
        {siguiente ? (
          <a className={s.btnOro} href={`/academia/${siguiente.orden}`}>
            {empezado ? t("Continuar", "Continue") : t("Empezar el programa", "Start the program")}
          </a>
        ) : (
          <a className={s.btnOro} href="/academia/fin">
            {t("Ver tu constancia", "See your certificate")}
          </a>
        )}
      </section>

      {material.length > 0 && (
        <a className={s.matAcceso} href="/academia/material">
          <span>
            <b>{t("Material de estudio", "Study material")}</b>
            <small>{t(`${material.length} archivos: los PDF de cada clase y las hojas de Excel para practicar.`, `${material.length} files: the PDFs for each lesson and the Excel sheets to practice with.`)}</small>
          </span>
          <span className={s.filaCta}>{t("Ver material", "See material")}</span>
        </a>
      )}

      <ol className={s.lista} aria-label={t("Lecciones del programa", "Program lessons")}>
        {lecciones.map((l) => {
          const a = avance.get(l.id);
          const estado = a?.vista ? t("Vista", "Watched") : a && a.segundos > 30 ? `${t("Vas en", "You're at")} ${reloj(a.segundos)}` : "";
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
                {conMaterial.get(l.orden) ? <span className={s.filaMat}>{t("Con material", "With material")}</span> : null}
                {estado && <span className={`${s.filaEstado} ${a?.vista ? s.filaHecha : ""}`}>{a?.vista ? t("✓ Vista", "✓ Watched") : estado}</span>}
                <span className={s.filaCta}>{a?.vista ? t("Repasar", "Review") : a && a.segundos > 30 ? t("Continuar", "Continue") : t("Ver", "Watch")}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </Marco>
  );
}
