import type { Correo } from "../correo";
import { nombreTipo, riesgo as avisoRiesgo, type Publicacion } from "../publicaciones";
import { region, traductor, type Idioma } from "../idioma";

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
const fechaHora = (iso: string, idioma: Idioma) =>
  new Date(iso).toLocaleString(region(idioma), { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Mexico_City" }) + traductor(idioma)(" (hora de CDMX)", " (Mexico City time)");

type Partes = {
  previo: string; // texto que se ve en la bandeja junto al asunto
  ceja: string;
  titulo: string; // puede llevar <em> para la frase dorada
  cuerpo: string; // HTML ya escapado
  boton?: { texto: string; url: string };
  riesgo?: boolean;
  base: string;
  idioma: Idioma;
  pie?: string; // por qué le llega; si falta, el de los miembros
  baja?: string; // enlace para salir de la lista
};

function marco({ previo, ceja, titulo, cuerpo, boton, riesgo, base, idioma, pie, baja }: Partes): string {
  const t = traductor(idioma);
  const tituloHtml = titulo.replace(/<em>/g, `<span style="color:${ORO}">`).replace(/<\/em>/g, "</span>");
  return `<!doctype html>
<html lang="${idioma}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><title>${esc(previo)}</title></head>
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
${riesgo ? `<p style="margin:24px 0 0;padding-top:16px;border-top:1px solid ${LINEA};font:400 13px/1.55 ${LETRA};color:${SUAVE};">${esc(avisoRiesgo(idioma))}</p>` : ""}
</td></tr>
<tr><td style="padding:18px 4px 0;font:400 13px/1.6 ${LETRA};color:${SUAVE};">
${pie ? `${esc(pie)}${baja ? ` <a href="${esc(baja)}" style="color:${SUAVE};">${t("Salir de la lista", "Leave the list")}</a>.` : ""}` : `${t("Te llega porque tienes la sala de TFX Academy activa. Puedes elegir qué avisos recibir en", "You're getting this because your TFX Academy room is active. You can choose which notices you receive in")} <a href="${esc(base)}/cuenta" style="color:${SUAVE};">${t("Mi cuenta", "My account")}</a>.`}
</td></tr>
</table>
</td></tr></table>
</body></html>`;
}

const p = (t: string) => `<p style="margin:0 0 12px;">${esc(t)}</p>`;
const dato = (k: string, v: string) =>
  `<tr><td style="padding:6px 12px 6px 0;font:600 14px ${LETRA};color:${SUAVE};white-space:nowrap;">${esc(k)}</td><td style="padding:6px 0;font:600 14px ${LETRA};color:${TEXTO};">${esc(v)}</td></tr>`;

// Idea, reporte o aviso nuevo publicado en Ideas y reportes.
export function correoPublicacion(pub: Publicacion, base: string, idioma: Idioma = "es"): Correo {
  const t = traductor(idioma);
  const tipo = nombreTipo(pub.tipo, idioma);
  // "Idea de trading nueva", "Reporte nuevo", "Aviso nuevo" / "New trading idea"
  const nuevo = t(`${tipo} ${pub.tipo === "idea" ? "nueva" : "nuevo"}`, `New ${tipo.toLowerCase()}`);
  const resumen = (pub.resumen ?? "").trim();
  const niveles = pub.niveles?.length ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 14px;">${pub.niveles.map((n) => dato(n.k, n.v)).join("")}</table>` : "";
  const pares = pub.pares?.length ? p(`${t("Pares", "Pairs")}: ${pub.pares.join(", ")}`) : "";
  const url = `${base}/ideas?p=p-${pub.id}`;
  return {
    asunto: `${tipo}: ${pub.titulo}`,
    html: marco({
      previo: resumen.slice(0, 120) || `${nuevo} ${t("en la sala", "in the room")}`,
      ceja: nuevo,
      titulo: esc(pub.titulo),
      cuerpo: (resumen ? p(resumen) : "") + pares + niveles + (pub.invalidacion ? p(`${t("Qué la invalidaría", "What would invalidate it")}: ${pub.invalidacion}`) : ""),
      boton: { texto: pub.tipo === "idea" ? t("Ver la idea completa", "See the full idea") : t("Abrir en la sala", "Open in the room"), url },
      riesgo: true,
      base,
      idioma,
    }),
    texto: `${tipo}: ${pub.titulo}\n\n${resumen}\n${pub.pares?.length ? `\n${t("Pares", "Pairs")}: ${pub.pares.join(", ")}` : ""}${pub.niveles?.length ? "\n" + pub.niveles.map((n) => `${n.k}: ${n.v}`).join("\n") : ""}\n\n${t("Ver en la sala", "See it in the room")}: ${url}\n\n${avisoRiesgo(idioma)}\n\n${t("Elige tus avisos en", "Choose your notices at")} ${base}/cuenta`,
  };
}

// Sesión en vivo que acaba de empezar.
export function correoEnVivo(s: { id: number; titulo: string; inicia: string }, base: string, idioma: Idioma = "es"): Correo {
  const t = traductor(idioma);
  const url = `${base}/en-vivo/${s.id}`;
  return {
    asunto: `${t("Estamos en vivo", "We're live")}: ${s.titulo}`,
    html: marco({
      previo: t("La sesión ya empezó. Entra con tu cuenta de la sala.", "The session has started. Sign in with your room account."),
      ceja: t("Sesión en vivo", "Live session"),
      titulo: t("Estamos <em>en vivo</em>", "We're <em>live</em>"),
      cuerpo: p(s.titulo) + p(t(`Empezó el ${fechaHora(s.inicia, "es")}. Entra con tu cuenta de la sala para ver el enlace.`, `It started on ${fechaHora(s.inicia, "en")}. Sign in with your room account to see the link.`)),
      boton: { texto: t("Entrar a la sesión", "Join the session"), url },
      base,
      idioma,
    }),
    texto: `${t("Estamos en vivo", "We're live")}: ${s.titulo}\n\n${t("Entra con tu cuenta de la sala", "Sign in with your room account")}: ${url}\n\n${t("Elige tus avisos en", "Choose your notices at")} ${base}/cuenta`,
  };
}

// Mensaje marcado como "Aviso para todos" en la comunidad.
export function correoAvisoComunidad(a: { id: number; canal: string; nombreCanal: string; texto: string; hilo: number | null }, base: string, idioma: Idioma = "es"): Correo {
  const t = traductor(idioma);
  const url = `${base}/comunidad?c=${a.canal}${a.hilo ? `&h=${a.hilo}` : ""}#m${a.id}`;
  const texto = a.texto.trim();
  const corto = texto.length > 900 ? `${texto.slice(0, 900)}…` : texto;
  return {
    asunto: `${t("Aviso en", "Notice in")} #${a.nombreCanal}`,
    html: marco({
      previo: texto.slice(0, 120),
      ceja: `${t("Aviso del equipo", "Team notice")} · # ${a.nombreCanal}`,
      titulo: t("Nuevo aviso en la <em>comunidad</em>", "New notice in the <em>community</em>"),
      cuerpo: corto
        .split(/\n\s*\n/)
        .map((par) => `<p style="margin:0 0 12px;white-space:pre-line;">${esc(par)}</p>`)
        .join(""),
      boton: { texto: t("Verlo en la comunidad", "See it in the community"), url },
      base,
      idioma,
    }),
    texto: `${t("Aviso en", "Notice in")} #${a.nombreCanal}\n\n${texto}\n\n${t("Verlo en la comunidad", "See it in the community")}: ${url}\n\n${t("Elige tus avisos en", "Choose your notices at")} ${base}/cuenta`,
  };
}

// Resumen del domingo: lo publicado en la semana y las sesiones en vivo que vienen.
export function correoSemanal(d: { pubs: Publicacion[]; sesiones: { titulo: string; inicia: string }[]; desde: string }, base: string, idioma: Idioma = "es"): Correo {
  const t = traductor(idioma);
  const lista = d.pubs.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 16px;">${d.pubs
        .map(
          (x) => `<tr><td style="padding:10px 0;border-top:1px solid ${LINEA};">
<a href="${esc(`${base}/ideas?p=p-${x.id}`)}" style="font:700 15px ${LETRA};color:${TEXTO};text-decoration:none;">${esc(x.titulo)}</a>
<div style="font:400 13px ${LETRA};color:${SUAVE};margin-top:3px;">${esc(nombreTipo(x.tipo, idioma))}${x.pares?.length ? ` · ${esc(x.pares.join(", "))}` : ""}</div>
</td></tr>`,
        )
        .join("")}</table>`
    : p(t("Esta semana no hubo ideas nuevas publicadas. Revisa el contexto macro en la terminal antes de operar.", "No new ideas were published this week. Check the macro context in the terminal before you trade."));
  const vivo = d.sesiones.length
    ? `<p style="margin:8px 0 6px;font:700 15px ${LETRA};color:${TEXTO};">${t("Sesiones en vivo esta semana", "Live sessions this week")}</p>` +
      d.sesiones.map((s) => `<p style="margin:0 0 6px;color:${SUAVE};">${esc(s.titulo)} · ${esc(fechaHora(s.inicia, idioma))}</p>`).join("")
    : "";
  return {
    asunto: d.pubs.length ? `${t("Tu resumen de la semana", "Your weekly recap")}: ${d.pubs.length} ${d.pubs.length === 1 ? t("publicación", "post") : t("publicaciones", "posts")}` : t("Tu resumen de la semana en la sala", "Your weekly recap from the room"),
    html: marco({
      previo: t("Lo que se publicó en la sala esta semana y las sesiones que vienen.", "What was published in the room this week, and the sessions coming up."),
      ceja: t("Resumen semanal", "Weekly recap"),
      titulo: t("Lo que pasó en la sala <em>esta semana</em>", "What happened in the room <em>this week</em>"),
      cuerpo: lista + vivo,
      boton: { texto: t("Abrir la sala", "Open the room"), url: `${base}/inicio` },
      riesgo: true,
      base,
      idioma,
    }),
    texto: `${t("Resumen de la semana", "Weekly recap")}\n\n${d.pubs.map((x) => `- ${nombreTipo(x.tipo, idioma)}: ${x.titulo} (${base}/ideas?p=p-${x.id})`).join("\n") || t("Esta semana no hubo ideas nuevas.", "No new ideas this week.")}${
      d.sesiones.length ? `\n\n${t("Sesiones en vivo", "Live sessions")}:\n${d.sesiones.map((s) => `- ${s.titulo}, ${fechaHora(s.inicia, idioma)}`).join("\n")}` : ""
    }\n\n${avisoRiesgo(idioma)}\n\n${t("Elige tus avisos en", "Choose your notices at")} ${base}/cuenta`,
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
    html: marco({ previo: parrafos[0]?.slice(0, 120) || a.asunto, ceja: "Aviso del equipo", titulo, cuerpo, boton, riesgo: a.riesgo, base, idioma: "es" }),
    texto: `${a.titulo.replace(/\*/g, "")}\n\n${parrafos.join("\n\n")}${boton ? `\n\n${boton.texto}: ${boton.url}` : ""}${a.riesgo ? `\n\n${avisoRiesgo()}` : ""}\n\nElige qué avisos recibir en ${base}/cuenta`,
  };
}

// Invitación a crear la cuenta: le llega a quien pagó o a quien el equipo dio de alta y todavía no tiene cuenta.
export function correoCrearCuenta(email: string, base: string, vence?: string | null, idioma: Idioma = "es"): Correo {
  const t = traductor(idioma);
  const url = `${base}/acceso?modo=crear&correo=${encodeURIComponent(email)}${idioma === "en" ? "&idioma=en" : ""}`;
  const hasta = vence ? new Date(vence).toLocaleDateString(region(idioma), { day: "numeric", month: "long", year: "numeric", timeZone: "America/Mexico_City" }) : "";
  const cuerpo = t(
    `<p style="margin:0 0 12px;">Ya tienes acceso a la sala de TFX Academy${hasta ? ` hasta el ${esc(hasta)}` : ""}. Solo falta un paso: crear tu cuenta.</p>` +
    `<p style="margin:0 0 12px;">Entra con el botón, elige <b>Crea tu cuenta</b> y usa este mismo correo: <b>${esc(email)}</b>. Pon tu nombre y apellido y una contraseña, y listo.</p>` +
    `<p style="margin:0;color:${SUAVE};">Después entras siempre con tu correo y tu contraseña. Si la olvidas, en la misma pantalla puedes crear una nueva.</p>`,
    `<p style="margin:0 0 12px;">You already have access to the TFX Academy room${hasta ? ` until ${esc(hasta)}` : ""}. There's just one step left: creating your account.</p>` +
      `<p style="margin:0 0 12px;">Use the button, choose <b>Create your account</b> and enter this same email: <b>${esc(email)}</b>. Add your first and last name and a password, and you're done.</p>` +
      `<p style="margin:0;color:${SUAVE};">After that, you always sign in with your email and password. If you forget it, you can create a new one from the same screen.</p>`,
  );
  return {
    asunto: t("Crea tu cuenta en TFX Academy", "Create your TFX Academy account"),
    html: marco({ previo: t("Ya tienes acceso a la sala. Solo falta crear tu cuenta.", "You already have access to the room. You just need to create your account."), ceja: t("Bienvenido a la sala", "Welcome to the room"), titulo: t("Crea tu <em>cuenta</em>", "Create your <em>account</em>"), cuerpo, boton: { texto: t("Crear mi cuenta", "Create my account"), url }, base, idioma }),
    texto: t(
      `Ya tienes acceso a la sala de TFX Academy${hasta ? ` hasta el ${hasta}` : ""}. Solo falta crear tu cuenta.\n\nEntra a ${url}, elige "Crea tu cuenta" y usa este mismo correo: ${email}.\n\nDespués entras siempre con tu correo y tu contraseña. Si la olvidas, en la misma pantalla puedes crear una nueva.`,
      `You already have access to the TFX Academy room${hasta ? ` until ${hasta}` : ""}. You just need to create your account.\n\nGo to ${url}, choose "Create your account" and use this same email: ${email}.\n\nAfter that, you always sign in with your email and password. If you forget it, you can create a new one from the same screen.`,
    ),
  };
}

