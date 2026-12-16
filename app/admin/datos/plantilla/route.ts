import { exigirEquipo } from "@/lib/admin";
import { plantilla } from "@/lib/datos-manuales";
import { manualActual } from "../manual";

export const dynamic = "force-dynamic";

// Plantilla en Markdown con los valores que tiene hoy la terminal, lista para cambiar los números y volver a subir.
export async function GET() {
  await exigirEquipo();
  const hoy = new Date().toISOString().slice(0, 10);
  return new Response(plantilla(await manualActual()), {
    headers: { "Content-Type": "text/markdown; charset=utf-8", "Content-Disposition": `attachment; filename="datos-manuales-${hoy}.md"`, "Cache-Control": "no-store" },
  });
}
