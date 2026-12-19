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
  const { vivo, proxima } = await sesionesVivo(supabase);
  const video = vivo ? youtubeId(vivo.enlace) : null;
  return NextResponse.json(
    {
      vivo: vivo && video && /^[\w-]{6,20}$/.test(video) ? { id: vivo.id, titulo: vivo.titulo, video } : null,
      proxima: proxima ? { titulo: proxima.titulo, inicia: proxima.inicia } : null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
