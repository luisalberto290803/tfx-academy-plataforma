import type { Metadata } from "next";
import Marca from "../Marca";
import NuevaClave from "./NuevaClave";
import s from "../acceso.module.css";

export const metadata: Metadata = { title: "Contraseña nueva · TFX Academy" };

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
