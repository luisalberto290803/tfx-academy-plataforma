import type { Correo } from "../correo";
import { RIESGO, TIPOS, type Publicacion } from "../publicaciones";

// Plantillas de los correos de la sala. HTML con tablas y estilos en línea (lo que entienden Gmail, Outlook y Apple Mail).
// Misma línea que la plataforma: fondo Ónix, una sola frase en dorado por título, Schibsted Grotesk con Arial de respaldo.

const ORO = "#FFD248";
const FONDO = "#111111";
const CAJA = "#1a1a1a";
const LINEA = "#2b2b2b";
const TEXTO = "#e8e6e1";
const SUAVE = "#a19d94";
const LETRA = "'Schibsted Grotesk', Arial, Helvetica, sans-serif";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const fechaHora = (iso: string) =>
  new Date(iso).toLocaleString("es-MX", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Mexico_City" }) + " (hora de CDMX)";

type Partes = {
  previo: string; // texto que se ve en la bandeja junto al asunto
  ceja: string;
  titulo: string; // puede llevar <em> para la frase dorada
  cuerpo: string; // HTML ya escapado
  boton?: { texto: string; url: string };
  riesgo?: boolean;
  base: string;
};

function marco({ previo, ceja, titulo, cuerpo, boton, riesgo, base }: Partes): string {
  const tituloHtml = titulo.replace(/<em>/g, `<span style="color:${ORO}">`).replace(/<\/em>/g, "</span>");
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><title>${esc(previo)}</title></head>
<body style="margin:0;padding:0;background:${FONDO};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(previo)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${FONDO};">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
<tr><td style="padding:0 4px 20px;font:700 16px ${LETRA};color:${TEXTO};">
<span style="color:${ORO};font-size:18px;">&#9889;</span>&nbsp; TFX Academy
</td></tr>
<tr><td style="background:${CAJA};border:1px solid ${LINEA};border-radius:16px;padding:28px 26px;">
<p style="margin:0 0 8px;font:600 14px ${LETRA};color:${ORO};">${esc(ceja)}</p>
<h1 style="margin:0 0 18px;font:700 24px/1.25 ${LETRA};color:${TEXTO};">${tituloHtml}</h1>
<div style="font:400 16px/1.6 ${LETRA};color:${TEXTO};">${cuerpo}</div>
${
  boton
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:24px;"><tr><td style="background:${ORO};border-radius:999px;">
<a href="${esc(boton.url)}" style="display:inline-block;padding:13px 22px;font:700 15px ${LETRA};color:#111111;text-decoration:none;">${esc(boton.texto)}</a>
</td></tr></table>`
    : ""
}
${riesgo ? `<p style="margin:24px 0 0;padding-top:16px;border-top:1px solid ${LINEA};font:400 13px/1.55 ${LETRA};color:${SUAVE};">${esc(RIESGO)}</p>` : ""}
</td></tr>
<tr><td style="padding:18px 4px 0;font:400 13px/1.6 ${LETRA};color:${SUAVE};">
Te llega porque tienes la sala de TFX Academy activa. Puedes elegir qué avisos recibir en <a href="${esc(base)}/cuenta" style="color:${SUAVE};">Mi cuenta</a>.
</td></tr>
</table>
</td></tr></table>
</body></html>`;
}

const p = (t: string) => `<p style="margin:0 0 12px;">${esc(t)}</p>`;
const dato = (k: string, v: string) =>
  `<tr><td style="padding:6px 12px 6px 0;font:600 14px ${LETRA};color:${SUAVE};white-space:nowrap;">${esc(k)}</td><td style="padding:6px 0;font:600 14px ${LETRA};color:${TEXTO};">${esc(v)}</td></tr>`;

// Idea, reporte o aviso nuevo publicado en Ideas y reportes.
export function correoPublicacion(pub: Publicacion, base: string): Correo {
  const tipo = TIPOS[pub.tipo];
  const nuevo = pub.tipo === "idea" ? "nueva" : "nuevo"; // "Idea nueva", "Reporte nuevo", "Aviso nuevo"
  const resumen = (pub.resumen ?? "").trim();
  const niveles = pub.niveles?.length ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 14px;">${pub.niveles.map((n) => dato(n.k, n.v)).join("")}</table>` : "";
  const pares = pub.pares?.length ? p(`Pares: ${pub.pares.join(", ")}`) : "";
  const url = `${base}/ideas?p=p-${pub.id}`;
  return {
    asunto: `${tipo}: ${pub.titulo}`,
    html: marco({
      previo: resumen.slice(0, 120) || `${tipo} ${nuevo} en la sala`,
      ceja: `${tipo} ${nuevo}`,
      titulo: esc(pub.titulo),
      cuerpo: (resumen ? p(resumen) : "") + pares + niveles + (pub.invalidacion ? p(`Qué la invalidaría: ${pub.invalidacion}`) : ""),
      boton: { texto: pub.tipo === "idea" ? "Ver la idea completa" : "Abrir en la sala", url },
      riesgo: true,
      base,
    }),
    texto: `${tipo}: ${pub.titulo}\n\n${resumen}\n${pub.pares?.length ? `\nPares: ${pub.pares.join(", ")}` : ""}${pub.niveles?.length ? "\n" + pub.niveles.map((n) => `${n.k}: ${n.v}`).join("\n") : ""}\n\nVer en la sala: ${url}\n\n${RIESGO}\n\nElige tus avisos en ${base}/cuenta`,
  };
}

// Sesión en vivo que acaba de empezar.
export function correoEnVivo(s: { id: number; titulo: string; inicia: string }, base: string): Correo {
  const url = `${base}/en-vivo/${s.id}`;
  return {
    asunto: `Estamos en vivo: ${s.titulo}`,
    html: marco({
      previo: "La sesión ya empezó. Entra con tu cuenta de la sala.",
      ceja: "Sesión en vivo",
      titulo: `Estamos <em>en vivo</em>`,
      cuerpo: p(s.titulo) + p(`Empezó el ${fechaHora(s.inicia)}. Entra con tu cuenta de la sala para ver el enlace.`),
      boton: { texto: "Entrar a la sesión", url },
      base,
    }),
    texto: `Estamos en vivo: ${s.titulo}\n\nEntra con tu cuenta de la sala: ${url}\n\nElige tus avisos en ${base}/cuenta`,
  };
}

// Mensaje marcado como "Aviso para todos" en la comunidad.
export function correoAvisoComunidad(a: { id: number; canal: string; nombreCanal: string; texto: string; hilo: number | null }, base: string): Correo {
  const url = `${base}/comunidad?c=${a.canal}${a.hilo ? `&h=${a.hilo}` : ""}#m${a.id}`;
  const texto = a.texto.trim();
  const corto = texto.length > 900 ? `${texto.slice(0, 900)}…` : texto;
  return {
    asunto: `Aviso en #${a.nombreCanal}`,
    html: marco({
      previo: texto.slice(0, 120),
      ceja: `Aviso del equipo · # ${a.nombreCanal}`,
      titulo: `Nuevo aviso en la <em>comunidad</em>`,
      cuerpo: corto
        .split(/\n\s*\n/)
        .map((par) => `<p style="margin:0 0 12px;white-space:pre-line;">${esc(par)}</p>`)
        .join(""),
      boton: { texto: "Verlo en la comunidad", url },
      base,
    }),
    texto: `Aviso en #${a.nombreCanal}\n\n${texto}\n\nVerlo en la comunidad: ${url}\n\nElige tus avisos en ${base}/cuenta`,
  };
}

// Resumen del domingo: lo publicado en la semana y las sesiones en vivo que vienen.
export function correoSemanal(d: { pubs: Publicacion[]; sesiones: { titulo: string; inicia: string }[]; desde: string }, base: string): Correo {
  const lista = d.pubs.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 16px;">${d.pubs
        .map(
          (x) => `<tr><td style="padding:10px 0;border-top:1px solid ${LINEA};">
<a href="${esc(`${base}/ideas?p=p-${x.id}`)}" style="font:700 15px ${LETRA};color:${TEXTO};text-decoration:none;">${esc(x.titulo)}</a>
<div style="font:400 13px ${LETRA};color:${SUAVE};margin-top:3px;">${esc(TIPOS[x.tipo])}${x.pares?.length ? ` · ${esc(x.pares.join(", "))}` : ""}</div>
</td></tr>`,
        )
        .join("")}</table>`
    : p("Esta semana no hubo ideas nuevas publicadas. Revisa el contexto macro en la terminal antes de operar.");
  const vivo = d.sesiones.length
    ? `<p style="margin:8px 0 6px;font:700 15px ${LETRA};color:${TEXTO};">Sesiones en vivo esta semana</p>` +
      d.sesiones.map((s) => `<p style="margin:0 0 6px;color:${SUAVE};">${esc(s.titulo)} · ${esc(fechaHora(s.inicia))}</p>`).join("")
    : "";
  return {
    asunto: d.pubs.length ? `Tu resumen de la semana: ${d.pubs.length} ${d.pubs.length === 1 ? "publicación" : "publicaciones"}` : "Tu resumen de la semana en la sala",
    html: marco({
      previo: "Lo que se publicó en la sala esta semana y las sesiones que vienen.",
      ceja: "Resumen semanal",
      titulo: `Lo que pasó en la sala <em>esta semana</em>`,
      cuerpo: lista + vivo,
      boton: { texto: "Abrir la sala", url: `${base}/inicio` },
      riesgo: true,
      base,
    }),
    texto: `Resumen de la semana\n\n${d.pubs.map((x) => `- ${TIPOS[x.tipo]}: ${x.titulo} (${base}/ideas?p=p-${x.id})`).join("\n") || "Esta semana no hubo ideas nuevas."}${
      d.sesiones.length ? `\n\nSesiones en vivo:\n${d.sesiones.map((s) => `- ${s.titulo}, ${fechaHora(s.inicia)}`).join("\n")}` : ""
    }\n\n${RIESGO}\n\nElige tus avisos en ${base}/cuenta`,
  };
}

// Anuncio que escribe el equipo a mano en Administración → Mandar correo.
// En el título, lo que vaya entre asteriscos sale en dorado: "Abrimos la *sala anual*".
export type Anuncio = { asunto: string; titulo: string; texto: string; botonTexto?: string; botonUrl?: string; riesgo: boolean };

export function correoAnuncio(a: Anuncio, base: string): Correo {
  const parrafos = a.texto.split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean);
  const cuerpo = parrafos.map((t) => `<p style="margin:0 0 12px;">${esc(t).replace(/\n/g, "<br>")}</p>`).join("");
  const titulo = esc(a.titulo).replace(/\*([^*]+)\*/g, "<em>$1</em>");
  const boton = a.botonTexto && a.botonUrl && /^https:\/\//.test(a.botonUrl) ? { texto: a.botonTexto, url: a.botonUrl } : undefined;
  return {
    asunto: a.asunto,
    html: marco({ previo: parrafos[0]?.slice(0, 120) || a.asunto, ceja: "Aviso del equipo", titulo, cuerpo, boton, riesgo: a.riesgo, base }),
    texto: `${a.titulo.replace(/\*/g, "")}\n\n${parrafos.join("\n\n")}${boton ? `\n\n${boton.texto}: ${boton.url}` : ""}${a.riesgo ? `\n\n${RIESGO}` : ""}\n\nElige qué avisos recibir en ${base}/cuenta`,
  };
}

// Invitación a crear la cuenta: le llega a quien pagó o a quien el equipo dio de alta y todavía no tiene cuenta.
export function correoCrearCuenta(email: string, base: string, vence?: string | null): Correo {
  const url = `${base}/acceso?modo=crear&correo=${encodeURIComponent(email)}`;
  const hasta = vence ? new Date(vence).toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Mexico_City" }) : "";
  const cuerpo =
    `<p style="margin:0 0 12px;">Ya tienes acceso a la sala de TFX Academy${hasta ? ` hasta el ${esc(hasta)}` : ""}. Solo falta un paso: crear tu cuenta.</p>` +
    `<p style="margin:0 0 12px;">Entra con el botón, elige <b>Crea tu cuenta</b> y usa este mismo correo: <b>${esc(email)}</b>. Pon tu nombre y apellido y una contraseña, y listo.</p>` +
    `<p style="margin:0;color:${SUAVE};">Después entras siempre con tu correo y tu contraseña. Si la olvidas, en la misma pantalla puedes crear una nueva.</p>`;
  return {
    asunto: "Crea tu cuenta en TFX Academy",
    html: marco({ previo: "Ya tienes acceso a la sala. Solo falta crear tu cuenta.", ceja: "Bienvenido a la sala", titulo: "Crea tu <em>cuenta</em>", cuerpo, boton: { texto: "Crear mi cuenta", url }, base }),
    texto: `Ya tienes acceso a la sala de TFX Academy${hasta ? ` hasta el ${hasta}` : ""}. Solo falta crear tu cuenta.\n\nEntra a ${url}, elige "Crea tu cuenta" y usa este mismo correo: ${email}.\n\nDespués entras siempre con tu correo y tu contraseña. Si la olvidas, en la misma pantalla puedes crear una nueva.`,
  };
}
