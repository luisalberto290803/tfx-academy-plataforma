// El nombre es obligatorio para entrar a la sala: se ve en la comunidad, en la academia y en el panel del equipo.
export const NOMBRE_MIN = 2;
export const NOMBRE_MAX = 80;
export const nombreValido = (n: string) => {
  const t = n.trim().replace(/\s+/g, " ");
  return t.length >= NOMBRE_MIN && t.length <= NOMBRE_MAX && /\p{L}/u.test(t);
};
export const limpiarNombre = (n: string) => n.trim().replace(/\s+/g, " ").slice(0, NOMBRE_MAX);
// A dónde mandar a quien no tiene nombre, para que vuelva a donde iba al terminar.
export const rutaNombre = (siguiente: string) => `/cuenta/nombre?siguiente=${encodeURIComponent(siguiente)}`;
