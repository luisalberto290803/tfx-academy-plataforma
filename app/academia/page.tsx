import type { Metadata } from "next";
import Marco from "@/components/sala/Marco";
import Vacio from "@/components/sala/Vacio";
import { miembro } from "@/lib/miembro";

export const metadata: Metadata = { title: "Academia · TFX Academy" };
export const dynamic = "force-dynamic";

export default async function Academia() {
  const m = await miembro("/academia", "academia");
  return (
    <Marco m={m} activo="Academia" ceja="Academia" titulo={<>Tus <span style={{ color: "var(--gold)" }}>cursos</span></>}>
      <Vacio titulo="Los cursos se están pasando a la plataforma">
        Aquí vas a ver tu ruta, cada curso con sus lecciones y tu avance. Mientras terminamos la mudanza, los cursos siguen disponibles en la sala anterior con tu mismo acceso.
      </Vacio>
    </Marco>
  );
}
