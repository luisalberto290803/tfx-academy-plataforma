// El nombre es obligatorio para entrar a la sala: se ve en la comunidad, en la academia y en el panel del equipo.
export const NOMBRE_MIN = 2;
export const NOMBRE_MAX = 80;
// Nombre y apellido: dos palabras de al menos dos letras (la misma regla que pide la comunidad para escribir).
export const nombreValido = (n: string) => {
  const t = n.trim().replace(/\s+/g, " ");
  return t.length >= NOMBRE_MIN && t.length <= NOMBRE_MAX && t.split(" ").filter((p) => p.replace(/[^\p{L}]/gu, "").length >= 2).length >= 2;
};
export const limpiarNombre = (n: string) => n.trim().replace(/\s+/g, " ").slice(0, NOMBRE_MAX);
// A dónde mandar a quien no tiene nombre, para que vuelva a donde iba al terminar.
export const rutaNombre = (siguiente: string) => `/cuenta/nombre?siguiente=${encodeURIComponent(siguiente)}`;
