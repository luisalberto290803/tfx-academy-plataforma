import Anthropic from "@anthropic-ai/sdk";
import { jsonSchemaOutputFormat } from "@anthropic-ai/sdk/helpers/json-schema";
import { secreto } from "../entorno";
import type { Idioma } from "../idioma";
import type { Analisis } from "./analisis";
import { textoHabito } from "./textos";

// Lectura con IA de la bitácora. Recibe solo el resumen ya calculado: nunca el número de cuenta, la contraseña,
// el nombre ni el correo del alumno. Usa su propia llave para poder revocarla sin afectar los motivos del día.
export const MODELO = "claude-opus-5-6";
export type Lectura = { resumen: string; cambios: { titulo: string; texto: string }[]; pregunta: string };

export const iaLista = () => Boolean(secreto("ANTHROPIC_API_KEY"));

const FORMA = {
  type: "object",
  additionalProperties: false,
  required: ["resumen", "cambios", "pregunta"],
  properties: {
    resumen: { type: "string" },
    cambios: {
      type: "array",
      items: { type: "object", additionalProperties: false, required: ["titulo", "texto"], properties: { titulo: { type: "string" }, texto: { type: "string" } } },
    },
    pregunta: { type: "string" },
  },
} as const;

const SISTEMA = `Eres quien revisa la bitácora de un alumno de una academia de trading. Le ayudas a ver con objetividad lo que ya hizo.
Recibes métricas y hábitos ya calculados. Usa solo esas cifras: no calcules otras ni inventes causas, emociones o datos que no estén ahí.

- resumen: 2 o 3 frases con lo más importante de su operativa, incluido algo que hace bien si los datos lo muestran.
- cambios: de 1 a 3, del que más le resta al que menos. titulo corto; texto de 2 frases con la cifra que lo prueba y una acción concreta para la próxima semana. Si no hay hábitos señalados, un solo cambio: seguir registrando.
- pregunta: una sola pregunta para que reflexione sobre su operativa.

Habla de tú, directo y con respeto, sin regañar. Sin guiones largos ni frases de relleno.
No recomiendes comprar ni vender ningún instrumento, no pronostiques precios y no prometas resultados. Una misma operación puede contar en varios hábitos, así que no sumes sus costos.`;

export function resumenParaIA(a: Analisis, idioma: Idioma) {
  return {
    operaciones: a.n, desde: a.desde.slice(0, 10), hasta: a.hasta.slice(0, 10), resultado: a.neto,
    acierto: Math.round(a.acierto * 100), factor_de_ganancia: a.factor, ganancia_media: a.ganaMedia, perdida_media: a.pierdeMedia, mayor_caida: a.caidaMax,
    habitos: a.habitos.map((h) => ({ ...textoHabito(h, idioma), resto_a_la_cuenta: h.costo })),
  };
}

export async function leerConIA(a: Analisis, idioma: Idioma): Promise<Lectura> {
  const cliente = new Anthropic({ apiKey: secreto("ANTHROPIC_API_KEY"), timeout: 60_000, maxRetries: 1 });
  const r = await cliente.beta.messages.create({
    model: MODELO,
    max_tokens: 8000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: jsonSchemaOutputFormat(FORMA) },
    system: SISTEMA,
    messages: [{ role: "user", content: `Escribe en ${idioma === "en" ? "inglés" : "español de México"}.\n\n${JSON.stringify(resumenParaIA(a, idioma))}` }],
  });
  if (r.stop_reason !== "end_turn") throw new Error(`La lectura terminó con ${r.stop_reason}`);
  const l = JSON.parse(r.content.filter((b) => b.type === "text").map((b) => b.text).join("")) as Lectura;
  if (typeof l.resumen !== "string" || typeof l.pregunta !== "string" || !Array.isArray(l.cambios)) throw new Error("La lectura llegó incompleta");
  const limpio = (x: unknown) => String(x ?? "").replace(/\s*[—–]\s*/g, ", ").trim();
  return { resumen: limpio(l.resumen), cambios: l.cambios.slice(0, 3).map((c) => ({ titulo: limpio(c.titulo), texto: limpio(c.texto) })), pregunta: limpio(l.pregunta) };
}
