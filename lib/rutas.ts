// Rutas de la academia según el diagnóstico de bienvenida. Mismas reglas que el lienzo (Onboarding).

export type Respuestas = { exp?: string; meta?: string; inst?: string[]; tiempo?: string };
export type NombreRuta = "Base" | "Macro" | "Fondeo";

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
