import { meta, textos } from "@/lib/idioma-servidor";
import { redirect } from "next/navigation";
import Marco from "@/components/sala/Marco";
import { miembro } from "@/lib/miembro";
import Velas from "@/components/Velas";
import { fechaHoraCdmx, proximoDato, velasDe } from "@/lib/datos-terminal";
import type { Onboarding } from "@/lib/rutas";
import { supabaseServidor } from "@/lib/supabase/server";
import { fechaCorta, riesgo, ultimaIdea } from "@/lib/publicaciones";
import { programa, temario } from "@/lib/academia";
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
  const par = idea?.pares[0];
  const velas = par ? await velasDe(par) : [];
  // Módulos del programa: 15, 6 y 9 clases. Solo se dibujan con el temario completo.
  const modulos = curso.lecciones.length === 30 ? [curso.lecciones.slice(0, 15), curso.lecciones.slice(15, 21), curso.lecciones.slice(21)] : [];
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
      titulo={<>{t("Hola,", "Hi,")} <span style={{ color: "var(--gold)" }}>{nombre || t("de nuevo", "welcome back")}</span></>}
      acciones={<a className="btn" href="/terminal">{t("Abrir la terminal", "Open the terminal")}</a>}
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
              {velas.length > 0 && <Velas filas={velas} w={820} h={320} idioma={idioma} alt={t(`Velas diarias de ${par}, últimas semanas`, `Daily candles for ${par}, recent weeks`)} />}
              <a href={`/ideas?p=p-${idea.id}`}>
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
          <div className={s.avance}>
            <span className={s.k}>{PROGRAMA.nombre}</span>
            <h3>
              {t("Llevas", "You've watched")} <span style={{ color: "var(--gold)" }}>{t(`${curso.vistas} de ${curso.lecciones.length} clases`, `${curso.vistas} of ${curso.lecciones.length} lessons`)}</span>
            </h3>
            {modulos.length > 0 && (
              <div className={s.modulos}>
                {modulos.map((ls, i) => {
                  const v = ls.filter((l) => curso.avance.get(l.id)?.vista).length;
                  return (
                    <div key={i} style={{ flex: `${ls.length} 1 ${ls.length * 17 + 20}px` }}>
                      <div className={s.clases} role="img" aria-label={t(`${v} de ${ls.length} clases vistas`, `${v} of ${ls.length} lessons watched`)}>
                        {ls.map((l) => (
                          <i key={l.id} className={curso.avance.get(l.id)?.vista ? s.vista : undefined} />
                        ))}
                      </div>
                      <span>
                        <b>{t("Módulo", "Module")} {i + 1}</b> {v} {t("de", "of")} {ls.length}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
            <a href={`/academia/${sig.orden}`}>
              <span>
                <b>
                  {sig.codigo} · {sig.titulo}
                </b>{" "}
                {enSig && enSig.segundos > 30 ? `${t("Te quedaste en", "You left off at")} ${reloj(enSig.segundos)}` : ""}
              </span>
              <b>{curso.vistas === 0 && !(enSig && enSig.segundos > 30) ? t("Empezar", "Start") : t("Continuar la clase", "Continue the lesson")}</b>
            </a>
          </div>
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
          <div className={s.temas}>
            {temas.map((x) => (
              <a key={x.id} href={`/comunidad?c=${x.canal}&h=${x.id}`}>
                <b>{x.titulo}</b>
                <span>
                  {nombreCanal.get(x.canal) ?? x.canal} · {x.autor} · {x.respuestas} {x.respuestas === 1 ? t("respuesta", "reply") : t("respuestas", "replies")} · {hace(x.ultima_actividad, idioma)}
                </span>
              </a>
            ))}
          </div>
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
