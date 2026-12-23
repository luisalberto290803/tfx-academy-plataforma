"use client";

import { useState } from "react";
import { useTextos } from "@/components/Idioma";
import s from "@/app/ideas/ideas.module.css";

// Video de YouTube que no carga nada de YouTube hasta que alguien le da play (la página no se hace lenta).
export default function YouTube({ id, titulo }: { id: string; titulo: string }) {
  const { t } = useTextos();
  const [activo, setActivo] = useState(false);
  if (activo)
    return (
      <div className={s.video}>
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={titulo}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      </div>
    );
  return (
    <button type="button" className={`${s.video} ${s.videoPortada}`} onClick={() => setActivo(true)} aria-label={`${t("Reproducir", "Play")}: ${titulo}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" />
      <span aria-hidden="true">▶</span>
    </button>
  );
}
