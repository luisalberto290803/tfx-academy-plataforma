// Rutas de la academia según el diagnóstico de bienvenida. Mismas reglas que el lienzo (Onboarding).

export type Respuestas = { exp?: string; meta?: string; inst?: string[]; tiempo?: string };
export type NombreRuta = "Base" | "Macro" | "Fondeo";

// Las preguntas del diagnóstico de bienvenida (también las usa el panel para mostrar las respuestas de cada miembro).
export const PREGUNTAS: { k: keyof Respuestas; t: string; a: string; multi?: boolean; o: [string, string][] }[] = [
  { k: "exp", t: "¿Cuánto tiempo llevas operando?", a: "Para saber desde dónde arrancas.", o: [["nunca", "Nunca he operado"], ["menos1", "Menos de 1 año"], ["1a3", "De 1 a 3 años"], ["mas3", "Más de 3 años"]] },
  { k: "meta", t: "¿Qué buscas en la sala?", a: "Elige la que más se acerque.", o: [["cero", "Aprender desde cero"], ["consistencia", "Ser consistente"], ["fondeo", "Pasar una prueba de fondeo"], ["macro", "Operar con análisis macro"]] },
  { k: "inst", t: "¿Qué operas o quieres operar?", a: "Puedes elegir varias.", multi: true, o: [["divisas", "Divisas"], ["oro", "Oro"], ["indices", "Índices"], ["cripto", "Cripto"]] },
  { k: "tiempo", t: "¿Cuánto tiempo tienes a la semana?", a: "Con esto calculamos tu ritmo.", o: [["menos3", "Menos de 3 horas"], ["3a7", "De 3 a 7 horas"], ["mas7", "Más de 7 horas"], ["nose", "Todavía no sé"]] },
];

// La academia tiene un solo curso. Las rutas cambian el enfoque y el modo de la terminal, no las clases.
export const CURSOS: Record<string, [string, number]> = {
  pp: ["Programa profesional", 30],
};

export const RUTAS: Record<NombreRuta, { porque: string; cursos: string[]; modo: string; nivel: "simple" | "pro" }> = {
  Base: {
    porque: "Empiezas desde lo básico. Ve el Programa profesional en orden, sin saltarte clases, y usa la terminal en modo Simple para leerla sin enredarte.",
    cursos: ["pp"],
    modo: "Terminal en modo Simple para que la leas sin enredarte",
    nivel: "simple",
  },
  Macro: {
    porque: "Ya operas. Ve el programa completo y pon atención especial a los indicadores líderes y a la volatilidad: es lo que vas a leer todos los días en la terminal.",
    cursos: ["pp"],
    modo: "Terminal en modo Pro, con explicaciones a la mano",
    nivel: "pro",
  },
  Fondeo: {
    porque: "Vas por una cuenta fondeada. Sigue el programa hasta la operativa profesional del final y usa la terminal para preparar cada sesión antes de operar.",
    cursos: ["pp"],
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
