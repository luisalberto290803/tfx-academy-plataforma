import { NextResponse, type NextRequest } from "next/server";
import { secreto } from "@/lib/entorno";
import { enviarSemanal } from "@/lib/correos/avisos";

// Resumen semanal automático. APAGADO desde el 16-dic-2026: el resumen lo manda el equipo a mano (Administración → Mandar correo).
// Sin el secreto CRON_TOKEN en el Worker esta ruta siempre responde 401. Para volver a encenderlo hace falta un proceso programado que la llame.
// Autorización: "Authorization: Bearer <CRON_TOKEN>" (secreto del Worker y de GitHub, nunca en el repo).
export async function POST(req: NextRequest) {
  const llave = secreto("CRON_TOKEN");
  const dada = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!llave || dada.length !== llave.length || dada !== llave) return NextResponse.json({ ok: false }, { status: 401 });
  const r = await enviarSemanal();
  return NextResponse.json({ ok: true, ...r });
}
