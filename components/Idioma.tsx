"use client";

import { createContext, useContext, useMemo } from "react";
import { traductor, type Idioma } from "@/lib/idioma";

const Contexto = createContext<Idioma>("es");

export function ProveedorIdioma({ idioma, children }: { idioma: Idioma; children: React.ReactNode }) {
  return <Contexto.Provider value={idioma}>{children}</Contexto.Provider>;
}

export function useTextos() {
  const idioma = useContext(Contexto);
  return useMemo(() => ({ idioma, t: traductor(idioma) }), [idioma]);
}

// Selector ES / EN. Es un formulario normal: la ruta /idioma guarda la elección y regresa a la misma página.
export default function SelectorIdioma() {
  const { idioma, t } = useTextos();
  return (
    <form action="/idioma" method="post" className="idioma" role="group" aria-label={t("Idioma", "Language")}>
      {(["es", "en"] as const).map((k) => (
        <button key={k} type="submit" name="idioma" value={k} lang={k} aria-pressed={k === idioma} aria-label={k === "es" ? "Español" : "English"}>
          {k.toUpperCase()}
        </button>
      ))}
    </form>
  );
}
