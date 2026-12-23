// Rutas de la academia según el diagnóstico de bienvenida. Mismas reglas que el lienzo (Onboarding).

import { traductor, type Idioma } from "./idioma";

export type Respuestas = { exp?: string; meta?: string; inst?: string[]; tiempo?: string };
export type NombreRuta = "Base" | "Macro" | "Fondeo";

// Las preguntas del diagnóstico de bienvenida (también las usa el panel para mostrar las respuestas de cada miembro).
export const preguntas = (idioma: Idioma = "es"): { k: keyof Respuestas; t: string; a: string; multi?: boolean; o: [string, string][] }[] => {
  const t = traductor(idioma);
  return [
  { k: "exp", t: t("¿Cuánto tiempo llevas operando?", "How long have you been trading?"), a: t("Para saber desde dónde arrancas.", "So we know where you're starting from."), o: [["nunca", t("Nunca he operado", "I've never traded")], ["menos1", t("Menos de 1 año", "Less than 1 year")], ["1a3", t("De 1 a 3 años", "1 to 3 years")], ["mas3", t("Más de 3 años", "More than 3 years")]] },
  { k: "meta", t: t("¿Qué buscas en la sala?", "What are you looking for in the room?"), a: t("Elige la que más se acerque.", "Pick the closest one."), o: [["cero", t("Aprender desde cero", "Learn from scratch")], ["consistencia", t("Ser consistente", "Become consistent")], ["fondeo", t("Pasar una prueba de fondeo", "Pass a prop firm challenge")], ["macro", t("Operar con análisis macro", "Trade with macro analysis")]] },
  { k: "inst", t: t("¿Qué operas o quieres operar?", "What do you trade, or want to trade?"), a: t("Puedes elegir varias.", "You can choose more than one."), multi: true, o: [["divisas", t("Divisas", "Currencies")], ["oro", t("Oro", "Gold")], ["indices", t("Índices", "Indices")], ["cripto", t("Cripto", "Crypto")]] },
  { k: "tiempo", t: t("¿Cuánto tiempo tienes a la semana?", "How much time do you have each week?"), a: t("Con esto calculamos tu ritmo.", "We use this to set your pace."), o: [["menos3", t("Menos de 3 horas", "Less than 3 hours")], ["3a7", t("De 3 a 7 horas", "3 to 7 hours")], ["mas7", t("Más de 7 horas", "More than 7 hours")], ["nose", t("Todavía no sé", "Not sure yet")]] },
  ];
};

// La academia tiene un solo curso. Las rutas cambian el enfoque y el modo de la terminal, no las clases.
export const cursos = (idioma: Idioma = "es"): Record<string, [string, number]> => ({
  pp: [traductor(idioma)("Programa profesional", "Professional Program"), 30],
});

// El nombre guardado en la cuenta no cambia ("Fondeo"); esto es solo cómo se muestra.
export const nombreRuta = (ruta: NombreRuta, idioma: Idioma = "es") => traductor(idioma)(ruta, { Base: "Foundations", Macro: "Macro", Fondeo: "Funding" }[ruta]);

export const rutas = (idioma: Idioma = "es"): Record<NombreRuta, { porque: string; cursos: string[]; modo: string; nivel: "simple" | "pro" }> => {
  const t = traductor(idioma);
  return {
  Base: {
    porque: t("Empiezas desde lo básico. Ve el Programa profesional en orden, sin saltarte clases, y usa la terminal en modo Simple para leerla sin enredarte.", "You're starting with the basics. Watch the Professional Program in order, without skipping lessons, and use the terminal in Simple mode so it's easy to read."),
    cursos: ["pp"],
    modo: t("Terminal en modo Simple para que la leas sin enredarte", "Terminal in Simple mode, so it's easy to read"),
    nivel: "simple",
  },
  Macro: {
    porque: t("Ya operas. Ve el programa completo y pon atención especial a los indicadores líderes y a la volatilidad: es lo que vas a leer todos los días en la terminal.", "You already trade. Watch the full program and pay special attention to leading indicators and volatility: that's what you'll read every day in the terminal."),
    cursos: ["pp"],
    modo: t("Terminal en modo Pro, con explicaciones a la mano", "Terminal in Pro mode, with explanations at hand"),
    nivel: "pro",
  },
  Fondeo: {
    porque: t("Vas por una cuenta fondeada. Sigue el programa hasta la operativa profesional del final y usa la terminal para preparar cada sesión antes de operar.", "You're going for a funded account. Follow the program through to the professional trading lessons at the end and use the terminal to prepare every session before you trade."),
    cursos: ["pp"],
    modo: t("Terminal en modo Pro. Si quieres ir más rápido, la mentoría 1 a 1 está en tu cuenta", "Terminal in Pro mode. If you want to move faster, 1-on-1 mentoring is available from your account"),
    nivel: "pro",
  },
  };
};

export function rutaDe(r: Respuestas): NombreRuta {
  if (r.exp === "nunca" || r.exp === "menos1" || r.meta === "cero") return "Base";
  if (r.meta === "fondeo" || r.exp === "mas3") return "Fondeo";
  return "Macro";
}

export type Onboarding = { respuestas?: Respuestas; ruta?: NombreRuta; completado?: string; omitido?: boolean };
