import { meta } from "@/lib/idioma-servidor";
import { miembro } from "@/lib/miembro";
import type { Onboarding } from "@/lib/rutas";
import Recorrido from "./Recorrido";

export const generateMetadata = () => meta(["Bienvenida · TFX Academy", "Welcome · TFX Academy"]);
export const dynamic = "force-dynamic";

export default async function Bienvenida() {
  const m = await miembro("/bienvenida", "terminal");
  const meta = m.user.user_metadata ?? {};
  const previo = (meta.onboarding as Onboarding | undefined)?.respuestas ?? {};
  return <Recorrido nombre={m.nombre.split(" ")[0]} previas={previo} avisosPrevios={{ ideas: true, semanal: true, vivo: true, comunidad: true, ...((meta.avisos as Record<string, boolean>) ?? {}) }} />;
}
