import { redirect } from "next/navigation";
import { meta, textos } from "@/lib/idioma-servidor";
import Marco from "@/components/sala/Marco";
import { miembro } from "@/lib/miembro";
import { riesgo } from "@/lib/publicaciones";
import { analizar } from "@/lib/bitacora/analisis";
import { operacionesDemo } from "@/lib/bitacora/demo";
import { iaLista } from "@/lib/bitacora/ia";
import Tablero from "./Tablero";
import s from "./bitacora.module.css";

export const generateMetadata = () => meta(["Bitácora · TFX Academy", "Journal · TFX Academy"]);
export const dynamic = "force-dynamic";

// Bitácora del alumno. Por ahora solo la ve el equipo, con una cuenta de ejemplo: falta la conexión con MetaTrader.
export default async function Bitacora() {
  const { t, idioma } = await textos();
  const m = await miembro("/bitacora");
  if (!m.rol) redirect("/inicio");
  const ops = operacionesDemo();
  const a = analizar(ops);

  return (
    <Marco m={m} activo="Bitácora" ceja={t("Bitácora", "Journal")} titulo={<>{t("Lo que dicen", "What your")} <span style={{ color: "var(--gold)" }}>{t("tus operaciones", "trades say")}</span></>}>
      <p className={s.aviso}>
        <b>{t("Cuenta de ejemplo", "Sample account")}</b> {t("Operaciones inventadas. Solo la ve el equipo.", "Made-up trades. Only the team can see this.")}
      </p>
      <Tablero a={a} ops={ops} ia={iaLista()} />
      <p className={s.riesgo}>{riesgo(idioma)}</p>
    </Marco>
  );
}
