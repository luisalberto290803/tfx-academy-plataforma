import { meta, textos } from "@/lib/idioma-servidor";
import Marca from "./Marca";
import Formulario from "./Formulario";
import { apertura } from "@/lib/apertura";
import s from "./acceso.module.css";

export const generateMetadata = () => meta(["Entra a tu sala · TFX Academy", "Enter your room · TFX Academy"]);

export default async function Acceso({
  searchParams,
}: {
  searchParams: Promise<{ siguiente?: string; error?: string; modo?: string; correo?: string }>;
}) {
  const { t } = await textos();
  const { siguiente, error, modo, correo } = await searchParams;
  // Solo se permite volver a rutas internas.
  const destino = siguiente && siguiente.startsWith("/") && !siguiente.startsWith("//") ? siguiente : "/inicio";
  return (
    <main className={s.pagina}>
      <Marca />
      <div className={s.lado}>
        <Formulario siguiente={destino} errorInicial={error === "enlace" ? t("El enlace ya venció o ya se usó. Pide uno nuevo.", "That link has expired or was already used. Request a new one.") : error === "sesion" ? t("Tu sesión se cerró desde otro dispositivo. Vuelve a entrar.", "Your session was closed from another device. Sign in again.") : ""} modoInicial={modo === "crear" ? "crear" : "entrar"} preregistro={apertura().cerrada} correoInicial={typeof correo === "string" ? correo.slice(0, 200) : ""} />
      </div>
    </main>
  );
}
