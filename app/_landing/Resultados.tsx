import {
  testimonios,
  urlImagen,
  urlVideo,
  type Testimonio,
} from "@/lib/testimonios";
import s from "./landing.module.css";

// "Resultados de la comunidad": videos, resultados destacados y capturas (Administración → Testimonios).
// Los videos van con preload="none": solo se descargan cuando alguien les da play.

const Img = ({ t, alt }: { t: Testimonio; alt: string }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img
    src={urlImagen(t) ?? ""}
    alt={alt}
    width={t.imagen_ancho ?? undefined}
    height={t.imagen_alto ?? undefined}
    loading="lazy"
    decoding="async"
  />
);

const pie = (t: Testimonio) => [t.nombre, t.fecha].filter(Boolean).join(" · ");

export default async function Resultados() {
  const todos = await testimonios();
  if (!todos.length) return null;
  const videos = todos.filter((t) => t.tipo === "video" && t.video_key);
  const destacados = todos.filter((t) => t.tipo === "destacado");
  const capturas = todos.filter((t) => t.tipo === "captura");

  return (
    <section id="resultados" className={s.seccion}>
      <div className={s.dentro}>
        <div className={s.resCab}>
          <div className={s.cabSec}>
            <span className={s.ceja}>Resultados de la comunidad</span>
            <h2 className={s.h2}>
              Lo que comparten los{" "}
              <span style={{ color: "var(--gold)" }}>miembros de la sala</span>
            </h2>
            <p className={s.intro}>
              Pruebas de fondeo pasadas y operaciones cerradas, tal como las
              publicaron en el canal de resultados.
            </p>
          </div>
          <a className={s.cta} href="#precios">
            Entrar a la sala
          </a>
        </div>

        {(videos.length > 0 || destacados.length > 0) && (
          <div
            className={
              videos.length > 0 && videos.length <= 2 ? s.resFila : s.resPila
            }
          >
            {videos.length > 0 && (
              <div className={s.videos}>
                {videos.map((t) => (
                  <figure key={t.id} className={s.video}>
                    <video
                      controls
                      preload="none"
                      playsInline
                      poster={urlImagen(t) ?? undefined}
                      aria-label={`Testimonio de ${t.nombre}`}
                    >
                      <source src={urlVideo(t) ?? ""} type="video/mp4" />
                    </video>
                    <figcaption>
                      <b>{t.nombre}</b>
                      {t.frase && <span>{t.frase}</span>}
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}

            {destacados.length > 0 && (
              <div
                className={
                  videos.length > 0 && videos.length <= 2
                    ? s.destCol
                    : s.destacados
                }
              >
                {destacados.map((t) => (
                  <figure key={t.id} className={s.destacado}>
                    <Img
                      t={t}
                      alt={`${t.frase || "Resultado"} de ${t.nombre}`}
                    />
                    <figcaption>
                      {t.etiqueta && <small>{t.etiqueta}</small>}
                      {t.frase && <b>{t.frase}</b>}
                      <span>{pie(t)}</span>
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}
          </div>
        )}

        {capturas.length > 0 && (
          <div className={s.capturas}>
            {capturas.map((t) => (
              <figure key={t.id} className={s.captura}>
                <Img t={t} alt={`${t.frase || "Resultado"} de ${t.nombre}`} />
                <figcaption>
                  {t.frase && <b>{t.frase}</b>}
                  <span>{pie(t)}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        )}

        <p className={s.avisoRes}>
          Resultados individuales publicados por miembros de la sala,
          compartidos con su permiso. El trading de divisas, materias primas e
          índices con CFDs implica alto riesgo y puede causar la pérdida de todo
          o parte del capital. Los resultados pasados no garantizan resultados
          futuros. Contenido educativo, no asesoría de inversión personalizada.
        </p>
      </div>
    </section>
  );
}
