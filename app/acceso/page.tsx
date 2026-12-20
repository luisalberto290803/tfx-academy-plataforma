import type { Metadata } from "next";
import Marca from "./Marca";
import Formulario from "./Formulario";
import s from "./acceso.module.css";

export const metadata: Metadata = { title: "Entra a tu sala · TFX Academy" };

export default async function Acceso({
  searchParams,
}: {
  searchParams: Promise<{ siguiente?: string; error?: string; modo?: string; correo?: string }>;
}) {
  const { siguiente, error, modo, correo } = await searchParams;
  // Solo se permite volver a rutas internas.
  const destino = siguiente && siguiente.startsWith("/") && !siguiente.startsWith("//") ? siguiente : "/inicio";
  return (
    <main className={s.pagina}>
      <Marca />
      <div className={s.lado}>
        <Formulario siguiente={destino} errorInicial={error === "enlace" ? "El enlace ya venció o ya se usó. Pide uno nuevo." : error === "sesion" ? "Tu sesión se cerró desde otro dispositivo. Vuelve a entrar." : ""} modoInicial={modo === "crear" ? "crear" : "entrar"} correoInicial={typeof correo === "string" ? correo.slice(0, 200) : ""} />
      </div>
    </main>
  );
}
