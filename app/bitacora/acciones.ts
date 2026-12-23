"use server";

import { textos } from "@/lib/idioma-servidor";
import { miembro } from "@/lib/miembro";
import { analizar } from "@/lib/bitacora/analisis";
import { operacionesDemo } from "@/lib/bitacora/demo";
import { iaLista, leerConIA, type Lectura } from "@/lib/bitacora/ia";

// Mientras no haya cuentas conectadas, solo el equipo la puede pedir y siempre sobre la cuenta de ejemplo.
export async function pedirLectura(): Promise<{ lectura?: Lectura; error?: string }> {
  const { t, idioma } = await textos();
  const m = await miembro("/bitacora");
  if (!m.rol || !iaLista()) return { error: t("La lectura con IA todavía no está disponible.", "The AI review isn't available yet.") };
  try {
    return { lectura: await leerConIA(analizar(operacionesDemo()), idioma) };
  } catch (e) {
    console.error("bitacora: lectura con IA", e instanceof Error ? e.message : e);
    return { error: t("No pudimos hacer la lectura. Intenta de nuevo en unos minutos.", "We couldn't finish the review. Try again in a few minutes.") };
  }
}
