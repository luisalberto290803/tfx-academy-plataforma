import { meta } from "@/lib/idioma-servidor";
import Marca from "../Marca";
import NuevaClave from "./NuevaClave";
import s from "../acceso.module.css";

export const generateMetadata = () => meta(["Contraseña nueva · TFX Academy", "New password · TFX Academy"]);

export default function Nueva() {
  return (
    <main className={s.pagina}>
      <Marca />
      <div className={s.lado}>
        <NuevaClave />
      </div>
    </main>
  );
}
