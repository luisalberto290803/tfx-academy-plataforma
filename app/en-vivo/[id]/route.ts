import { NextResponse, type NextRequest } from "next/server";
import { supabaseServidor } from "@/lib/supabase/server";
import { estadoDeSala } from "@/lib/sala";
import { enlaceSeguro } from "@/lib/vivo";

// Lleva al enlace de la sesión en vivo. El enlace no se pone en la página: solo se entrega aquí,
// a quien tiene la sala activa (las reglas de Supabase lo vuelven a revisar).
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await supabaseServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const ir = (ruta: string) => NextResponse.redirect(new URL(ruta, req.url));
  if (!user) return ir(`/acceso?siguiente=/inicio`);
  const sala = await estadoDeSala(supabase, user);
  if (sala.tipo !== "activa") return ir("/sin-acceso?lugar=inicio");
  const { data } = await supabase.from("sesiones_vivo").select("enlace, termino").eq("id", Number(id)).maybeSingle();
  const url = data && !data.termino ? enlaceSeguro(data.enlace) : null;
  return url ? NextResponse.redirect(url) : ir("/inicio");
}
