import { secreto } from "./entorno";
import type { EstadoSala } from "./sala";
import { region, traductor, type Idioma } from "./idioma";

// Preregistro: mientras la sala está cerrada, la gente nueva solo puede dejar sus datos.
// Quien ya es o fue miembro entra, renueva y cambia su tarjeta igual que siempre.
// Variable PREREGISTRO del Worker (wrangler.jsonc):
//   vacía o ausente                sala abierta
//   2027-01-04T00:00:00-06:00      cerrada hasta ese momento; después abre sola
//   sin-fecha                      cerrada hasta que se quite la variable

export type Apertura = { cerrada: boolean; fecha: string | null };

export function apertura(): Apertura {
  const valor = secreto("PREREGISTRO").trim();
  if (!valor) return { cerrada: false, fecha: null };
  const abre = Date.parse(valor);
  // Un valor que no es fecha deja la sala cerrada: mejor eso que vender antes de tiempo por un error de dedo.
  if (Number.isNaN(abre)) return { cerrada: true, fecha: null };
  return { cerrada: Date.now() < abre, fecha: new Date(abre).toISOString() };
}

// Con la sala cerrada solo paga quien ya tiene o tuvo acceso.
export const puedePagar = (sala: EstadoSala | null) => !apertura().cerrada || (sala !== null && sala.tipo !== "sin-plan");

// "4 de enero" / "January 4", en horario de Ciudad de México.
export const diaApertura = (fecha: string, idioma: Idioma) =>
  new Date(fecha).toLocaleDateString(region(idioma), { day: "numeric", month: "long", timeZone: "America/Mexico_City" });

// "La sala abre el 4 de enero" / "La sala abre pronto"
export function cuandoAbre(fecha: string | null, idioma: Idioma): string {
  const t = traductor(idioma);
  if (!fecha) return t("La sala abre pronto", "The room opens soon");
  const dia = diaApertura(fecha, idioma);
  return t(`La sala abre el ${dia}`, `The room opens on ${dia}`);
}

// En la vista previa el formulario responde igual, pero no guarda ni manda correos.
export const esVistaPrevia = () => secreto("VISTA_PREVIA") === "si";
