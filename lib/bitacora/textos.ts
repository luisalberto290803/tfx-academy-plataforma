import { region, traductor, type Idioma } from "../idioma";
import type { Analisis, ClaveHabito, Habito } from "./analisis";

export const dinero = (x: number, idioma: Idioma, signo = false) =>
  `${x < 0 ? "-" : signo && x > 0 ? "+" : ""}$${Math.abs(x).toLocaleString(region(idioma), { maximumFractionDigits: 0 })}`;
export const porciento = (x: number) => `${Math.round(x * 100)}%`;
export const hora = (h: number) => `${String(h % 24).padStart(2, "0")}:00`;
export const duracion = (min: number) => (min < 90 ? `${Math.round(min)} min` : `${(min / 60).toFixed(1)} h`);

export type TextoHabito = { titulo: string; dato: string; prueba: string };

// Qué se encontró y qué probar. Describe lo que pasó en la cuenta: no recomienda comprar ni vender nada.
export function textoHabito(h: Habito, idioma: Idioma): TextoHabito {
  const t = traductor(idioma);
  const d = h.dato;
  const neto = dinero(h.neto, idioma, true);
  switch (h.clave) {
    case "lote":
      return {
        titulo: t("Subes el lote después de perder", "You increase your lot size after a loss"),
        dato: t(`En ${h.veces} de ${h.de} entradas después de una pérdida en el mismo instrumento usaste en promedio ${d.veces} veces el lote anterior.`, `In ${h.veces} of ${h.de} entries after a loss on the same instrument, you used ${d.veces} times the previous lot size on average.`),
        prueba: t("Fija tu lote antes de empezar el día y no lo cambies hasta el día siguiente.", "Set your lot size before the day starts and don't change it until the next day."),
      };
    case "revancha":
      return {
        titulo: t("Vuelves a entrar muy rápido después de perder", "You jump back in too fast after a loss"),
        dato: t(`${h.veces} veces abriste otra operación a los pocos minutos de perder (${d.minutos} en la mediana). Ganaste ${porciento(d.acierto)} de ellas, contra ${porciento(d.aciertoResto)} del resto. Suman ${neto}.`, `${h.veces} times you opened another trade within minutes of losing (median: ${d.minutos}). You won ${porciento(d.acierto)} of them, versus ${porciento(d.aciertoResto)} of the rest. They add up to ${neto}.`),
        prueba: t("Después de una pérdida, espera al menos 30 minutos y escribe por qué entrarías otra vez.", "After a loss, wait at least 30 minutes and write down why you would enter again."),
      };
    case "horario":
      return {
        titulo: t(`Entre ${hora(d.hora)} y ${hora(d.hora + 1)} es donde más pierdes`, `You lose the most between ${hora(d.hora)} and ${hora(d.hora + 1)}`),
        dato: t(`Abriste ${h.veces} operaciones en esa hora. Ganaste ${porciento(d.acierto)} y el resultado fue ${neto}.`, `You opened ${h.veces} trades in that hour. You won ${porciento(d.acierto)} and the result was ${neto}.`),
        prueba: t("Deja de operar esa hora dos semanas y compara.", "Skip that hour for two weeks and compare."),
      };
    case "exceso":
      return {
        titulo: t("Hay días en que operas de más", "Some days you overtrade"),
        dato: t(`En ${h.veces} de ${h.de} días abriste ${d.enEsosDias} operaciones en promedio. Tu día normal es de ${d.normal}. Esos días suman ${neto}.`, `On ${h.veces} of ${h.de} days you opened ${d.enEsosDias} trades on average. Your normal day is ${d.normal}. Those days add up to ${neto}.`),
        prueba: t("Pon un máximo de operaciones por día y cierra la plataforma al llegar.", "Set a maximum number of trades per day and close the platform when you reach it."),
      };
    case "promediar":
      return {
        titulo: t("Agregas a una operación que va en contra", "You add to a losing position"),
        dato: t(`${h.veces} veces abriste otra en la misma dirección y a peor precio, con la primera todavía abierta. Esas entradas suman ${neto}.`, `${h.veces} times you opened another trade in the same direction at a worse price while the first was still open. Those entries add up to ${neto}.`),
        prueba: t("Decide el riesgo total antes de la primera entrada y no lo aumentes.", "Decide your total risk before the first entry and don't increase it."),
      };
    case "aguantar":
      return {
        titulo: t("Aguantas las pérdidas más que las ganancias", "You hold losers longer than winners"),
        dato: t(`Tus operaciones perdedoras duran ${duracion(d.perdedoras)} y las ganadoras ${duracion(d.ganadoras)} (mediana).`, `Your losing trades last ${duracion(d.perdedoras)} and your winners ${duracion(d.ganadoras)} (median).`),
        prueba: t("Escribe tu salida antes de entrar, la buena y la mala, y respeta las dos.", "Write down your exit before you enter, both good and bad, and stick to both."),
      };
    case "sinStop":
      return {
        titulo: t("Operas sin stop loss", "You trade without a stop loss"),
        dato: t(`${h.veces} de ${h.de} operaciones cerraron sin stop loss registrado. Suman ${neto}.`, `${h.veces} of ${h.de} trades closed with no stop loss on record. They add up to ${neto}.`),
        prueba: t("Pon el stop en la misma orden de entrada.", "Set the stop in the same entry order."),
      };
  }
}

