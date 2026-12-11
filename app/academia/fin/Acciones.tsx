"use client";

import { useState } from "react";
import { calificar } from "../acciones";
import s from "./fin.module.css";

export function Imprimir({ className }: { className: string }) {
  return (
    <button type="button" className={className} onClick={() => window.print()}>
      Descargar PDF
    </button>
  );
}

export function Calificar({ nota: inicial, comentario: comInicial }: { nota: number; comentario: string }) {
  const [nota, setNota] = useState(inicial);
  const [comentario, setComentario] = useState(comInicial);
  const [estado, setEstado] = useState("");

  const guardar = async (n: number, c: string) => {
    setEstado("Guardando…");
    const ok = await calificar(n, c);
    setEstado(ok ? "Gracias, lo leemos todo." : "No se pudo guardar. Intenta de nuevo.");
  };

  return (
    <section className={s.califica} aria-label="Califica el programa">
      <b>{nota ? `Le diste ${nota} de 5. ¿Qué le cambiarías?` : "¿Qué tan útil te fue el programa?"}</b>
      <div className={s.notas} role="group" aria-label="Calificación del 1 al 5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            aria-label={`${n} de 5`}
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
            Comentario opcional
          </label>
          <textarea id="com" className={s.area} rows={3} maxLength={2000} value={comentario} onChange={(e) => setComentario(e.target.value)} />
          <div className={s.fila}>
            <button type="button" className="btn" style={{ padding: "11px 18px", fontSize: 15 }} onClick={() => guardar(nota, comentario)}>
              Enviar comentario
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
