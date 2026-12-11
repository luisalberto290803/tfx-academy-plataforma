import { youtubeId } from "@/lib/comunidad";
import s from "./comunidad.module.css";

const URL_RE = /(https?:\/\/[^\s<>"]+[^\s<>".,;:!?)\]])/g;

// Texto de un mensaje: respeta saltos de línea, vuelve clicables los links y muestra los videos de YouTube.
export default function Texto({ texto }: { texto: string }) {
  const partes = texto.split(URL_RE);
  const videos = [...new Set((texto.match(URL_RE) ?? []).map(youtubeId).filter((x): x is string => !!x))].slice(0, 2);
  return (
    <>
      <p className={s.texto}>
        {partes.map((p, i) =>
          i % 2 === 1 ? (
            <a key={i} href={p} target="_blank" rel="noopener noreferrer nofollow ugc">
              {p.length > 70 ? `${p.slice(0, 67)}…` : p}
            </a>
          ) : (
            <span key={i}>{p}</span>
          ),
        )}
      </p>
      {videos.map((id) => (
        <div key={id} className={s.yt}>
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`}
            title="Video de YouTube"
            loading="lazy"
            allow="accelerometer; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        </div>
      ))}
    </>
  );
}
