// Rutas de la academia según el diagnóstico de bienvenida. Mismas reglas que el lienzo (Onboarding).

export type Respuestas = { exp?: string; meta?: string; inst?: string[]; tiempo?: string };
export type NombreRuta = "Base" | "Macro" | "Fondeo";

export const CURSOS: Record<string, [string, number]> = {
  bas: ["Básicos del Trading", 14],
  psi: ["Psicotrading Acelerado", 14],
  fun: ["Fundación Técnica", 50],
  pri: ["Principios Macro", 1],
  tm: ["Trading Macroeconómico", 29],
  rep: ["Repeticiones Live Trading", 24],
};

export const RUTAS: Record<NombreRuta, { porque: string; cursos: string[]; modo: string; nivel: "simple" | "pro" }> = {
  Base: {
    porque: "Empiezas desde lo básico y subes hasta el análisis macro. Primero entiendes el mercado, luego la cabeza del trader y al final la parte técnica y macro.",
    cursos: ["bas", "psi", "fun", "pri", "tm"],
    modo: "Terminal en modo Simple para que la leas sin enredarte",
    nivel: "simple",
  },
  Macro: {
    porque: "Ya operas. Tu ruta va directo al análisis macro para darte contexto y consistencia, con las repeticiones en vivo para ver cómo se aplica.",
    cursos: ["pri", "tm", "psi", "rep"],
    modo: "Terminal en modo Pro, con explicaciones a la mano",
    nivel: "pro",
  },
  Fondeo: {
    porque: "Vas por una cuenta fondeada. Tu ruta se centra en la operativa macro y en la disciplina para aguantar las reglas de una prueba.",
    cursos: ["tm", "rep", "psi"],
    modo: "Terminal en modo Pro. Si quieres ir más rápido, la mentoría 1 a 1 está en tu cuenta",
    nivel: "pro",
  },
};

export function rutaDe(r: Respuestas): NombreRuta {
  if (r.exp === "nunca" || r.exp === "menos1" || r.meta === "cero") return "Base";
  if (r.meta === "fondeo" || r.exp === "mas3") return "Fondeo";
  return "Macro";
}

export type Onboarding = { respuestas?: Respuestas; ruta?: NombreRuta; completado?: string; omitido?: boolean };
