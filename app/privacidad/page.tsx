import type { Metadata } from "next";
import Documento, { type Seccion } from "../_legal/Documento";

export const metadata: Metadata = { title: "Aviso de privacidad · TFX Academy" };

const SECCIONES: Seccion[] = [
  ["Responsable de tus datos", "", "nombre o razón social, domicilio y correo de contacto para temas de privacidad."],
  ["Datos que pedimos", "Nombre, correo, WhatsApp si nos lo das, contraseña cifrada, tu avance en los cursos y tus notas. Los datos de la tarjeta los guarda Stripe; nosotros no los vemos."],
  ["Para qué los usamos", "Darte acceso, cobrar tu plan, armar tu ruta de cursos, mandarte los correos de tu cuenta y, si lo permites, avisos de nuevas ideas."],
  ["Con quién los compartimos", "Proveedores que hacen funcionar la plataforma: Stripe (cobros), Supabase (cuentas y base de datos), Cloudflare (servidores y videos) y Resend (correos). No vendemos tus datos."],
  ["Tus derechos ARCO", "Puedes pedir acceso, rectificación, cancelación u oposición al uso de tus datos.", "correo para solicitudes y plazo de respuesta."],
  ["Cookies", "Usamos cookies propias para mantener tu sesión iniciada. El modo día o noche se guarda en tu navegador.", "confirmar si se agregan cookies de medición o publicidad."],
  ["Cambios a este aviso", "", "cómo avisamos si cambia."],
];

export default function Privacidad() {
  return <Documento ruta="/privacidad" titulo="Aviso de privacidad" fecha="borrador del 9 de diciembre de 2026" secciones={SECCIONES} borrador />;
}
