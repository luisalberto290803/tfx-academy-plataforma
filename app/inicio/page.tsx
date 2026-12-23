import { meta, textos } from "@/lib/idioma-servidor";
import { redirect } from "next/navigation";
import Marco from "@/components/sala/Marco";
import { miembro } from "@/lib/miembro";
import { fechaHoraCdmx, proximoDato } from "@/lib/datos-terminal";
import type { Onboarding } from "@/lib/rutas";
import { supabaseServidor } from "@/lib/supabase/server";
import { fechaCorta, riesgo, ultimaIdea } from "@/lib/publicaciones";
import { pct, programa, temario } from "@/lib/academia";
import { reloj } from "@/lib/stream";
import { sesionesVivo } from "@/lib/vivo";
import { youtubeId } from "@/lib/comunidad";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { hace } from "@/lib/comunidad";
import { canales } from "@/lib/canales";
import s from "./inicio.module.css";

export const generateMetadata = () => meta(["Inicio · TFX Academy", "Home · TFX Academy"]);
export const dynamic = "force-dynamic";

export default async function Inicio() {
  const { t, idioma } = await textos();
  const PROGRAMA = programa(idioma);
  const m = await miembro("/inicio");
  if (m.sala.tipo !== "activa") redirect("/sin-acceso?lugar=inicio");
  // La primera vez, la bienvenida arma su ruta. Si la omitió, no se vuelve a insistir.
  const ob = m.user.user_metadata?.onboarding as Onboarding | undefined;
  if (!ob?.completado && !ob?.omitido) redirect("/bienvenida");
  const supabase = await supabaseServidor();
  const nombreCanal = new Map((await canales()).lista.map((c) => [c.slug, c.nombre]));
  const [dato, idea, curso, sesiones, { data: temas }] = await Promise.all([
    proximoDato(idioma),
    ultimaIdea(supabase),
    temario(supabase),
    sesionesVivo(supabase),
    supabase.from("hilos").select("id, canal, titulo, autor, respuestas, ultima_actividad").order("ultima_actividad", { ascending: false }).limit(3),
  ]);
  const sig = curso.siguiente;
  const sesionAviso = sesiones.vivo ?? sesiones.proxima;
  const enYoutube = !!sesiones.vivo && !!youtubeId(sesiones.vivo.enlace);
  const banner = sesionAviso?.banner ? (await supabaseAdmin().storage.from("comunidad").createSignedUrl(sesionAviso.banner, 3600)).data?.signedUrl ?? null : null;
  const enSig = sig ? curso.avance.get(sig.id) : undefined;
  const nombre = m.nombre.split(" ")[0];

  return (
    <Marco
      m={m}
      activo="Inicio"
      ceja={t("Inicio", "Home")}
      cuadricula
      titulo={<>{t("Hola,", "Hi,")} <span style={{ color: "var(--gold)" }}>{nombre || t("de nuevo", "welcome back")}</span></>}
      acciones={<a className="btn" href="/terminal" style={{ padding: "13px 22px", fontSize: 15 }}>{t("Abrir la terminal", "Open the terminal")}</a>}
    >
      {sesiones.vivo ? (
        <section className={s.vivo} aria-label={t("Sesión en vivo", "Live session")}>
          {banner && (
            <a href={`/en-vivo/${sesiones.vivo.id}`} className={s.banner}>
              <img src={banner} alt={sesiones.vivo.titulo} />
            </a>
          )}
          <div>
            <span className={s.k}>{t("Estamos en vivo", "We're live")}</span>
            <b>{sesiones.vivo.titulo}</b>
            <span>
              {t("Empezó", "Started")} {fechaHoraCdmx(sesiones.vivo.inicia, idioma)}. {enYoutube ? t("Se ve dentro de la terminal, con el chat al lado.", "Watch it inside the terminal, with the chat alongside.") : t("Entra con tu cuenta de la sala.", "Sign in with your room account.")}
            </span>
          </div>
          <a href={`/en-vivo/${sesiones.vivo.id}`}>{enYoutube ? t("Ver en vivo", "Watch live") : t("Entrar a la sesión", "Join the session")}</a>
        </section>
      ) : sesiones.proxima ? (
        <section className={s.proxima} aria-label={t("Próxima sesión en vivo", "Next live session")}>
          {banner && (
            <span className={s.banner}>
              <img src={banner} alt={sesiones.proxima.titulo} />
            </span>
          )}
          <span>
            {t("Próxima sesión en vivo", "Next live session")}: <b>{sesiones.proxima.titulo}</b> · {fechaHoraCdmx(sesiones.proxima.inicia, idioma)}
          </span>
        </section>
      ) : null}

      <div className={s.fila}>
        <section className={s.idea}>
          <span className={s.k}>{t("Idea de la semana", "Idea of the week")}{idea ? ` · ${fechaCorta(idea.publicado_en, idioma)}` : ""}</span>
          {idea ? (
            <>
              <h2>{idea.titulo}</h2>
              {idea.resumen && <p>{idea.resumen}</p>}
              <a href={`/ideas?p=p-${idea.id}`} style={{ color: "#FFD249", fontWeight: 700, textDecoration: "none" }}>
                {t("Leer la idea", "Read the idea")}{idea.pares.length ? ` · ${idea.pares.join(" · ")}` : ""}
              </a>
            </>
          ) : (
            <>
              <h2>{t("Todavía no hay una idea publicada aquí", "No idea has been published here yet")}</h2>
              <p>{t("La idea de la semana aparece en este lugar en cuanto se publica, con el par, el contexto macro y los niveles que estamos vigilando.", "The idea of the week appears here as soon as it's published, with the pair, the macro context and the levels we're watching.")}</p>
            </>
          )}
          <p className={s.riesgo}>{riesgo(idioma)}</p>
        </section>
        <section className={s.dato}>
          <span className={s.k}>{t("Próximo dato fuerte", "Next big release")}</span>
          {dato ? (
            <>
              <b>{dato.nombre}</b>
              <p>
                {fechaHoraCdmx(dato.fecha, idioma)}
                {dato.consenso ? ` · ${t("consenso", "consensus")} ${dato.consenso}` : ""}
                {dato.previo ? ` · ${t("previo", "previous")} ${dato.previo}` : ""}
              </p>
            </>
          ) : (
            <p>{t("La agenda de la terminal no tiene datos fuertes próximos por ahora.", "The terminal's calendar has no big releases coming up right now.")}</p>
          )}
          <p>{t("Sale de la agenda de la terminal, con consenso y escenarios.", "From the terminal's calendar, with consensus and scenarios.")}</p>
          <a href="/terminal#catalizador">{t("Ver en Catalizador", "See it in Catalyst")}</a>
        </section>
      </div>

      <section className={s.bloque}>
        <div className={s.bloqueCab}>
          <h2>{t("Sigue donde te quedaste", "Pick up where you left off")}</h2>
          <a href="/academia">{t("Ver academia", "See academy")}</a>
        </div>
        {curso.lecciones.length === 0 ? (
          <div className={s.vacio}>
            <b>{t("Las clases están por llegar", "The lessons are on their way")}</b>
            {t("Estamos subiendo el programa. Cuando abras tu primera lección, aquí verás en qué clase te quedaste y cuánto llevas.", "We're uploading the program. Once you open your first lesson, you'll see here where you left off and how far along you are.")}
          </div>
        ) : sig ? (
          <a className={s.vacio} href={`/academia/${sig.orden}`} style={{ textDecoration: "none", borderStyle: "solid", display: "block" }}>
            <b>
              {sig.codigo} · {sig.titulo}
            </b>
            {PROGRAMA.nombre} · {t(`${curso.vistas} de ${curso.lecciones.length} lecciones vistas`, `${curso.vistas} of ${curso.lecciones.length} lessons watched`)} ({pct(curso.vistas, curso.lecciones.length)}%)
            {enSig && enSig.segundos > 30 ? ` · ${t("Te quedaste en", "You left off at")} ${reloj(enSig.segundos)}` : curso.vistas === 0 ? t(" · Empieza por aquí", " · Start here") : ""}
          </a>
        ) : (
          <div className={s.vacio}>
            <b>{t("Terminaste el", "You finished the")} {PROGRAMA.nombre}</b>
            {t(`Viste las ${curso.lecciones.length} lecciones. Puedes repasar cualquiera desde la academia.`, `You watched all ${curso.lecciones.length} lessons. You can review any of them from the academy.`)}
          </div>
        )}
      </section>

      <section className={s.bloque}>
        <div className={s.bloqueCab}>
          <h2>{t("En la comunidad", "In the community")}</h2>
          <a href="/comunidad">{t("Ir a la comunidad", "Go to the community")}</a>
        </div>
        {temas && temas.length > 0 ? (
          temas.map((x) => (
            <a key={x.id} className={s.vacio} href={`/comunidad?c=${x.canal}&h=${x.id}`} style={{ textDecoration: "none", borderStyle: "solid", display: "block" }}>
              <b>{x.titulo}</b># {nombreCanal.get(x.canal) ?? x.canal} · {x.autor} · {x.respuestas} {x.respuestas === 1 ? t("respuesta", "reply") : t("respuestas", "replies")} · {hace(x.ultima_actividad, idioma)}
            </a>
          ))
        ) : (
          <div className={s.vacio}>
            <b>{t("Todavía no hay temas", "No topics yet")}</b>
            {t("Abre el primero en la comunidad: comparte tu análisis o pregunta lo que no te quede claro.", "Start the first one in the community: share your analysis or ask about anything that isn't clear.")}
          </div>
        )}
      </section>
    </Marco>
  );
}
