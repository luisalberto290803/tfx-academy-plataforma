import { enviar, urlBase } from "../correo";
import { supabaseAdmin } from "../supabase/admin";
import { correoCrearCuenta } from "./plantillas";
import type { Idioma } from "../idioma";

// ¿Ya existe una cuenta con este correo?
export async function tieneCuenta(email: string): Promise<boolean> {
  const buscado = email.toLowerCase();
  const db = supabaseAdmin();
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error || !data) return false;
    if (data.users.some((u) => u.email?.toLowerCase() === buscado)) return true;
    if (data.users.length < 1000) return false;
  }
  return false;
}

// Manda "Crea tu cuenta" a quien tiene acceso pero todavía no tiene cuenta. Sin `repetir`, solo una vez por correo.
export async function invitarACrearCuenta(email: string, opciones: { vence?: string | null; repetir?: boolean; idioma?: Idioma } = {}): Promise<{ enviado: boolean; motivo?: string }> {
  const correo = email.trim().toLowerCase();
  if (!correo.includes("@")) return { enviado: false, motivo: "correo" };
  if (await tieneCuenta(correo)) return { enviado: false, motivo: "ya tiene cuenta" };
  const clave = opciones.repetir ? `invitacion:${correo}:${Date.now()}` : `invitacion:${correo}`;
  const idioma = opciones.idioma ?? "es";
  const r = await enviar([{ email: correo, idioma }], correoCrearCuenta(correo, await urlBase(), opciones.vence, idioma), clave);
  return { enviado: r.enviados > 0, motivo: r.motivo };
}