// Las reglas como se leen en el resumen: qué conviene hacer, no qué se hizo mal.
export const nombreRegla = (idioma: Idioma): Record<ClaveHabito, string> => {
  const t = traductor(idioma);
  return {
    lote: t("Mantener el lote después de perder", "Keep your lot size after a loss"),
    revancha: t("Esperar 30 minutos después de perder", "Wait 30 minutes after a loss"),
    horario: t("Evitar tu peor hora", "Avoid your worst hour"),
    exceso: t("No operar de más en un día", "Don't overtrade in a day"),
    promediar: t("No agregar a una operación en contra", "Don't add to a losing trade"),
    aguantar: t("Cortar las pérdidas a tiempo", "Cut losses in time"),
    sinStop: t("Usar siempre stop loss", "Always use a stop loss"),
  };
};

// Etiqueta corta para la lista de operaciones.
export const etiquetaHabito = (idioma: Idioma): Record<ClaveHabito, string> => {
  const t = traductor(idioma);
  return {
    lote: t("Lote más grande", "Bigger lot"), revancha: t("Entrada rápida", "Fast re-entry"), horario: t("Peor hora", "Worst hour"),
    exceso: t("Día cargado", "Busy day"), promediar: t("Agregó en contra", "Added to loser"), aguantar: t("Pérdida larga", "Long loser"), sinStop: t("Sin stop", "No stop"),
  };
};

// Dos cifras lado a lado que explican el hábito de un vistazo. La primera es la que hay que mirar.
export function comparacion(h: Habito, idioma: Idioma): { nota: string; filas: [string, number, string][] } {
  const t = traductor(idioma), d = h.dato;
  switch (h.clave) {
    case "lote": return { nota: t("Tamaño del lote", "Lot size"), filas: [[t("Después de perder", "After a loss"), d.veces, `${d.veces}x`], [t("La operación perdida", "The losing trade"), 1, "1x"]] };
    case "revancha": return { nota: t("Operaciones ganadas", "Trades won"), filas: [[t("Entrando rápido", "Fast re-entry"), d.acierto, porciento(d.acierto)], [t("El resto", "The rest"), d.aciertoResto, porciento(d.aciertoResto)]] };
    case "horario": return { nota: t("Operaciones ganadas", "Trades won"), filas: [[t(`De ${hora(d.hora)} a ${hora(d.hora + 1)}`, `${hora(d.hora)} to ${hora(d.hora + 1)}`), d.acierto, porciento(d.acierto)], [t("Toda la cuenta", "Whole account"), d.aciertoTotal, porciento(d.aciertoTotal)]] };
    case "exceso": return { nota: t("Operaciones por día", "Trades per day"), filas: [[t("Días cargados", "Busy days"), d.enEsosDias, String(d.enEsosDias)], [t("Día normal", "Normal day"), d.normal, String(d.normal)]] };
    case "aguantar": return { nota: t("Cuánto duran", "How long they last"), filas: [[t("Perdedoras", "Losers"), d.perdedoras, duracion(d.perdedoras)], [t("Ganadoras", "Winners"), d.ganadoras, duracion(d.ganadoras)]] };
    case "promediar": return { nota: t("Operaciones", "Trades"), filas: [[t("Agregadas en contra", "Added to a loser"), h.veces, String(h.veces)], [t("El resto", "The rest"), h.de - h.veces, String(h.de - h.veces)]] };
    case "sinStop": return { nota: t("Operaciones", "Trades"), filas: [[t("Sin stop loss", "No stop loss"), h.veces, String(h.veces)], [t("Con stop loss", "With stop loss"), h.de - h.veces, String(h.de - h.veces)]] };
  }
}

// La conclusión en una frase, sin IA: cómo va y qué atender primero.
export function veredicto(a: Analisis, idioma: Idioma): { como: string; que: string } {
  const t = traductor(idioma);
  const f = a.factor;
  const como = f === null ? t("No tienes pérdidas registradas", "You have no recorded losses") : f >= 1.1 ? t("Vas ganando", "You're ahead") : f > 0.95 ? t("Vas casi a mano", "You're about even") : t("Vas perdiendo", "You're behind");
  if (!a.suficiente) return { como, que: t("Todavía hay pocas operaciones para señalar hábitos. Aparecen a partir de 30.", "There aren't enough trades yet to point out habits. They appear from 30 on.") };
  const h = a.habitos[0];
  if (!h) return { como, que: t("Cumples las siete reglas. Sigue así y revisa otra vez la próxima semana.", "You're following all seven rules. Keep it up and check again next week.") };
  return { como, que: `${t("Empieza por aquí:", "Start here:")} ${textoHabito(h, idioma).titulo.replace(/^./, (c) => c.toLowerCase())}.` };
}
