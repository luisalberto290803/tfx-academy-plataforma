import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Marco from "@/components/sala/Marco";
import { miembro } from "@/lib/miembro";
import { fechaHoraCdmx, proximoDato } from "@/lib/datos-terminal";
import type { Onboarding } from "@/lib/rutas";
import { supabaseServidor } from "@/lib/supabase/server";
import { fechaCorta, ultimaIdea } from "@/lib/publicaciones";
import { PROGRAMA, pct, temario } from "@/lib/academia";
import { reloj } from "@/lib/stream";
import { sesionesVivo } from "@/lib/vivo";
import { youtubeId } from "@/lib/comunidad";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { hace } from "@/lib/comunidad";
import { canales } from "@/lib/canales";
import s from "./inicio.module.css";

export const metadata: Metadata = { title: "Inicio · TFX Academy" };
export const dynamic = "force-dynamic";

const RIESGO =
  "El trading de divisas, materias primas e índices con CFDs implica alto riesgo y puede causar la pérdida de todo o parte del capital. Los resultados pasados no garantizan resultados futuros. Contenido educativo, no asesoría de inversión personalizada.";

export default async function Inicio() {
  const m = await miembro("/inicio");
  if (m.sala.tipo !== "activa") redirect("/sin-acceso?lugar=inicio");
  // La primera vez, la bienvenida arma su ruta. Si la omitió, no se vuelve a insistir.
  const ob = m.user.user_metadata?.onboarding as Onboarding | undefined;
  if (!ob?.completado && !ob?.omitido) redirect("/bienvenida");
  const supabase = await supabaseServidor();
  const nombreCanal = new Map((await canales()).lista.map((c) => [c.slug, c.nombre]));
  const [dato, idea, curso, sesiones, { data: temas }] = await Promise.all([
    proximoDato(),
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
      ceja="Inicio"
      cuadricula
      titulo={nombre ? <>Hola, <span style={{ color: "var(--gold)" }}>{nombre}</span></> : <>Hola, <span style={{ color: "var(--gold)" }}>de nuevo</span></>}
      acciones={<a className="btn" href="/terminal" style={{ padding: "13px 22px", fontSize: 15 }}>Abrir la terminal</a>}
    >
      {sesiones.vivo ? (
        <section className={s.vivo} aria-label="Sesión en vivo">
          {banner && (
            <a href={`/en-vivo/${sesiones.vivo.id}`} className={s.banner}>
              <img src={banner} alt={sesiones.vivo.titulo} />
            </a>
          )}
          <div>
            <span className={s.k}>Estamos en vivo</span>
            <b>{sesiones.vivo.titulo}</b>
            <span>
              Empezó {fechaHoraCdmx(sesiones.vivo.inicia)}. {enYoutube ? "Se ve dentro de la terminal, con el chat al lado." : "Entra con tu cuenta de la sala."}
            </span>
          </div>
          <a href={`/en-vivo/${sesiones.vivo.id}`}>{enYoutube ? "Ver en vivo" : "Entrar a la sesión"}</a>
        </section>
      ) : sesiones.proxima ? (
        <section className={s.proxima} aria-label="Próxima sesión en vivo">
          {banner && (
            <span className={s.banner}>
              <img src={banner} alt={sesiones.proxima.titulo} />
            </span>
          )}
          <span>
            Próxima sesión en vivo: <b>{sesiones.proxima.titulo}</b> · {fechaHoraCdmx(sesiones.proxima.inicia)}
          </span>
        </section>
      ) : null}

      <div className={s.fila}>
        <section className={s.idea}>
          <span className={s.k}>Idea de la semana{idea ? ` · ${fechaCorta(idea.publicado_en)}` : ""}</span>
          {idea ? (
            <>
              <h2>{idea.titulo}</h2>
              {idea.resumen && <p>{idea.resumen}</p>}
              <a href={`/ideas?p=p-${idea.id}`} style={{ color: "#FFD249", fontWeight: 700, textDecoration: "none" }}>
                Leer la idea{idea.pares.length ? ` · ${idea.pares.join(" · ")}` : ""}
              </a>
            </>
          ) : (
            <>
              <h2>Todavía no hay una idea publicada aquí</h2>
              <p>La idea de la semana aparece en este lugar en cuanto se publica, con el par, el contexto macro y los niveles que estamos vigilando.</p>
            </>
          )}
          <p className={s.riesgo}>{RIESGO}</p>
        </section>
        <section className={s.dato}>
          <span className={s.k}>Próximo dato fuerte</span>
          {dato ? (
            <>
              <b>{dato.nombre}</b>
              <p>
                {fechaHoraCdmx(dato.fecha)}
                {dato.consenso ? ` · consenso ${dato.consenso}` : ""}
                {dato.previo ? ` · previo ${dato.previo}` : ""}
              </p>
            </>
          ) : (
            <p>La agenda de la terminal no tiene datos fuertes próximos por ahora.</p>
          )}
          <p>Sale de la agenda de la terminal, con consenso y escenarios.</p>
          <a href="/terminal#catalizador">Ver en Catalizador</a>
        </section>
      </div>

      <section className={s.bloque}>
        <div className={s.bloqueCab}>
          <h2>Sigue donde te quedaste</h2>
          <a href="/academia">Ver academia</a>
        </div>
        {curso.lecciones.length === 0 ? (
          <div className={s.vacio}>
            <b>Las clases están por llegar</b>
            Estamos subiendo el {PROGRAMA.nombre}. Cuando abras tu primera lección, aquí verás en qué clase te quedaste y cuánto llevas.
          </div>
        ) : sig ? (
          <a className={s.vacio} href={`/academia/${sig.orden}`} style={{ textDecoration: "none", borderStyle: "solid", display: "block" }}>
            <b>
              {sig.codigo} · {sig.titulo}
            </b>
            {PROGRAMA.nombre} · {curso.vistas} de {curso.lecciones.length} lecciones vistas ({pct(curso.vistas, curso.lecciones.length)}%)
            {enSig && enSig.segundos > 30 ? ` · Te quedaste en ${reloj(enSig.segundos)}` : curso.vistas === 0 ? " · Empieza por aquí" : ""}
          </a>
        ) : (
          <div className={s.vacio}>
            <b>Terminaste el {PROGRAMA.nombre}</b>
            Viste las {curso.lecciones.length} lecciones. Puedes repasar cualquiera desde la academia.
          </div>
        )}
      </section>

      <section className={s.bloque}>
        <div className={s.bloqueCab}>
          <h2>En la comunidad</h2>
          <a href="/comunidad">Ir a la comunidad</a>
        </div>
        {temas && temas.length > 0 ? (
          temas.map((t) => (
            <a key={t.id} className={s.vacio} href={`/comunidad?c=${t.canal}&h=${t.id}`} style={{ textDecoration: "none", borderStyle: "solid", display: "block" }}>
              <b>{t.titulo}</b># {nombreCanal.get(t.canal) ?? t.canal} · {t.autor} · {t.respuestas} {t.respuestas === 1 ? "respuesta" : "respuestas"} · {hace(t.ultima_actividad)}
            </a>
          ))
        ) : (
          <div className={s.vacio}>
            <b>Todavía no hay temas</b>
            Abre el primero en la comunidad: comparte tu análisis o pregunta lo que no te quede claro.
          </div>
        )}
      </section>
    </Marco>
  );
}
