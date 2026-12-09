// Traduce los mensajes de Supabase Auth a español claro.
export function errorEnEspanol(mensaje: string | undefined): string {
  const m = (mensaje ?? "").toLowerCase();
  // Mensajes que ya escribimos en español desde la base de datos.
  if (m.includes("sala activa")) return mensaje as string;
  if (m.includes("invalid login credentials")) return "El correo o la contraseña no coinciden.";
  if (m.includes("email not confirmed")) return "Todavía no confirmas tu correo. Revisa tu bandeja y abre el enlace que te mandamos.";
  if (m.includes("user already registered")) return "Ese correo ya tiene cuenta. Entra con tu contraseña o recupérala.";
  if (m.includes("password should be") || m.includes("weak password")) return "La contraseña es muy débil. Usa mínimo 8 caracteres con al menos un número.";
  if (m.includes("rate limit") || m.includes("too many") || m.includes("security purposes")) return "Hiciste muchos intentos seguidos. Espera un minuto y vuelve a probar.";
  if (m.includes("same as the old") || m.includes("different from the old")) return "La contraseña nueva tiene que ser distinta a la anterior.";
  if (m.includes("expired") || m.includes("invalid") && m.includes("token")) return "El enlace ya venció o ya se usó. Pide uno nuevo.";
  if (m.includes("signups not allowed") || m.includes("signup is disabled")) return "Ese correo no tiene una sala activa. Revisa que sea el mismo con el que pagaste.";
  if (m.includes("fetch") || m.includes("network")) return "No pudimos conectar. Revisa tu internet e intenta de nuevo.";
  return "Algo salió mal. Intenta de nuevo y, si sigue, escríbenos.";
}