// Confirmación de preregistro, mientras la sala está cerrada. `cuando` es la frase de cuandoAbre (lib/apertura.ts).
export function correoPreregistro({ cuando, anticipo, baja }: { cuando: string; anticipo: string | null; baja?: string }, base: string, idioma: Idioma = "es"): Correo {
  const t = traductor(idioma);
  const abre = `${cuando}.`;
  // anticipo: el día en que entran los preregistrados, ya escrito ("10 de enero").
  const antes = anticipo ? t(`Tú entras antes: el ${anticipo}.`, `You get in early: on ${anticipo}.`) : "";
  const sigue = t("Te mandamos otro correo ese día, con el enlace para elegir tu plan y entrar. Mientras, no tienes que hacer nada más.", "We'll send you another email that day, with the link to choose your plan and join. You don't need to do anything else for now.");
  const pie = t("Te llega porque te preregistraste en la página de TFX Academy.", "You're getting this because you pre-registered on the TFX Academy website.");
  return {
    asunto: t("Ya estás en la lista de la sala TFX", "You're on the list for the TFX room"),
    html: marco({ previo: abre, ceja: t("Preregistro", "Pre-registration"), titulo: t("Ya estás en <em>la lista</em>", "You're on <em>the list</em>"), cuerpo: p(abre) + (antes ? p(antes) : "") + p(sigue), boton: { texto: t("Ver qué incluye la sala", "See what the room includes"), url: `${base}/#sala` }, base, idioma, pie, baja }),
    texto: `${abre}${antes ? ` ${antes}` : ""}\n\n${sigue}\n\n${base}/#sala\n\n${pie}${baja ? `\n${t("Salir de la lista", "Leave the list")}: ${baja}` : ""}`,
  };
}

