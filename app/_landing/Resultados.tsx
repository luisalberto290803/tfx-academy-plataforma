import {
  enIdioma,
  testimonios,
  urlImagen,
  urlVideo,
  type Testimonio,
} from "@/lib/testimonios";
import { textos } from "@/lib/idioma-servidor";
import { riesgo } from "@/lib/publicaciones";
import Cab from "./Cab";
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
  const [{ t: tr, idioma }, lista] = await Promise.all([textos(), testimonios()]);
  const todos = lista.map((x) => enIdioma(x, idioma));
  if (!todos.length) return null;
  const videos = todos.filter((t) => t.tipo === "video" && t.video_key);
  const destacados = todos.filter((t) => t.tipo === "destacado");
  const capturas = todos.filter((t) => t.tipo === "captura");

  return (
    <section id="resultados" className={s.seccion}>
      <div className={s.dentro}>
        <Cab tema={tr("Resultados", "Results")} sub={tr("De la comunidad", "From the community")} tipo={tr("Publicados con permiso", "Shared with permission")} />
        <div className={s.resCab}>
          <div className={s.cabSec}>
            <h2 className={s.h2}>
              {tr("Lo que comparten los", "What")}{" "}
              <span style={{ color: "var(--gold)" }}>{tr("miembros de la sala", "members of the room share")}</span>
            </h2>
            <p className={s.intro}>
              {tr("Pruebas de fondeo pasadas y operaciones cerradas, tal como las publicaron en el canal de resultados.", "Prop firm challenges passed and trades closed, just as they posted them in the results channel.")}
            </p>
          </div>
          <a className={s.cta} href="#precios">
            {tr("Entrar a la sala", "Join the room")}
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
                      aria-label={`${tr("Testimonio de", "Testimonial from")} ${t.nombre}`}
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
                      alt={`${t.frase || tr("Resultado", "Result")} · ${t.nombre}`}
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
                <Img t={t} alt={`${t.frase || tr("Resultado", "Result")} · ${t.nombre}`} />
                <figcaption>
                  {t.frase && <b>{t.frase}</b>}
                  <span>{pie(t)}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        )}

        <p className={s.avisoRes}>
          {tr("Resultados individuales publicados por miembros de la sala, compartidos con su permiso.", "Individual results posted by members of the room, shared with their permission.")} {riesgo(idioma)}
        </p>
      </div>
    </section>
  );
}
