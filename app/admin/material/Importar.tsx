"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import s from "../admin.module.css";

// Copia uno por uno los archivos pendientes desde Drive y va mostrando el avance.
export default function Importar({ pendientes }: { pendientes: { id: number; nombre: string }[] }) {
  const router = useRouter();
  const [corriendo, setCorriendo] = useState(false);
  const [hechos, setHechos] = useState(0);
  const [fallas, setFallas] = useState<string[]>([]);

  const empezar = async () => {
    setCorriendo(true);
    setHechos(0);
    setFallas([]);
    for (const p of pendientes) {
      try {
        const r = await fetch("/api/admin/material/importar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: p.id }) });
        const j = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string };
        if (!j.ok) setFallas((f) => [...f, `${p.nombre}: ${j.error ?? `error ${r.status}`}`]);
      } catch {
        setFallas((f) => [...f, `${p.nombre}: sin conexión`]);
      }
      setHechos((n) => n + 1);
    }
    setCorriendo(false);
    router.refresh();
  };

  if (!pendientes.length) return null;
  return (
    <div className={s.caja2}>
      <h2>Archivos por copiar desde Drive</h2>
      <p className={s.notaForma}>
        Hay {pendientes.length} archivos registrados que todavía no están en la plataforma. Se copian uno por uno; deja esta página abierta mientras termina.
      </p>
      {corriendo || hechos ? (
        <p className={s.notaForma} aria-live="polite">
          {hechos} de {pendientes.length} copiados{corriendo ? "…" : "."}
        </p>
      ) : null}
      {fallas.length > 0 && (
        <ul className={s.notaForma}>
          {fallas.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      )}
      <div className={s.acciones2}>
        <button type="button" className={s.btnOro} onClick={empezar} disabled={corriendo}>
          {corriendo ? "Copiando…" : "Copiar desde Drive"}
        </button>
      </div>
    </div>
  );
}
