import type { Metadata } from "next";
import Elegir from "./Elegir";
import s from "./planes.module.css";
import { Rayo } from "../acceso/Marca";
import { supabaseServidor } from "@/lib/supabase/server";
import { corteManual, fechaLarga } from "@/lib/sala";

export const metadata: Metadata = { title: "Planes · TFX Academy" };

export default async function Planes({ searchParams }: { searchParams: Promise<{ plan?: string; error?: string }> }) {
  const { plan, error } = await searchParams;
  const supabase = await supabaseServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const corte = user ? await corteManual(supabase) : null;
  const diferido = corte && Date.parse(corte) - Date.now() > 49 * 3600 * 1000;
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
      {corte && (
        <div role="status" className={s.alerta} style={{ borderColor: "var(--gold)", background: "var(--gold-wash)", color: "var(--ink)" }}>
          {diferido
            ? `Tu acceso actual llega hasta el ${fechaLarga(corte)}. Si agregas tu tarjeta ahora, no se te cobra nada hoy: el primer cobro es ese día y la sala sigue sin cortes.`
            : `Tu acceso actual termina el ${fechaLarga(corte)}. Elige tu plan para seguir en la sala sin cortes.`}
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
