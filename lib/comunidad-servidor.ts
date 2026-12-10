// Solo se importa desde código del servidor (acciones, rutas y páginas).
import { supabaseAdmin } from "./supabase/admin";
import { autorCorto } from "./academia";
import { nombreReal } from "./comunidad";

// Utilidades de la comunidad que solo corren en el servidor (no son acciones que el navegador pueda llamar).

const TIPOS: Record<string, [string, number]> = {
  "image/png": ["png", 5],
  "image/jpeg": ["jpg", 5],
  "image/webp": ["webp", 5],
  "application/pdf": ["pdf", 25],
};

type Adjunto = { imagen: string | null; archivo: string | null; archivo_nombre: string | null };

export async function subirAdjunto(carpeta: string, entrada: FormDataEntryValue | null): Promise<Adjunto | "error"> {
  const vacio = { imagen: null, archivo: null, archivo_nombre: null };
  if (!(entrada instanceof File) || entrada.size === 0) return vacio;
  const t = TIPOS[entrada.type];
  if (!t || entrada.size > t[1] * 1024 * 1024) return "error";
  const ruta = `${carpeta}/${crypto.randomUUID()}.${t[0]}`;
  const { error } = await supabaseAdmin().storage.from("comunidad").upload(ruta, entrada, { contentType: entrada.type });
  if (error) return "error";
  return t[0] === "pdf" ? { imagen: null, archivo: ruta, archivo_nombre: entrada.name.slice(0, 120) || "documento.pdf" } : { ...vacio, imagen: ruta };
}


// Bienvenida automática en #nuevos-usuarios la primera vez que alguien entra a la comunidad (como el bot del Discord).
export async function darBienvenida(userId: string, nombre: string, email: string, yaVisito: boolean): Promise<void> {
  if (yaVisito) return;
  const db = supabaseAdmin();
  const { count } = await db.from("comunidad_visto").select("canal", { count: "exact", head: true }).eq("user_id", userId);
  if ((count ?? 0) > 0) return;
  const quien = nombreReal(nombre) ? autorCorto(nombre, email) : "un nuevo miembro";
  await db.from("mensajes").insert({
    canal: "nuevos-usuarios",
    user_id: null,
    autor: "TFX",
    es_equipo: true,
    texto: `¡Bienvenido ${quien} a TFX Academy! Para empezar: lee #reglas, pon tu nombre y apellido en Mi cuenta, revisa #conceptos y preséntate en #chat-miembros.`,
  });
}
