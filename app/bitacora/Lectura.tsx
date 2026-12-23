"use client";

import { useState, useTransition } from "react";
import { useTextos } from "@/components/Idioma";
import type { Lectura as L } from "@/lib/bitacora/ia";
import { pedirLectura } from "./acciones";
import s from "./bitacora.module.css";

// Botón que pide la lectura y la muestra ahí mismo. Solo aparece cuando la llave está conectada.
export default function Lectura() {
  const { t } = useTextos();
  const [r, setR] = useState<{ lectura?: L; error?: string }>({});
  const [leyendo, empezar] = useTransition();
  return (
    <div className={s.lectura} aria-live="polite">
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
        <button type="button" className="btn2" disabled={leyendo} onClick={() => empezar(async () => setR(await pedirLectura()))}>
          {leyendo ? t("Leyendo tus operaciones…", "Reading your trades…") : t("Pedir lectura con IA", "Get an AI review")}
        </button>
      )}
      {r.error && <p className={s.error}>{r.error}</p>}
    </div>
  );
}
