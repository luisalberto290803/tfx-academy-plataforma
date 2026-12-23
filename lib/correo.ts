import { headers } from "next/headers";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { secreto } from "./entorno";
import { supabaseAdmin } from "./supabase/admin";
import { miembros } from "./admin-datos";
import { aIdioma, type Idioma } from "./idioma";

// Envío de correos con Resend (https://resend.com). Secretos del Worker:
//   RESEND_API_KEY     llave de Resend. Sin ella no se envía nada (se registra en la consola y ya).
//   CORREO_REMITENTE   por ejemplo: TFX Academy <avisos@tudominio.com> (el dominio verificado en Resend)
//   URL_PUBLICA        opcional, por ejemplo https://tfxmacrotrading.com (si falta, se usa la dirección de la petición)

export type Aviso = "ideas" | "semanal" | "vivo" | "comunidad" | "anuncios";
export type Correo = { asunto: string; html: string; texto: string };
export type Destinatario = { email: string; idioma: Idioma };

export async function urlBase(): Promise<string> {
  const fija = secreto("URL_PUBLICA");
  if (fija) return fija.replace(/\/$/, "");
  try {
    const h = await headers();
    const host = h.get("x-forwarded-host") ?? h.get("host");
    if (host) return `${host.startsWith("localhost") ? "http" : "https"}://${host}`;
  } catch {
    // fuera de una petición
  }
  return "https://tfxmacrotrading.com";
}

// Miembros con la sala vigente que no apagaron ese aviso en Mi cuenta (por omisión, todos encendidos).
export async function destinatarios(aviso: Aviso): Promise<Destinatario[]> {
  const filas = (await miembros()).filter((f) => f.estado === "activa" || f.estado === "cancela");
  const apagados = new Set<string>();
  const idiomas = new Map<string, Idioma>();
  const db = supabaseAdmin();
  for (let pagina = 1; pagina < 50; pagina++) {
    const { data, error } = await db.auth.admin.listUsers({ page: pagina, perPage: 1000 });
    if (error || !data?.users.length) break;
    for (const u of data.users) {
      const avisos = (u.user_metadata?.avisos ?? {}) as Record<string, boolean>;
      if (u.email) idiomas.set(u.email.toLowerCase(), aIdioma(u.user_metadata?.idioma));
      if (u.email && avisos[aviso] === false) apagados.add(u.email.toLowerCase());
    }
    if (data.users.length < 1000) break;
  }
  return [...new Set(filas.map((f) => f.email.toLowerCase()))].filter((e) => e.includes("@") && !apagados.has(e)).map((email) => ({ email, idioma: idiomas.get(email) ?? "es" }));
}

// Evita mandar dos veces lo mismo (una idea editada, un cron que corre dos veces). Devuelve false si ya se envió.
async function marcar(clave: string, total: number): Promise<boolean> {
  const { error } = await supabaseAdmin().from("correos_enviados").insert({ clave, destinatarios: total });
  return !error;
}

// Con una función como `correo`, cada quien lo recibe en su idioma; un correo fijo sale igual para todos.
// Manda un correo a cada destinatario por separado (nadie ve los correos de los demás), en lotes de 100.
export async function enviar(para: Destinatario[], correo: Correo | ((idioma: Idioma) => Correo), clave?: string): Promise<{ enviados: number; motivo?: string }> {
  const versiones = typeof correo === "function" ? { es: correo("es"), en: correo("en") } : { es: correo, en: correo };
  const llave = secreto("RESEND_API_KEY");
  const remitente = secreto("CORREO_REMITENTE");
  if (!para.length) return { enviados: 0, motivo: "sin destinatarios" };
  if (!llave || !remitente) {
    console.log(`correo sin enviar (falta configurar Resend): ${versiones.es.asunto} → ${para.length}`);
    return { enviados: 0, motivo: "sin configurar" };
  }
  if (clave && !(await marcar(clave, para.length))) return { enviados: 0, motivo: "ya enviado" };
  const base = await urlBase();
  let enviados = 0;
  for (let i = 0; i < para.length; i += 100) {
    const lote = para.slice(i, i + 100).map(({ email, idioma }) => ({
      from: remitente,
      to: [email],
      subject: versiones[idioma].asunto,
      html: versiones[idioma].html,
      text: versiones[idioma].texto,
      headers: { "List-Unsubscribe": `<${base}/cuenta>` },
    }));
    const r = await fetch("https://api.resend.com/emails/batch", {
      method: "POST",
      headers: { Authorization: `Bearer ${llave}`, "Content-Type": "application/json" },
      body: JSON.stringify(lote),
    });
    if (r.ok) enviados += lote.length;
    else console.error("resend", r.status, (await r.text()).slice(0, 300));
  }
  return { enviados };
}

// Un correo distinto para cada persona (con enlaces propios). La clave se marca antes de mandar y se quita si falla:
// se puede repetir el envío y solo les llega a los que faltan.
export type Personal = { email: string; clave: string; baja: string; correo: Correo };

export async function enviarPersonales(lista: Personal[]): Promise<{ enviados: number; motivo?: string }> {
  const llave = secreto("RESEND_API_KEY");
  const remitente = secreto("CORREO_REMITENTE");
  if (!lista.length) return { enviados: 0, motivo: "sin destinatarios" };
  if (!llave || !remitente) return { enviados: 0, motivo: "sin configurar" };
  const db = supabaseAdmin();
  let enviados = 0;
  let fallas = 0;
  for (let i = 0; i < lista.length; i += 100) {
    const lote = lista.slice(i, i + 100);
    // Solo quedan los que esta llamada marcó: dos clics a la vez no mandan dos veces.
    const { data: marcados, error } = await db.from("correos_enviados").upsert(lote.map((x) => ({ clave: x.clave, destinatarios: 1 })), { onConflict: "clave", ignoreDuplicates: true }).select("clave");
    if (error) {
      console.error("correos_enviados", error.message);
      fallas += lote.length;
      continue;
    }
    const mios = new Set((marcados ?? []).map((m) => m.clave as string));
    const van = lote.filter((x) => mios.has(x.clave));
    if (!van.length) continue;
    const r = await fetch("https://api.resend.com/emails/batch", {
      method: "POST",
      headers: { Authorization: `Bearer ${llave}`, "Content-Type": "application/json" },
      body: JSON.stringify(
        van.map(({ email, baja, correo }) => ({
          from: remitente,
          to: [email],
          subject: correo.asunto,
          html: correo.html,
          text: correo.texto,
          headers: { "List-Unsubscribe": `<${baja}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
        })),
      ),
    }).catch(() => null);
    if (r?.ok) {
      enviados += van.length;
      continue;
    }
    console.error("resend", r?.status, r ? (await r.text()).slice(0, 300) : "sin respuesta");
    fallas += van.length;
    await db.from("correos_enviados").delete().in("clave", van.map((x) => x.clave));
  }
  return { enviados, motivo: fallas ? "fallaron algunos" : undefined };
}

// Para usar dentro de una acción sin que el envío detenga la respuesta.
export function enSegundoPlano(p: Promise<unknown>) {
  const tarea = p.catch((e) => console.error("correo", e));
  try {
    getCloudflareContext().ctx.waitUntil(tarea);
  } catch {
    // fuera del Worker: se deja correr
  }
}
