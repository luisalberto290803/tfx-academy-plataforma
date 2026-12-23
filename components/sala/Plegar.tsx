"use client";

import { useEffect, useState } from "react";
import { useTextos } from "@/components/Idioma";

// Botón para encoger o abrir el menú lateral. Guarda la elección en el navegador (la misma que usa la terminal).
export default function Plegar({ className }: { className?: string }) {
  const { t } = useTextos();
  const [corto, setCorto] = useState(false);
  useEffect(() => setCorto(document.documentElement.classList.contains("tfx-corto")), []);
  const cambiar = () => {
    const c = document.documentElement.classList.toggle("tfx-corto");
    try {
      localStorage.setItem("tfx-lado", c ? "corto" : "");
    } catch {}
    setCorto(c);
  };
  const etiqueta = corto ? t("Mostrar menú", "Show menu") : t("Ocultar menú", "Hide menu");
  return (
    <button type="button" onClick={cambiar} className={className} aria-label={etiqueta} title={etiqueta} aria-expanded={!corto}>
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M9 4v16" stroke="currentColor" strokeWidth="1.8" />
        <path d="m15.5 10-2 2 2 2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
