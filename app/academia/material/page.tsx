import type { Metadata } from "next";
import Marco from "@/components/sala/Marco";
import Vacio from "@/components/sala/Vacio";
import ListaMaterial from "@/components/sala/ListaMaterial";
import { miembro } from "@/lib/miembro";
import { supabaseServidor } from "@/lib/supabase/server";
import { temario } from "@/lib/academia";
import { materiales, vista } from "@/lib/material";
import s from "../academia.module.css";

export const metadata: Metadata = { title: "Material de estudio · TFX Academy" };
export const dynamic = "force-dynamic";

export default async function MaterialDeEstudio() {
  const m = await miembro("/academia/material", "academia");
  const supabase = await supabaseServidor();
  const [{ lecciones }, todo] = await Promise.all([temario(supabase), materiales()]);

  const titulo = (
    <>
      Material de <span style={{ color: "var(--gold)" }}>estudio</span>
    </>
  );

  if (todo.length === 0) {
    return (
      <Marco m={m} activo="Academia" ceja="Academia" titulo={titulo}>
        <Vacio titulo="Estamos subiendo el material">En cuanto esté listo, aquí vas a encontrar los PDF y las hojas de Excel de cada lección para descargarlos.</Vacio>
      </Marco>
    );
  }

  const porLeccion = lecciones.map((l) => ({ l, lista: todo.filter((x) => x.lecciones.includes(l.orden)) })).filter((x) => x.lista.length);
  const generales = todo.filter((x) => x.lecciones.length === 0);
  const grupos = [...new Set(generales.map((x) => x.grupo ?? "Recursos"))];

  return (
    <Marco m={m} activo="Academia" ceja="Academia" titulo={titulo}>
      <p className={s.intro}>
        Los PDF de cada clase y las hojas de Excel con los datos para practicar. También los tienes en la pestaña Material de cada lección.{" "}
        <a href="/academia" className={s.enlace}>
          Volver al programa
        </a>
      </p>

      <nav className={s.matIndice} aria-label="Secciones del material">
        <a href="#por-leccion">Por lección</a>
        {grupos.map((g) => (
          <a key={g} href={`#${encodeURIComponent(g)}`}>
            {g}
          </a>
        ))}
      </nav>

      <section className={s.matSeccion} id="por-leccion" aria-labelledby="t-por-leccion">
        <h2 id="t-por-leccion" className={s.matH2}>
          Por lección
        </h2>
        {porLeccion.map(({ l, lista }) => (
          <div key={l.id} className={s.matBloque}>
            <a className={s.matCab} href={`/academia/${l.orden}`}>
              <span className={s.filaN}>{String(l.orden).padStart(2, "0")}</span>
              <span className={s.filaTxt}>
                <b>{l.titulo}</b>
                <span>{l.codigo} · Ir a la lección</span>
              </span>
            </a>
            <ListaMaterial lista={lista.map(vista)} />
          </div>
        ))}
      </section>

      {grupos.map((g) => (
        <section key={g} className={s.matSeccion} id={encodeURIComponent(g)} aria-label={g}>
          <h2 className={s.matH2}>{g}</h2>
          <ListaMaterial lista={generales.filter((x) => (x.grupo ?? "Recursos") === g).map(vista)} />
        </section>
      ))}
    </Marco>
  );
}
