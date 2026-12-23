"use client";

import { useState } from "react";
import { useTextos } from "@/components/Idioma";
import { calificar } from "../acciones";
import s from "./fin.module.css";

export function Imprimir({ className }: { className: string }) {
  const { t } = useTextos();
  return (
    <button type="button" className={className} onClick={() => window.print()}>
      {t("Descargar PDF", "Download PDF")}
    </button>
  );
}

export function Calificar({ nota: inicial, comentario: comInicial }: { nota: number; comentario: string }) {
  const { t } = useTextos();
  const [nota, setNota] = useState(inicial);
  const [comentario, setComentario] = useState(comInicial);
  const [estado, setEstado] = useState("");

  const guardar = async (n: number, c: string) => {
    setEstado(t("Guardando…", "Saving…"));
    const ok = await calificar(n, c);
    setEstado(ok ? t("Gracias, lo leemos todo.", "Thanks, we read everything.") : t("No se pudo guardar. Intenta de nuevo.", "We couldn't save that. Try again."));
  };

  return (
    <section className={s.califica} aria-label={t("Califica el programa", "Rate the program")}>
      <b>{nota ? t(`Le diste ${nota} de 5. ¿Qué le cambiarías?`, `You gave it ${nota} out of 5. What would you change?`) : t("¿Qué tan útil te fue el programa?", "How useful was the program for you?")}</b>
      <div className={s.notas} role="group" aria-label={t("Calificación del 1 al 5", "Rating from 1 to 5")}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            aria-label={t(`${n} de 5`, `${n} out of 5`)}
            aria-pressed={n === nota}
            className={`${s.num} ${n === nota ? s.numOn : ""}`}
            onClick={() => {
              setNota(n);
              void guardar(n, comentario);
            }}
          >
            {n}
          </button>
        ))}
      </div>
      {nota > 0 && (
        <>
          <label htmlFor="com" className={s.estado}>
            {t("Comentario opcional", "Optional comment")}
          </label>
          <textarea id="com" className={s.area} rows={3} maxLength={2000} value={comentario} onChange={(e) => setComentario(e.target.value)} />
          <div className={s.fila}>
            <button type="button" className="btn" style={{ padding: "11px 18px", fontSize: 15 }} onClick={() => guardar(nota, comentario)}>
              {t("Enviar comentario", "Send comment")}
            </button>
            <span className={s.estado} role="status">
              {estado}
            </span>
          </div>
        </>
      )}
    </section>
  );
}
