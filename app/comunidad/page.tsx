import type { Metadata } from "next";
import Marco from "@/components/sala/Marco";
import Vacio from "@/components/sala/Vacio";
import { miembro } from "@/lib/miembro";

export const metadata: Metadata = { title: "Comunidad · TFX Academy" };
export const dynamic = "force-dynamic";

export default async function Comunidad() {
  const m = await miembro("/comunidad", "comunidad");
  return (
    <Marco m={m} activo="Comunidad" ceja="Comunidad" titulo={<>La <span style={{ color: "var(--gold)" }}>comunidad</span></>}>
      <Vacio titulo="La comunidad abre aquí más adelante">
        Vamos a tener canales para preguntar, compartir operaciones y seguir el mercado con otros traders de la sala. Mientras tanto, la conversación sigue en Discord.
      </Vacio>
    </Marco>
  );
}
