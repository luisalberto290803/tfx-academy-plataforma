import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Marco from "@/components/sala/Marco";
import { miembro } from "@/lib/miembro";
import { fechaHoraCdmx, proximoDato } from "@/lib/datos-terminal";
import type { Onboarding } from "@/lib/rutas";
import { supabaseServidor } from "@/lib/supabase/server";
import { fechaCorta, ultimaIdea } from "@/lib/publicaciones";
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
  const [dato, idea] = await Promise.all([proximoDato(), ultimaIdea(await supabaseServidor())]);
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
        <div className={s.vacio}>
          <b>Tus cursos aparecen aquí</b>
          Estamos pasando los cursos a la plataforma. Cuando abras tu primera lección, aquí verás en qué clase te quedaste y cuánto llevas.
        </div>
      </section>

      <section className={s.bloque}>
        <div className={s.bloqueCab}>
          <h2>En la comunidad</h2>
          <a href="/comunidad">Ir a la comunidad</a>
        </div>
        <div className={s.vacio}>
          <b>La comunidad abre aquí más adelante</b>
          Mientras tanto, la conversación de la sala sigue en Discord.
        </div>
      </section>
    </Marco>
  );
}
