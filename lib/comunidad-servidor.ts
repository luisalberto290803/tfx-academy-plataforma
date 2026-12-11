// Solo se importa desde código del servidor (acciones, rutas y páginas).
import { supabaseAdmin } from "./supabase/admin";
import { autorCorto } from "./academia";
import { nombreReal } from "./comunidad";

// Utilidades de la comunidad que solo corren en el servidor (no son acciones que el navegador pueda llamar).

const TIPOS: Record<string, [string, number]> = {
  "image/png": ["png", 10],
  "image/jpeg": ["jpg", 10],
  "image/webp": ["webp", 10],
  "image/gif": ["gif", 10],
  "application/pdf": ["pdf", 25],
};

export const MAX_IMAGENES = 4;

type Adjuntos = { imagenes: string[]; archivo: string | null; archivo_nombre: string | null };

// Sube los adjuntos de un mensaje: hasta 4 imágenes (PNG, JPG, WEBP o GIF de 10 MB) o un PDF de 25 MB.
export async function subirAdjuntos(carpeta: string, entradas: FormDataEntryValue[]): Promise<Adjuntos | "error"> {
  const archivos = entradas.filter((e): e is File => e instanceof File && e.size > 0);
  const vacio: Adjuntos = { imagenes: [], archivo: null, archivo_nombre: null };
  if (!archivos.length) return vacio;
  const pdfs = archivos.filter((f) => f.type === "application/pdf");
  const imagenes = archivos.filter((f) => f.type !== "application/pdf");
  if (pdfs.length > 1 || imagenes.length > MAX_IMAGENES) return "error";
  for (const f of archivos) {
    const t = TIPOS[f.type];
    if (!t || f.size > t[1] * 1024 * 1024) return "error";
  }
  const subir = async (f: File) => {
    const ruta = `${carpeta}/${crypto.randomUUID()}.${TIPOS[f.type][0]}`;
    const { error } = await supabaseAdmin().storage.from("comunidad").upload(ruta, f, { contentType: f.type });
    if (error) throw error;
    return ruta;
  };
  try {
    const rutasImg = await Promise.all(imagenes.map(subir));
    const rutaPdf = pdfs[0] ? await subir(pdfs[0]) : null;
    return { imagenes: rutasImg, archivo: rutaPdf, archivo_nombre: pdfs[0] ? pdfs[0].name.slice(0, 120) || "documento.pdf" : null };
  } catch {
    return "error";
  }
}

// Una sola imagen (banner de una sesión en vivo).
export async function subirImagen(carpeta: string, entrada: FormDataEntryValue | null): Promise<string | null | "error"> {
  if (!(entrada instanceof File) || entrada.size === 0) return null;
  if (entrada.type === "application/pdf") return "error";
  const r = await subirAdjuntos(carpeta, [entrada]);
  return r === "error" ? "error" : r.imagenes[0] ?? null;
}

// Bienvenida automática en #nuevos-usuarios la primera vez que alguien entra a la comunidad (como el bot del Discord).
export async function darBienvenida(userId: string, nombre: string, email: string, yaVisito: boolean): Promise<void> {
  if (yaVisito) return;
  const db = supabaseAdmin();
  const { count } = await db.from("comunidad_visto").select("canal", { count: "exact", head: true }).eq("user_id", userId);
  if ((count ?? 0) > 0) return;
  // Solo si el canal de bienvenida sigue existiendo.
  const { data: existe, error: sinTabla } = await db.from("canales").select("slug").eq("slug", "nuevos-usuarios").maybeSingle();
  if (!sinTabla && !existe) return;
  const quien = nombreReal(nombre) ? autorCorto(nombre, email) : "un nuevo miembro";
  await db.from("mensajes").insert({
    canal: "nuevos-usuarios",
    user_id: null,
    autor: "TFX",
    es_equipo: true,
    texto: `¡Bienvenido ${quien} a TFX Academy! Para empezar: lee #reglas, pon tu nombre y apellido en Mi cuenta, revisa #conceptos y preséntate en #chat-miembros.`,
  });
}
