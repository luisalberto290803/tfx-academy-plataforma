import { meta, textos } from "@/lib/idioma-servidor";
import type { T } from "@/lib/idioma";
import Documento, { type Seccion } from "../_legal/Documento";

export const generateMetadata = () => meta(["Aviso de privacidad · TFX Academy", "Privacy notice · TFX Academy"]);

const secciones = (t: T): Seccion[] => [
  [t("Responsable de tus datos", "Who is responsible for your data"), "", t("nombre o razón social, domicilio y correo de contacto para temas de privacidad.", "name or company name, address and contact email for privacy matters.")],
  [t("Datos que pedimos", "Data we ask for"), t("Nombre, correo, WhatsApp si nos lo das, contraseña cifrada, tu avance en las clases y tus notas. Los datos de la tarjeta los guarda Stripe; nosotros no los vemos.", "Name, email, WhatsApp if you give it to us, encrypted password, your progress in the lessons and your notes. Card details are stored by Stripe; we don't see them.")],
  [t("Para qué los usamos", "What we use it for"), t("Darte acceso, cobrar tu plan, armar tu ruta, mandarte los correos de tu cuenta y, si lo permites, avisos de nuevas ideas.", "To give you access, charge your plan, build your path, send you account emails and, if you allow it, notices about new ideas.")],
  [t("Con quién los compartimos", "Who we share it with"), t("Proveedores que hacen funcionar la plataforma: Stripe (cobros), Supabase (cuentas y base de datos), Cloudflare (servidores y videos) y Resend (correos). No vendemos tus datos.", "Providers that keep the platform running: Stripe (payments), Supabase (accounts and database), Cloudflare (servers and videos) and Resend (emails). We don't sell your data.")],
  [t("Tus derechos ARCO", "Your ARCO rights"), t("Puedes pedir acceso, rectificación, cancelación u oposición al uso de tus datos.", "You can request access to, correction of, deletion of, or object to the use of your data."), t("correo para solicitudes y plazo de respuesta.", "email for requests and response time.")],
  ["Cookies", t("Usamos cookies propias para mantener tu sesión iniciada y recordar tu idioma. El modo día o noche se guarda en tu navegador.", "We use our own cookies to keep you signed in and to remember your language. Light or dark mode is saved in your browser."), t("confirmar si se agregan cookies de medición o publicidad.", "confirm whether analytics or advertising cookies will be added.")],
  [t("Cambios a este aviso", "Changes to this notice"), "", t("cómo avisamos si cambia.", "how we let you know if it changes.")],
];

export default async function Privacidad() {
  const { t } = await textos();
  return <Documento ruta="/privacidad" titulo={t("Aviso de privacidad", "Privacy notice")} fecha={t("borrador del 9 de diciembre de 2026", "draft from December 9, 2026")} secciones={secciones(t)} borrador />;
}
