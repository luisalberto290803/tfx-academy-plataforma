// Canales de la comunidad. Son fijos en el código: agregar uno es agregar una línea aquí.
export type Canal = { slug: string; nombre: string; desc: string; soloEquipo?: boolean };

export const CANALES: Canal[] = [
  { slug: "anuncios", nombre: "anuncios", desc: "Avisos del equipo de TFX. Solo publica el equipo.", soloEquipo: true },
  { slug: "ideas-de-la-semana", nombre: "ideas-de-la-semana", desc: "Para comentar las ideas y reportes que se publican." },
  { slug: "operaciones", nombre: "operaciones", desc: "Comparte tu análisis antes y después de operar." },
  { slug: "dudas-de-la-terminal", nombre: "dudas-de-la-terminal", desc: "Cómo leer cada módulo de la terminal." },
  { slug: "programa-profesional", nombre: "programa-profesional", desc: "Dudas y apuntes sobre las clases del programa." },
  { slug: "psicotrading", nombre: "psicotrading", desc: "Disciplina, rachas y manejo de las emociones." },
];

export const canalDe = (slug?: string) => CANALES.find((c) => c.slug === slug) ?? CANALES[1];

export const REGLAS = "Se comparte análisis, no señales para copiar. Nada de promesas de rentabilidad ni de vender cursos o cuentas. Trata a todos con respeto.";

export function hace(iso: string): string {
  const seg = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (seg < 60) return "ahora";
  if (seg < 3600) return `hace ${Math.floor(seg / 60)} min`;
  if (seg < 86400) return `hace ${Math.floor(seg / 3600)} h`;
  const d = Math.floor(seg / 86400);
  if (d === 1) return "ayer";
  if (d < 7) return `hace ${d} días`;
  return new Date(iso).toLocaleDateString("es-MX", { day: "numeric", month: "short", timeZone: "America/Mexico_City" });
}

export function iniciales(autor: string, equipo: boolean): string {
  if (equipo) return "TFX";
  const p = autor.replace(/\./g, "").split(/\s+/).filter(Boolean);
  return ((p[0]?.[0] ?? "?") + (p[1]?.[0] ?? "")).toUpperCase();
}
