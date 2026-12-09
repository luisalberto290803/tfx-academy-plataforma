import type { Metadata } from "next";
import Elegir from "./Elegir";
import s from "./planes.module.css";
import { Rayo } from "../acceso/Marca";

export const metadata: Metadata = { title: "Planes · TFX Academy" };

export default async function Planes({ searchParams }: { searchParams: Promise<{ plan?: string; error?: string }> }) {
  const { plan, error } = await searchParams;
  return (
    <main className={s.pagina}>
      <div className={s.barra}>
        <a href="/" className={s.logo}>
          <Rayo size={22} />
          TFX Academy
        </a>
        <a href="/acceso" style={{ fontWeight: 600 }}>
          Ya tengo cuenta
        </a>
      </div>
      {error && (
        <div role="alert" className={s.alerta}>
          No pudimos abrir el pago. Intenta de nuevo en un momento y, si sigue, escríbenos.
        </div>
      )}
      <Elegir inicial={plan === "mensual" ? "mensual" : "anual"} />
      <p className={s.riesgo}>
        El trading de divisas, materias primas e índices con CFDs implica alto riesgo y puede causar la pérdida de todo o
        parte del capital. Los resultados pasados no garantizan resultados futuros. Contenido educativo, no asesoría de
        inversión personalizada.
      </p>
    </main>
  );
}
