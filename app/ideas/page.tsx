import type { Metadata } from "next";
import Marco from "@/components/sala/Marco";
import Vacio from "@/components/sala/Vacio";
import { miembro } from "@/lib/miembro";

export const metadata: Metadata = { title: "Ideas y reportes · TFX Academy" };
export const dynamic = "force-dynamic";

export default async function Ideas() {
  const m = await miembro("/ideas", "ideas");
  return (
    <Marco m={m} activo="Ideas y reportes" ceja="Ideas y reportes" titulo={<>Ideas de la <span style={{ color: "var(--gold)" }}>semana</span></>}>
      <Vacio titulo="Todavía no hay ideas publicadas aquí" accion={<a href="/terminal#reportes" style={{ fontWeight: 600 }}>Ver los reportes en la terminal</a>}>
        Cada idea y cada reporte aparecen en esta página en cuanto se publican, con su nivel, el contexto macro y el aviso de riesgo. Por ahora los reportes viven en la biblioteca de la terminal.
      </Vacio>
      <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: "var(--faint)" }}>
        El trading de divisas, materias primas e índices con CFDs implica alto riesgo y puede causar la pérdida de todo o parte del capital. Los resultados pasados no garantizan resultados futuros. Contenido educativo, no asesoría de inversión personalizada.
      </p>
    </Marco>
  );
}
