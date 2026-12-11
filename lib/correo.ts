import { headers } from "next/headers";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { secreto } from "./entorno";
import { supabaseAdmin } from "./supabase/admin";
import { miembros } from "./admin-datos";

// Envío de correos con Resend (https://resend.com). Secretos del Worker:
//   RESEND_API_KEY     llave de Resend. Sin ella no se envía nada (se registra en la consola y ya).
//   CORREO_REMITENTE   por ejemplo: TFX Academy <avisos@tudominio.com> (el dominio verificado en Resend)
//   URL_PUBLICA        opcional, por ejemplo https://sala.tudominio.com (si falta, se usa la dirección de la petición)

export type Aviso = "ideas" | "semanal" | "vivo" | "comunidad";
export type Correo = { asunto: string; html: string; texto: string };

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
  return "https://tfx-academy-plataforma.tfxcapitalmx.workers.dev";
}

// Miembros con la sala vigente que no apagaron ese aviso en Mi cuenta (por omisión, todos encendidos).
export async function destinatarios(aviso: Aviso): Promise<string[]> {
  const filas = (await miembros()).filter((f) => f.estado === "activa" || f.estado === "cancela");
  const apagados = new Set<string>();
  const db = supabaseAdmin();
  for (let pagina = 1; pagina < 50; pagina++) {
    const { data, error } = await db.auth.admin.listUsers({ page: pagina, perPage: 1000 });
    if (error || !data?.users.length) break;
    for (const u of data.users) {
      const avisos = (u.user_metadata?.avisos ?? {}) as Record<string, boolean>;
      if (u.email && avisos[aviso] === false) apagados.add(u.email.toLowerCase());
    }
    if (data.users.length < 1000) break;
  }
  return [...new Set(filas.map((f) => f.email.toLowerCase()))].filter((e) => e.includes("@") && !apagados.has(e));
}

// Evita mandar dos veces lo mismo (una idea editada, un cron que corre dos veces). Devuelve false si ya se envió.
async function marcar(clave: string, total: number): Promise<boolean> {
  const { error } = await supabaseAdmin().from("correos_enviados").insert({ clave, destinatarios: total });
  return !error;
}

// Manda un correo a cada destinatario por separado (nadie ve los correos de los demás), en lotes de 100.
export async function enviar(para: string[], correo: Correo, clave?: string): Promise<{ enviados: number; motivo?: string }> {
  const llave = secreto("RESEND_API_KEY");
  const remitente = secreto("CORREO_REMITENTE");
  if (!para.length) return { enviados: 0, motivo: "sin destinatarios" };
  if (!llave || !remitente) {
    console.log(`correo sin enviar (falta configurar Resend): ${correo.asunto} → ${para.length}`);
    return { enviados: 0, motivo: "sin configurar" };
  }
  if (clave && !(await marcar(clave, para.length))) return { enviados: 0, motivo: "ya enviado" };
  const base = await urlBase();
  let enviados = 0;
  for (let i = 0; i < para.length; i += 100) {
    const lote = para.slice(i, i + 100).map((to) => ({
      from: remitente,
      to: [to],
      subject: correo.asunto,
      html: correo.html,
      text: correo.texto,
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

// Para usar dentro de una acción sin que el envío detenga la respuesta.
export function enSegundoPlano(p: Promise<unknown>) {
  const tarea = p.catch((e) => console.error("correo", e));
  try {
    getCloudflareContext().ctx.waitUntil(tarea);
  } catch {
    // fuera del Worker: se deja correr
  }
}