// Correo de apertura a la lista de preregistro. antesDe: fecha de la apertura general, si todavía no llega.
export function correoApertura({ url, baja, antesDe }: { url: string; baja: string; antesDe: string | null }, base: string, idioma: Idioma = "es"): Correo {
  const t = traductor(idioma);
  const dia = antesDe ? new Date(antesDe).toLocaleDateString(region(idioma), { day: "numeric", month: "long", timeZone: "America/Mexico_City" }) : "";
  const partes = [
    dia
      ? t(`Te preregistraste, así que entras antes que los demás. Para el resto, la sala abre el ${dia}.`, `You pre-registered, so you get in before everyone else. For everyone else, the room opens on ${dia}.`)
      : t("Te preregistraste para entrar a la sala, y ya está abierta.", "You pre-registered to join the room, and it's now open."),
    t("Adentro tienes la terminal macro, la academia completa, las ideas de cada semana y la comunidad. También TFX Market Desk en vivo, de lunes a viernes, de 7:30 a 9:30 hora de Ciudad de México.", "Inside you'll find the macro terminal, the full academy, each week's ideas and the community. You also get TFX Market Desk live, Monday to Friday, 8:30 to 10:30 a.m. ET."),
    t("Cuesta $2,000 MXN al mes con el plan anual, en un solo pago de $24,000, o $2,400 MXN mes a mes.", "It costs $2,000 MXN a month on the annual plan, in one payment of $24,000 MXN, or $2,400 MXN month to month."),
    t("Elige tu plan, paga con tarjeta y crea tu cuenta con el mismo correo. Entras en ese momento.", "Choose your plan, pay by card and create your account with the same email. You're in right away."),
  ];
  const boton = t("Elegir mi plan y entrar", "Choose my plan and join");
  const pie = t("Te llega porque te preregistraste en la página de TFX Academy.", "You're getting this because you pre-registered on the TFX Academy website.");
  return {
    asunto: dia ? t("Ya puedes entrar a la sala TFX, un día antes", "You can join the TFX room now, a day early") : t("La sala TFX ya abrió", "The TFX room is open"),
    html: marco({ previo: partes[0], ceja: dia ? t("Entrada anticipada", "Early access") : t("Apertura", "Opening"), titulo: t("Ya puedes entrar a <em>la sala</em>", "You can now join <em>the room</em>"), cuerpo: partes.map(p).join(""), boton: { texto: boton, url }, riesgo: true, base, idioma, pie, baja }),
    texto: `${partes.join("\n\n")}\n\n${boton}: ${url}\n\n${avisoRiesgo(idioma)}\n\n${pie}\n${t("Salir de la lista", "Leave the list")}: ${baja}`,
  };
}
