import { meta, textos } from "@/lib/idioma-servidor";
import type { T } from "@/lib/idioma";
import Documento, { type Seccion } from "../_legal/Documento";

export const generateMetadata = () => meta(["Aviso de riesgo · TFX Academy", "Risk disclosure · TFX Academy"]);

const secciones = (t: T): Seccion[] => [
  [t("En resumen", "In short"), t("El trading de divisas, materias primas e índices con CFDs implica alto riesgo y puede causar la pérdida de todo o parte del capital. Los resultados pasados no garantizan resultados futuros. Contenido educativo, no asesoría de inversión personalizada.", "Trading currencies, commodities and indices with CFDs carries a high level of risk and can result in the loss of all or part of your capital. Past results do not guarantee future results. Educational content, not personalized investment advice.")],
  [t("Qué significa", "What it means"), t("Operar con apalancamiento puede hacer que pierdas más rápido de lo que esperas. Opera solo con dinero que puedas perder sin afectar tu vida diaria.", "Trading with leverage can make you lose money faster than you expect. Only trade with money you can afford to lose without affecting your daily life.")],
  [t("Pruebas de fondeo", "Prop firm challenges"), t("Pasar o no una prueba de fondeo depende de ti y de las reglas de cada empresa. No garantizamos que la vayas a pasar.", "Whether you pass a prop firm challenge depends on you and on each firm's rules. We don't guarantee that you will pass.")],
  [t("La terminal y las ideas", "The terminal and the ideas"), t("Los datos, modelos y escenarios muestran lo que ha pasado antes en situaciones parecidas. No son señales de entrada ni predicciones.", "The data, models and scenarios show what has happened before in similar situations. They are not entry signals or predictions.")],
];

export default async function AvisoRiesgo() {
  const { t } = await textos();
  return <Documento ruta="/aviso-de-riesgo" titulo={t("Aviso de riesgo", "Risk disclosure")} fecha={t("9 de diciembre de 2026", "December 9, 2026")} secciones={secciones(t)} />;
}
