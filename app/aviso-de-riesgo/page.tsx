import type { Metadata } from "next";
import Documento, { type Seccion } from "../_legal/Documento";

export const metadata: Metadata = { title: "Aviso de riesgo · TFX Academy" };

const SECCIONES: Seccion[] = [
  ["En resumen", "El trading de divisas, materias primas e índices con CFDs implica alto riesgo y puede causar la pérdida de todo o parte del capital. Los resultados pasados no garantizan resultados futuros. Contenido educativo, no asesoría de inversión personalizada."],
  ["Qué significa", "Operar con apalancamiento puede hacer que pierdas más rápido de lo que esperas. Opera solo con dinero que puedas perder sin afectar tu vida diaria."],
  ["Pruebas de fondeo", "Pasar o no una prueba de fondeo depende de ti y de las reglas de cada empresa. No garantizamos que la vayas a pasar."],
  ["La terminal y las ideas", "Los datos, modelos y escenarios muestran lo que ha pasado antes en situaciones parecidas. No son señales de entrada ni predicciones."],
];

export default function AvisoRiesgo() {
  return <Documento ruta="/aviso-de-riesgo" titulo="Aviso de riesgo" fecha="9 de diciembre de 2026" secciones={SECCIONES} />;
}
