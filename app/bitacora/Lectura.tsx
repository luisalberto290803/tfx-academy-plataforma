"use client";

import { useState, useTransition } from "react";
import { useTextos } from "@/components/Idioma";
import type { Lectura as L } from "@/lib/bitacora/ia";
import { pedirLectura } from "./acciones";
import s from "./bitacora.module.css";

export default function Lectura({ lista }: { lista: boolean }) {
  const { t } = useTextos();
  const [r, setR] = useState<{ lectura?: L; error?: string }>({});
  const [leyendo, empezar] = useTransition();
  return (
    <section className={s.panel} aria-live="polite">
      <h2>{t("Lectura con IA", "AI review")}</h2>
      {r.lectura ? (
        <>
          <p className={s.texto}>{r.lectura.resumen}</p>
          <ol className={s.cambios}>
            {r.lectura.cambios.map((c) => (
              <li key={c.titulo}>
                <b>{c.titulo}</b>
                <span>{c.texto}</span>
              </li>
            ))}
          </ol>
          <p className={s.pregunta}>{r.lectura.pregunta}</p>
        </>
      ) : (
        <p className={s.texto}>
          {lista
            ? t("La IA lee estos resultados y te dice en qué enfocarte la próxima semana.", "The AI reads these results and tells you what to focus on next week.")
            : t("Aquí va el resumen de la IA con lo que conviene cambiar la próxima semana. Falta conectar la llave.", "The AI summary with what to change next week goes here. The key isn't connected yet.")}
        </p>
      )}
      {r.error && <p className={s.error}>{r.error}</p>}
      {lista && !r.lectura && (
        <button type="button" className="btn" style={{ alignSelf: "flex-start" }} disabled={leyendo} onClick={() => empezar(async () => setR(await pedirLectura()))}>
          {leyendo ? t("Leyendo tus operaciones…", "Reading your trades…") : t("Pedir lectura", "Get review")}
        </button>
      )}
    </section>
  );
}
