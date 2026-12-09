import type { Metadata } from "next";
import Documento, { type Seccion } from "../_legal/Documento";

export const metadata: Metadata = { title: "Términos y condiciones · TFX Academy" };

const SECCIONES: Seccion[] = [
  ["Quién ofrece el servicio", "", "razón social o nombre de la persona física, RFC y domicilio fiscal."],
  ["Qué incluye la sala", "Acceso a la terminal macro, la academia, las ideas y reportes y la comunidad mientras la suscripción esté activa."],
  ["Planes, pagos y renovación", "Plan mensual de $2,400 MXN y plan anual de $24,000 MXN, cobrados con tarjeta por medio de Stripe. Se renuevan solos al final de cada periodo; te avisamos por correo 7 días antes."],
  ["Cancelación y reembolsos", "Cancelas desde Mi cuenta cuando quieras y conservas el acceso hasta el final del periodo pagado.", "política de reembolsos."],
  ["Uso de la cuenta y del contenido", "La cuenta es personal. Los videos llevan una marca de agua con tu correo; compartir el acceso o el contenido es motivo para cancelar la cuenta sin reembolso."],
  ["Mentoría 1 a 1", "Se contrata aparte, por aplicación y después de una llamada de diagnóstico, con condiciones propias."],
  ["Sin asesoría de inversión", "El contenido es educativo. Ninguna idea, reporte o dato de la terminal es una recomendación personalizada para comprar o vender."],
  ["Cambios a estos términos", "", "cómo y con cuánta anticipación avisamos de cambios."],
];

export default function Terminos() {
  return <Documento ruta="/terminos" titulo="Términos y condiciones" fecha="borrador del 9 de diciembre de 2026" secciones={SECCIONES} borrador />;
}
