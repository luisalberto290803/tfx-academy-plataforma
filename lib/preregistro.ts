import { secreto } from "./entorno";
import { aIdioma, type Idioma } from "./idioma";
import { apertura } from "./apertura";
import { miembros } from "./admin-datos";
import { enviarPersonales, urlBase } from "./correo";
import { correoApertura } from "./correos/plantillas";
import { supabaseAdmin } from "./supabase/admin";

// Enlaces personales de la lista de preregistro: "pase" para entrar un día antes y "baja" para salir de la lista.
// El código es <id>.<firma>. La firma sale de una llave que solo tiene el servidor, así que no se puede inventar.
type Uso = "pase" | "baja";

async function firma(id: string, uso: Uso): Promise<string> {
  const enc = new TextEncoder();
  const llave = await crypto.subtle.importKey("raw", enc.encode(secreto("SUPABASE_SERVICE_ROLE_KEY")), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const f = await crypto.subtle.sign("HMAC", llave, enc.encode(`preregistro:${uso}:${id}`));
  return [...new Uint8Array(f)].slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const codigo = async (id: number, uso: Uso) => `${id}.${await firma(String(id), uso)}`;

// Devuelve el id si el código es bueno.
export async function leerCodigo(valor: unknown, uso: Uso): Promise<number | null> {
  if (typeof valor !== "string" || !/^\d{1,15}\.[0-9a-f]{32}$/.test(valor) || !secreto("SUPABASE_SERVICE_ROLE_KEY")) return null;
  const [id, f] = valor.split(".");
  const buena = await firma(id, uso);
  let distinto = 0;
  for (let i = 0; i < buena.length; i++) distinto |= buena.charCodeAt(i) ^ f.charCodeAt(i);
  return distinto === 0 ? Number(id) : null;
}

// ¿Puede pagar antes que los demás? Solo desde el día anticipado y si sigue en la lista.
export async function paseValido(valor: unknown): Promise<boolean> {
  if (!apertura().anticipada) return false;
  const id = await leerCodigo(valor, "pase");
  if (!id) return false;
  const { data } = await supabaseAdmin().from("preregistros").select("id").eq("id", id).maybeSingle();
  return Boolean(data);
}

export const enlaceBaja = async (base: string, id: number) => `${base}/api/preregistro/baja?c=${await codigo(id, "baja")}`;

type Persona = { id: number; correo: string; idioma: Idioma };
const clave = (correo: string) => `apertura:${correo}`;

// Quien está en la lista, todavía no es miembro y no ha recibido el correo de apertura.
export async function pendientesDeApertura(): Promise<Persona[]> {
  const db = supabaseAdmin();
  const lista: Persona[] = [];
  const enviados = new Set<string>();
  for (let desde = 0; ; desde += 1000) {
    const { data, error } = await db.from("preregistros").select("id, correo, idioma").order("id").range(desde, desde + 999);
    if (error) throw error;
    lista.push(...(data ?? []).map((p) => ({ id: p.id as number, correo: p.correo as string, idioma: aIdioma(p.idioma) })));
    if ((data ?? []).length < 1000) break;
  }
  for (let desde = 0; ; desde += 1000) {
    const { data, error } = await db.from("correos_enviados").select("clave").like("clave", "apertura:%").order("clave").range(desde, desde + 999);
    if (error) throw error;
    (data ?? []).forEach((e) => enviados.add(e.clave as string));
    if ((data ?? []).length < 1000) break;
  }
  const dentro = new Set((await miembros()).filter((m) => m.estado === "activa" || m.estado === "cancela").map((m) => m.email));
  return lista.filter((p) => !enviados.has(clave(p.correo)) && !dentro.has(p.correo));
}

// Correo de apertura con los enlaces de esa persona. Antes de la apertura general, avisa que entra un día antes.
export async function aperturaPara(p: Persona, base: string) {
  const { cerrada, fecha } = apertura();
  const baja = await enlaceBaja(base, p.id);
  const url = `${base}/planes?pase=${await codigo(p.id, "pase")}&idioma=${p.idioma}`;
  return { email: p.correo, clave: clave(p.correo), baja, correo: correoApertura({ url, baja, antesDe: cerrada ? fecha : null }, base, p.idioma) };
}

export async function mandarApertura() {
  const base = await urlBase();
  return enviarPersonales(await Promise.all((await pendientesDeApertura()).map((p) => aperturaPara(p, base))));
}
