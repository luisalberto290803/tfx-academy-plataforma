import { NextResponse, type NextRequest } from "next/server";
import { secreto } from "@/lib/entorno";
import { enviarSemanal } from "@/lib/correos/avisos";

// Resumen semanal por correo. Lo llama el proceso programado .github/workflows/correo-semanal.yml cada domingo.
// Autorización: "Authorization: Bearer <CRON_TOKEN>" (secreto del Worker y de GitHub, nunca en el repo).
export async function POST(req: NextRequest) {
  const llave = secreto("CRON_TOKEN");
  const dada = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!llave || dada.length !== llave.length || dada !== llave) return NextResponse.json({ ok: false }, { status: 401 });
  const r = await enviarSemanal();
  return NextResponse.json({ ok: true, ...r });
}
