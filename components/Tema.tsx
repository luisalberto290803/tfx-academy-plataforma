"use client";

import { useEffect, useState } from "react";
import { useTextos } from "@/components/Idioma";

// Botón de modo día / noche. Guarda la elección en el navegador (la misma que usa la terminal).
export default function Tema({ className }: { className?: string }) {
  const { t } = useTextos();
  const [tema, setTema] = useState<"dark" | "light">("dark");
  useEffect(() => {
    const t = document.documentElement.dataset.theme;
    if (t === "light" || t === "dark") setTema(t);
  }, []);
  const cambiar = () => {
    const n = tema === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = n;
    try {
      localStorage.setItem("tfx-tema", n);
      localStorage.setItem("tfx-theme", n);
    } catch {}
    setTema(n);
  };
  const etiqueta = tema === "dark" ? t("Cambiar a modo día", "Switch to light mode") : t("Cambiar a modo noche", "Switch to dark mode");
  return (
    <button type="button" onClick={cambiar} aria-label={etiqueta} title={etiqueta} className={className ?? "tema"}>
      {tema === "dark" ? (
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      )}
    </button>
  );
}
