import { NextResponse, type NextRequest } from "next/server";
import { supabaseServidor } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { textos } from "@/lib/idioma-servidor";

// Entrega el PDF de una publicación con un enlace que vence en 5 minutos.
// La consulta va con la sesión del miembro: si no tiene sala, la base no le devuelve la publicación.
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { t } = await textos();
  const supabase = await supabaseServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL(`/acceso?siguiente=/ideas?p=p-${id}`, request.url));
  const { data } = await supabase.from("publicaciones").select("pdf_path").eq("id", Number(id)).maybeSingle();
  if (!data?.pdf_path) return new NextResponse(t("No encontramos ese PDF.", "We couldn't find that PDF."), { status: 404 });
  const { data: firmado } = await supabaseAdmin().storage.from("reportes").createSignedUrl(data.pdf_path, 300);
  if (!firmado?.signedUrl) return new NextResponse(t("No pudimos abrir el PDF. Intenta de nuevo.", "We couldn't open the PDF. Try again."), { status: 502 });
  return NextResponse.redirect(firmado.signedUrl);
}
