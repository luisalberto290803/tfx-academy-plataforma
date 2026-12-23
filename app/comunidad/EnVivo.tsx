"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTextos } from "@/components/Idioma";
import s from "./comunidad.module.css";

const CADA = 4000; // milisegundos entre consultas mientras la pestaña está a la vista

// Hace que la comunidad se vea en vivo: pregunta cada pocos segundos si hay mensajes nuevos y, si los hay, vuelve a
// dibujar la página sin recargarla (lo escrito en el cuadro de texto se conserva). Si el miembro estaba al final de
// la conversación, la baja al mensaje nuevo; si estaba leyendo más arriba, le muestra un botón para bajar.
export default function EnVivo({ canal, hilo, ultimo }: { canal: string; hilo: number | null; ultimo: number }) {
  const { t } = useTextos();
  const router = useRouter();
  const visto = useRef({ aqui: ultimo, todos: 0 });
  const abajo = useRef(true);
  const [nuevos, setNuevos] = useState(0);

  // Al llegar mensajes nuevos (cambia `ultimo`), bajar si el miembro ya estaba abajo.
  // Al abrir la conversación del canal se empieza abajo, como en un chat; en un tema se empieza por el título.
  const primera = useRef(true);
  useEffect(() => {
    if (ultimo > visto.current.aqui) visto.current.aqui = ultimo;
    const alAbrir = primera.current;
    primera.current = false;
    if (alAbrir && hilo) return;
    if (!abajo.current) return;
    // Dentro de la caja de mensajes se baja solo esa caja (sin mover la página).
    const c = document.getElementById("convMsgs");
    if (c && getComputedStyle(c).overflowY !== "visible") c.scrollTop = c.scrollHeight;
    else document.getElementById(`m${ultimo}`)?.scrollIntoView({ block: "nearest" });
  }, [ultimo, hilo]);

  useEffect(() => {
    const caja = () => {
      const c = document.getElementById("convMsgs");
      return c && c.scrollHeight > c.clientHeight + 2 && getComputedStyle(c).overflowY !== "visible" ? c : null;
    };
    const cercaDelFinal = () => {
      const c = caja();
      return c ? c.scrollTop + c.clientHeight >= c.scrollHeight - 200 : window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 320;
    };
    const alMover = () => {
      abajo.current = cercaDelFinal();
      if (abajo.current) setNuevos(0);
    };
    alMover();
    window.addEventListener("scroll", alMover, { passive: true });
    const contenedor = document.getElementById("convMsgs");
    contenedor?.addEventListener("scroll", alMover, { passive: true });

    let vivo = true;
    let espera: ReturnType<typeof setTimeout> | undefined;
    const revisar = async () => {
      if (!vivo) return;
      if (document.visibilityState === "visible") {
        try {
          const r = await fetch(`/api/comunidad/ultimo?c=${encodeURIComponent(canal)}${hilo ? `&h=${hilo}` : ""}`, { cache: "no-store" });
          if (r.ok) {
            const d = (await r.json()) as { aqui: number; todos: number };
            const primera = visto.current.todos === 0;
            const hayAqui = d.aqui > visto.current.aqui;
            const hayFuera = !primera && d.todos > visto.current.todos;
            if (hayAqui && !cercaDelFinal()) setNuevos((n) => n + 1);
            visto.current = { aqui: Math.max(d.aqui, visto.current.aqui), todos: d.todos };
            if (hayAqui || hayFuera) router.refresh();
          }
        } catch {
          // sin conexión: se intenta en la siguiente vuelta
        }
      }
      espera = setTimeout(revisar, CADA);
    };
    espera = setTimeout(revisar, CADA);
    const alVolver = () => {
      if (document.visibilityState === "visible") {
        clearTimeout(espera);
        revisar();
      }
    };
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      vivo = false;
      clearTimeout(espera);
      window.removeEventListener("scroll", alMover);
      contenedor?.removeEventListener("scroll", alMover);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, [canal, hilo, router]);

  if (!nuevos) return null;
  return (
    <button
      type="button"
      className={s.nuevosAviso}
      onClick={() => {
        document.getElementById(`m${visto.current.aqui}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
        setNuevos(0);
      }}
    >
      {nuevos === 1 ? t("1 mensaje nuevo", "1 new message") : t(`${nuevos} mensajes nuevos`, `${nuevos} new messages`)} · {t("bajar", "scroll down")}
    </button>
  );
}
