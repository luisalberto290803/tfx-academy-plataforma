import { traductor, type Idioma } from "./idioma";

// Traduce los mensajes de Supabase Auth a un texto claro en el idioma del miembro.
export function errorClaro(mensaje: string | undefined, idioma: Idioma = "es"): string {
  const t = traductor(idioma);
  const m = (mensaje ?? "").toLowerCase();
  // Mensajes que ya escribimos en español desde la base de datos.
  if (m.includes("sala activa")) return t(mensaje as string, "That email doesn't have an active room. Check that it's the same one you paid with.");
  if (m.includes("invalid login credentials")) return t("El correo o la contraseña no coinciden.", "The email or password doesn't match.");
  if (m.includes("email not confirmed")) return t("Todavía no confirmas tu correo. Revisa tu bandeja y abre el enlace que te mandamos.", "You haven't confirmed your email yet. Check your inbox and open the link we sent you.");
  if (m.includes("user already registered")) return t("Ese correo ya tiene cuenta. Entra con tu contraseña o recupérala.", "That email already has an account. Sign in with your password or reset it.");
  if (m.includes("password should be") || m.includes("weak password")) return t("La contraseña es muy débil. Usa mínimo 8 caracteres con al menos un número.", "That password is too weak. Use at least 8 characters, including a number.");
  if (m.includes("rate limit") || m.includes("too many") || m.includes("security purposes")) return t("Hiciste muchos intentos seguidos. Espera un minuto y vuelve a probar.", "Too many attempts in a row. Wait a minute and try again.");
  if (m.includes("same as the old") || m.includes("different from the old")) return t("La contraseña nueva tiene que ser distinta a la anterior.", "Your new password has to be different from the old one.");
  if (m.includes("expired") || m.includes("invalid") && m.includes("token")) return t("El enlace ya venció o ya se usó. Pide uno nuevo.", "That link has expired or was already used. Request a new one.");
  if (m.includes("signups not allowed") || m.includes("signup is disabled")) return t("Ese correo no tiene una sala activa. Revisa que sea el mismo con el que pagaste.", "That email doesn't have an active room. Check that it's the same one you paid with.");
  if (m.includes("fetch") || m.includes("network")) return t("No pudimos conectar. Revisa tu internet e intenta de nuevo.", "We couldn't connect. Check your internet and try again.");
  return t("Algo salió mal. Intenta de nuevo y, si sigue, escríbenos.", "Something went wrong. Try again and, if it keeps happening, message us.");
}
