import { NextResponse } from "next/server";
import { supabaseServidor } from "@/lib/supabase/server";
import { estadoDeSala } from "@/lib/sala";
import { sesionesVivo } from "@/lib/vivo";
import { youtubeId } from "@/lib/comunidad";

export const dynamic = "force-dynamic";

// Para la sección TV de la terminal: la sesión de TFX que está en vivo ahora (si se transmite por YouTube) y la próxima.
// Solo para quien tiene la sala activa; el video se entrega como id (nunca el enlace original).
export async function GET() {
  const supabase = await supabaseServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ vivo: null }, { status: 401 });
  const sala = await estadoDeSala(supabase, user);
  if (sala.tipo !== "activa") return NextResponse.json({ vivo: null }, { status: 403 });
  const [{ vivo, proxima }, { data: reps }] = await Promise.all([
    sesionesVivo(supabase),
    supabase.from("sesiones_vivo").select("id, titulo, inicia, repeticion").not("repeticion", "is", null).order("inicia", { ascending: false }).limit(30),
  ]);
  const repeticiones = (reps ?? [])
    .map((r) => ({ id: r.id as number, titulo: r.titulo as string, inicia: r.inicia as string, video: youtubeId(String(r.repeticion ?? "")) ?? "" }))
    .filter((r) => /^[\w-]{6,20}$/.test(r.video));
  const video = vivo ? youtubeId(vivo.enlace) : null;
  return NextResponse.json(
    {
      vivo: vivo && video && /^[\w-]{6,20}$/.test(video) ? { id: vivo.id, titulo: vivo.titulo, video } : null,
      proxima: proxima ? { titulo: proxima.titulo, inicia: proxima.inicia } : null,
      repeticiones,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
