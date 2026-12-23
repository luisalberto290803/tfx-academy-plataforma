import { meta, textos } from "@/lib/idioma-servidor";
import type { T } from "@/lib/idioma";
import Documento, { type Seccion } from "../_legal/Documento";

export const generateMetadata = () => meta(["Términos y condiciones · TFX Academy", "Terms and conditions · TFX Academy"]);

const secciones = (t: T): Seccion[] => [
  [t("Quién ofrece el servicio", "Who provides the service"), "", t("razón social o nombre de la persona física, RFC y domicilio fiscal.", "company name or individual's name, tax ID (RFC) and tax address.")],
  [t("Qué incluye la sala", "What the room includes"), t("Acceso a la terminal macro, la academia, las ideas y reportes y la comunidad mientras la suscripción esté activa.", "Access to the macro terminal, the academy, the ideas and reports, and the community while your subscription is active.")],
  [t("Planes, pagos y renovación", "Plans, payments and renewal"), t("Plan mensual de $2,400 MXN y plan anual de $24,000 MXN, cobrados con tarjeta por medio de Stripe. Se renuevan solos al final de cada periodo; te avisamos por correo 7 días antes.", "Monthly plan of $2,400 MXN and annual plan of $24,000 MXN, charged to your card through Stripe. They renew automatically at the end of each period; we email you 7 days before.")],
  [t("Cancelación y reembolsos", "Cancellation and refunds"), t("Cancelas desde Mi cuenta cuando quieras y conservas el acceso hasta el final del periodo pagado.", "You can cancel from My account whenever you want, and you keep access until the end of the period you paid for."), t("política de reembolsos.", "refund policy.")],
  [t("Uso de la cuenta y del contenido", "Use of the account and content"), t("La cuenta es personal. Los videos llevan una marca de agua con tu correo; compartir el acceso o el contenido es motivo para cancelar la cuenta sin reembolso.", "The account is personal. Videos carry a watermark with your email; sharing your access or the content is grounds for cancelling the account without a refund.")],
  [t("Mentoría 1 a 1", "1-on-1 mentoring"), t("Se contrata aparte, por aplicación y después de una llamada de diagnóstico, con condiciones propias.", "It's contracted separately, by application and after an assessment call, with its own conditions.")],
  [t("Sin asesoría de inversión", "No investment advice"), t("El contenido es educativo. Ninguna idea, reporte o dato de la terminal es una recomendación personalizada para comprar o vender.", "The content is educational. No idea, report or data point in the terminal is a personalized recommendation to buy or sell.")],
  [t("Cambios a estos términos", "Changes to these terms"), "", t("cómo y con cuánta anticipación avisamos de cambios.", "how, and how far in advance, we give notice of changes.")],
];

export default async function Terminos() {
  const { t } = await textos();
  return <Documento ruta="/terminos" titulo={t("Términos y condiciones", "Terms and conditions")} fecha={t("borrador del 9 de diciembre de 2026", "draft from December 9, 2026")} secciones={secciones(t)} borrador />;
}
