import { meta, textos } from "@/lib/idioma-servidor";
import Marco from "@/components/sala/Marco";
import Vacio from "@/components/sala/Vacio";
import ListaMaterial from "@/components/sala/ListaMaterial";
import { miembro } from "@/lib/miembro";
import { supabaseServidor } from "@/lib/supabase/server";
import { temario } from "@/lib/academia";
import { materiales, vista } from "@/lib/material";
import s from "../academia.module.css";

export const generateMetadata = () => meta(["Material de estudio · TFX Academy", "Study material · TFX Academy"]);
export const dynamic = "force-dynamic";

export default async function MaterialDeEstudio() {
  const { t } = await textos();
  const m = await miembro("/academia/material", "academia");
  const supabase = await supabaseServidor();
  const [{ lecciones }, todo] = await Promise.all([temario(supabase), materiales()]);

  const titulo = (
    <>
      {t("Material de", "Study")} <span style={{ color: "var(--gold)" }}>{t("estudio", "material")}</span>
    </>
  );

  if (todo.length === 0) {
    return (
      <Marco m={m} activo="Academia" ceja={t("Academia", "Academy")} titulo={titulo}>
        <Vacio titulo={t("Estamos subiendo el material", "We're uploading the material")}>{t("En cuanto esté listo, aquí vas a encontrar los PDF y las hojas de Excel de cada lección para descargarlos.", "As soon as it's ready, you'll find the PDFs and Excel sheets for each lesson here to download.")}</Vacio>
      </Marco>
    );
  }

  const porLeccion = lecciones.map((l) => ({ l, lista: todo.filter((x) => x.lecciones.includes(l.orden)) })).filter((x) => x.lista.length);
  const generales = todo.filter((x) => x.lecciones.length === 0);
  const grupos = [...new Set(generales.map((x) => x.grupo ?? t("Recursos", "Resources")))];

  return (
    <Marco m={m} activo="Academia" ceja={t("Academia", "Academy")} titulo={titulo}>
      <p className={s.intro}>
        {t("Los PDF de cada clase y las hojas de Excel con los datos para practicar. También los tienes en la pestaña Material de cada lección.", "The PDFs for each lesson and the Excel sheets with data to practice with. You'll also find them in each lesson's Material tab.")}{" "}
        <a href="/academia" className={s.enlace}>
          {t("Volver al programa", "Back to the program")}
        </a>
      </p>

      <nav className={s.matIndice} aria-label={t("Secciones del material", "Material sections")}>
        <a href="#por-leccion">{t("Por lección", "By lesson")}</a>
        {grupos.map((g) => (
          <a key={g} href={`#${encodeURIComponent(g)}`}>
            {g}
          </a>
        ))}
      </nav>

      <section className={s.matSeccion} id="por-leccion" aria-labelledby="t-por-leccion">
        <h2 id="t-por-leccion" className={s.matH2}>
          {t("Por lección", "By lesson")}
        </h2>
        {porLeccion.map(({ l, lista }) => (
          <div key={l.id} className={s.matBloque}>
            <a className={s.matCab} href={`/academia/${l.orden}`}>
              <span className={s.filaN}>{String(l.orden).padStart(2, "0")}</span>
              <span className={s.filaTxt}>
                <b>{l.titulo}</b>
                <span>{l.codigo} · {t("Ir a la lección", "Go to the lesson")}</span>
              </span>
            </a>
            <ListaMaterial lista={lista.map(vista)} />
          </div>
        ))}
      </section>

      {grupos.map((g) => (
        <section key={g} className={s.matSeccion} id={encodeURIComponent(g)} aria-label={g}>
          <h2 className={s.matH2}>{g}</h2>
          <ListaMaterial lista={generales.filter((x) => (x.grupo ?? t("Recursos", "Resources")) === g).map(vista)} />
        </section>
      ))}
    </Marco>
  );
}
