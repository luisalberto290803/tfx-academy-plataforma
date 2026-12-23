import { region, traductor, type Idioma } from "../idioma";
import type { Habito } from "./analisis";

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
