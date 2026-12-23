import { meta, textos } from "@/lib/idioma-servidor";
import { redirect } from "next/navigation";
import Marco from "@/components/sala/Marco";
import { miembro } from "@/lib/miembro";
import { supabaseServidor } from "@/lib/supabase/server";
import { programa, temario } from "@/lib/academia";
import { fechaLarga } from "@/lib/sala";
import { Calificar, Imprimir } from "./Acciones";
import a from "../academia.module.css";
import s from "./fin.module.css";

export const generateMetadata = () => meta(["Terminaste el programa · TFX Academy", "You finished the program · TFX Academy"]);
export const dynamic = "force-dynamic";

export default async function Fin() {
  const { t, idioma } = await textos();
  const PROGRAMA = programa(idioma);
  const m = await miembro("/academia/fin", "academia");
  const supabase = await supabaseServidor();
  const { lecciones, vistas, total } = await temario(supabase);
  // La pantalla solo existe para quien vio todas las lecciones.
  if (!lecciones.length || vistas < lecciones.length) redirect("/academia");

  const [{ data: prog }, { count: notas }, { count: preguntas }, { data: cal }] = await Promise.all([
    supabase.from("progreso").select("vista_en").eq("vista", true).order("vista_en", { ascending: false }).limit(1),
    supabase.from("notas").select("leccion_id", { count: "exact", head: true }).neq("texto", ""),
    supabase.from("preguntas").select("id", { count: "exact", head: true }).eq("user_id", m.user.id),
    supabase.from("calificaciones").select("nota, comentario").maybeSingle(),
  ]);
  const terminado = prog?.[0]?.vista_en ?? new Date().toISOString();
  const horas = Math.round(total / 360) / 10;

  return (
    <Marco
      m={m}
      activo="Academia"
      ceja={t("Programa terminado", "Program completed")}
      titulo={
        <>
          {t("Terminaste el", "You finished the")} <span style={{ color: "var(--gold)" }}>{PROGRAMA.nombre}</span>
        </>
      }
    >
      <p className={a.intro}>{t(`Viste las ${lecciones.length} lecciones. Lo que sigue es usarlo todos los días: la terminal está armada con lo mismo que aprendiste aquí.`, `You watched all ${lecciones.length} lessons. What comes next is using it every day: the terminal is built on the same things you learned here.`)}</p>

      <div className={s.datos}>
        <div className={s.dato}>
          <span>{t("Lecciones", "Lessons")}</span>
          <b>
            {vistas} {t("de", "of")} {lecciones.length}
          </b>
        </div>
        <div className={s.dato}>
          <span>{t("Horas de video", "Hours of video")}</span>
          <b>{horas} h</b>
        </div>
        <div className={s.dato}>
          <span>{t("Notas guardadas", "Saved notes")}</span>
          <b>{notas ?? 0}</b>
        </div>
        <div className={s.dato}>
          <span>{t("Preguntas que hiciste", "Questions you asked")}</span>
          <b>{preguntas ?? 0}</b>
        </div>
      </div>

      <div className={s.dos}>
        <section className={s.sigue}>
          <h2>{t("Lo que sigue", "What's next")}</h2>
          <p>{t("El programa te da el criterio. Ahora toca aplicarlo con el dato de cada semana.", "The program gives you the judgment. Now it's time to apply it to each week's data.")}</p>
          <a className={s.paso} href="/terminal">
            <i>1</i>
            <span>
              <b>{t("Lee la terminal antes de cada sesión", "Read the terminal before every session")}</b>
              {t("El sesgo macro, la agenda y el posicionamiento, con los mismos indicadores que viste en clase.", "The macro bias, the calendar and positioning, with the same indicators you saw in class.")}
            </span>
          </a>
          <a className={s.paso} href="/ideas">
            <i>2</i>
            <span>
              <b>{t("Compara tu lectura con las ideas de la semana", "Compare your reading with the week's ideas")}</b>
              {t("Arma tu análisis primero y luego revisa la idea publicada para ver qué se te pasó.", "Build your own analysis first, then check the published idea to see what you missed.")}
            </span>
          </a>
          <a className={s.paso} href="/comunidad">
            <i>3</i>
            <span>
              <b>{t("Comparte tu análisis en la comunidad", "Share your analysis in the community")}</b>
              {t("Antes y después de operar. Es la forma más rápida de detectar errores de lectura.", "Before and after trading. It's the fastest way to catch mistakes in your reading.")}
            </span>
          </a>
          <a className={s.paso} href="/mentoria">
            <i>4</i>
            <span>
              <b>{t("Si vas por una cuenta fondeada, aplica a la mentoría", "If you're going for a funded account, apply for mentoring")}</b>
              {t("Tres meses uno a uno con revisión de tus operaciones.", "Three months one-on-one, with a review of your trades.")}
            </span>
          </a>
        </section>

        <section className={s.const}>
          <h2>{t("Tu constancia", "Your certificate")}</h2>
          <div className={s.hoja}>
            <svg width="28" height="32" viewBox="0 0 30 34" aria-hidden="true">
              <path d="M24 2 6 18h9l-9 14 18-17h-9z" fill="none" stroke="#987700" strokeWidth="2" strokeLinejoin="round" />
            </svg>
            <small>{t("TFX Academy otorga esta constancia a", "TFX Academy awards this certificate to")}</small>
            <strong>{m.nombre || m.user.email}</strong>
            <span>
              {t(`por terminar el ${PROGRAMA.nombre}, ${lecciones.length} lecciones y ${horas} horas de clase`, `for completing the ${PROGRAMA.nombre}, ${lecciones.length} lessons and ${horas} hours of class`)} · {fechaLarga(terminado, idioma)}
            </span>
          </div>
          <div className={a.botones}>
            <Imprimir className={a.btnOro} />
            {!m.nombre && (
              <a className={a.btnLinea} href="/cuenta">
                {t("Poner mi nombre completo", "Add my full name")}
              </a>
            )}
          </div>
          <p className={s.nota}>
            {t("Constancia de finalización del programa. No es un título oficial ni una certificación profesional.", "Certificate of completion of the program. It is not an official degree or a professional certification.")}
            {!m.nombre ? t(" Agrega tu nombre en Mi cuenta para que aparezca en lugar de tu correo.", " Add your name in My account so it appears instead of your email.") : ""}
          </p>
        </section>
      </div>

      <Calificar nota={cal?.nota ?? 0} comentario={cal?.comentario ?? ""} />

      <p className={s.pie}>
        {t("¿Quieres repasar?", "Want to review?")} <a href="/academia">{t("Volver al temario", "Back to the lessons")}</a> · <a href="/terminal">{t("Abrir la terminal", "Open the terminal")}</a>
      </p>
    </Marco>
  );
}
