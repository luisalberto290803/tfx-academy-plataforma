// Canales de la comunidad. Viven en la tabla public.canales (migración 015) y el equipo los maneja en
// Administración → Canales. La lista de abajo es la original del Discord y solo se usa de respaldo si la tabla no existe.
// Para leerlos en el servidor: canales() de lib/canales.ts.
//   tipo "chat": conversación general del canal y, aparte, temas (hilos) dentro del canal.
//   tipo "foro": solo temas, con etiquetas para filtrar.
//   publica "equipo": solo el equipo (y el bot de reportes); "todos": cualquier miembro con nombre real.

import { region, traductor, type Idioma } from "./idioma";

export type Canal = {
  slug: string;
  nombre: string;
  desc: string;
  categoria: string;
  tipo: "chat" | "foro";
  publica: "equipo" | "todos";
  etiquetas?: string[];
};

export const CANALES_BASE: Canal[] = [
  { slug: "reglas-del-servidor", nombre: "reglas", desc: "Las reglas para participar en la comunidad. Léelas antes de escribir.", categoria: "Lee esto", tipo: "chat", publica: "equipo" },

  { slug: "nuevos-usuarios", nombre: "nuevos-usuarios", desc: "Conoce a los nuevos integrantes de la sala.", categoria: "Comunidad", tipo: "chat", publica: "equipo" },
  { slug: "conceptos", nombre: "conceptos", desc: "Glosario de palabras y abreviaciones que se usan en la sala.", categoria: "Comunidad", tipo: "chat", publica: "equipo" },
  { slug: "recursos", nombre: "recursos", desc: "Links oficiales, brokers, prop firms y herramientas que usa la comunidad.", categoria: "Comunidad", tipo: "chat", publica: "equipo" },
  { slug: "broker-cfds", nombre: "broker-cfds", desc: "Apertura de cuentas con los brokers aliados, retiros y uso del backoffice.", categoria: "Comunidad", tipo: "chat", publica: "equipo" },

  { slug: "avisos", nombre: "avisos", desc: "Inicio de cada sesión, link del directo y cambios o cancelaciones de sesiones, repeticiones y reportes.", categoria: "TFX Terminal", tipo: "chat", publica: "equipo" },
  { slug: "resultados", nombre: "resultados", desc: "Trades ganadores y perdedores, y tus retiros.", categoria: "TFX Terminal", tipo: "chat", publica: "todos" },
  { slug: "track-record", nombre: "track-record", desc: "Seguimiento semanal del reto de fondeo del equipo.", categoria: "TFX Terminal", tipo: "chat", publica: "equipo" },
  { slug: "direccion-institucional", nombre: "direccion-institucional", desc: "Cada día: flujo diario de mercado y sentimiento.", categoria: "TFX Terminal", tipo: "chat", publica: "equipo" },
  { slug: "chat-miembros", nombre: "chat-miembros", desc: "Platica con otros traders de la sala.", categoria: "TFX Terminal", tipo: "chat", publica: "todos" },
  { slug: "investigacion", nombre: "investigacion", desc: "Análisis por sesión: Asia, Pre NY y NY.", categoria: "TFX Terminal", tipo: "chat", publica: "equipo" },
  { slug: "documentos", nombre: "documentos", desc: "Playbooks y documentos en PDF.", categoria: "TFX Terminal", tipo: "chat", publica: "equipo" },
  { slug: "indicadores-economicos", nombre: "indicadores-economicos", desc: "Un reporte por cada dato macro que se publica.", categoria: "TFX Terminal", tipo: "chat", publica: "equipo" },
  { slug: "bloomberg", nombre: "bloomberg", desc: "Resumen del inicio de semana y notas de mercado.", categoria: "TFX Terminal", tipo: "chat", publica: "equipo" },
  { slug: "yt-videos", nombre: "yt-videos", desc: "Videos de YouTube que vale la pena ver.", categoria: "TFX Terminal", tipo: "chat", publica: "todos" },
  { slug: "pt-terminal", nombre: "pt-terminal", desc: "Reportes de Prime Terminal: análisis semanal y reportes bancarios.", categoria: "TFX Terminal", tipo: "chat", publica: "equipo" },
  { slug: "mrkt-terminal", nombre: "mrkt-terminal", desc: "Reportes de MRKT AI: seguimiento de instrumentos, asistente por sesión y Trump Tracker.", categoria: "TFX Terminal", tipo: "chat", publica: "equipo" },
  {
    slug: "central-banks",
    nombre: "central-banks",
    desc: "Una publicación por banco central y mes.",
    categoria: "TFX Terminal",
    tipo: "foro",
    publica: "equipo",
    etiquetas: ["USD", "EUR", "GBP", "JPY", "AUD", "NZD", "CAD", "CHF"],
  },
  { slug: "silva-trades", nombre: "trades-del-equipo", desc: "Ideas de trading del equipo con escenario, exposición y precio de entrada.", categoria: "TFX Terminal", tipo: "foro", publica: "equipo", etiquetas: ["FX", "Índices", "Metales"] },
  { slug: "bank-research", nombre: "bank-research", desc: "Reportes bancarios del día.", categoria: "TFX Terminal", tipo: "chat", publica: "equipo" },
  { slug: "daily-reports", nombre: "daily-reports", desc: "Daily Report.", categoria: "TFX Terminal", tipo: "chat", publica: "equipo" },
  { slug: "resumen-ejecutivo", nombre: "resumen-ejecutivo", desc: "Resumen ejecutivo del día.", categoria: "TFX Terminal", tipo: "chat", publica: "equipo" },
  { slug: "weekly-recap", nombre: "weekly-recap", desc: "Weekly Recap.", categoria: "TFX Terminal", tipo: "chat", publica: "equipo" },
];

