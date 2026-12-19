import { NextResponse, type NextRequest } from "next/server";
import { supabaseServidor } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

// Consulta ligera para la comunidad en vivo: devuelve el último mensaje de la conversación abierta y el último de
// toda la comunidad. La página la pregunta cada pocos segundos y solo se vuelve a dibujar cuando algo cambió.
// Pasa por la sesión del miembro, así que las reglas de acceso (sala activa, mensajes ocultos) aplican igual.
export async function GET(req: NextRequest) {
  const supabase = await supabaseServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  const canal = req.nextUrl.searchParams.get("c") ?? "";
  const hilo = Number(req.nextUrl.searchParams.get("h")) || null;

  let aqui = supabase.from("mensajes").select("id").eq("canal", canal).order("id", { ascending: false }).limit(1);
  aqui = hilo ? aqui.eq("hilo_id", hilo) : aqui.is("hilo_id", null);
  const [a, t] = await Promise.all([aqui.maybeSingle(), supabase.from("mensajes").select("id").order("id", { ascending: false }).limit(1).maybeSingle()]);
  return NextResponse.json({ aqui: a.data?.id ?? 0, todos: t.data?.id ?? 0 }, { headers: { "Cache-Control": "no-store" } });
}