// Categorías en el orden en que aparecen sus canales.
export const categoriasDe = (lista: Canal[]) => [...new Set(lista.map((c) => c.categoria))];

// El canal pedido; si no existe, el primero donde publican todos (o el primero de la lista).
export const canalEn = (lista: Canal[], slug?: string | null): Canal => lista.find((c) => c.slug === slug) ?? lista.find((c) => c.publica === "todos") ?? lista[0];

// Dirección del canal a partir de su nombre: minúsculas, sin acentos, con guiones.
export const slugDe = (nombre: string) =>
  nombre
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/^#+/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

export const REGLAS = "Se comparte análisis, no señales para copiar. Nada de promesas de rentabilidad ni de vender cursos o cuentas. Trata a todos con respeto.";

export function hace(iso: string, idioma: Idioma = "es"): string {
  const t = traductor(idioma);
  const seg = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (seg < 60) return t("ahora", "now");
  if (seg < 3600) return t(`hace ${Math.floor(seg / 60)} min`, `${Math.floor(seg / 60)} min ago`);
  if (seg < 86400) return t(`hace ${Math.floor(seg / 3600)} h`, `${Math.floor(seg / 3600)} h ago`);
  const d = Math.floor(seg / 86400);
  if (d === 1) return t("ayer", "yesterday");
  if (d < 7) return t(`hace ${d} días`, `${d} days ago`);
  return new Date(iso).toLocaleDateString(region(idioma), { day: "numeric", month: "short", timeZone: "America/Mexico_City" });
}

export function iniciales(autor: string, equipo: boolean): string {
  if (equipo) return "TFX";
  const p = autor.replace(/\./g, "").split(/\s+/).filter(Boolean);
  return ((p[0]?.[0] ?? "?") + (p[1]?.[0] ?? "")).toUpperCase();
}

// Nombre y apellido: el mismo filtro de entrada que tenía el Discord.
export const nombreReal = (nombre: string) => nombre.trim().split(/\s+/).filter((x) => x.length > 1).length >= 2;

// ID de un video de YouTube dentro de un texto, para mostrarlo como video.
export function youtubeId(url: string): string | null {
  try {
    const u = new URL(url);
    const h = u.hostname.replace(/^www\.|^m\./, "");
    if (h === "youtu.be") return u.pathname.slice(1).split("/")[0] || null;
    if (h === "youtube.com") {
      if (u.searchParams.get("v")) return u.searchParams.get("v");
      const m = u.pathname.match(/^\/(live|shorts|embed)\/([\w-]{6,})/);
      return m ? m[2] : null;
    }
  } catch {
    return null;
  }
  return null;
}
