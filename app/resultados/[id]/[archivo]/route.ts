import { NextResponse, type NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

// Archivos públicos de los testimonios (video o imagen). Solo se entregan los de testimonios visibles.
// Atiende Range para que el video se pueda adelantar y para Safari/iPhone, que lo exigen.

type ObjetoR2 = { body: ReadableStream; size: number; httpEtag: string; httpMetadata?: { contentType?: string }; range?: { offset: number; length: number } };
type BucketR2 = { get(clave: string, opciones?: { range?: { offset: number; length?: number } }): Promise<ObjetoR2 | null>; head(clave: string): Promise<{ size: number; httpEtag: string; httpMetadata?: { contentType?: string } } | null> };

function bucket(): BucketR2 | null {
  try {
    const env = getCloudflareContext().env as unknown as Record<string, unknown>;
    return (env.TERMINAL as BucketR2) ?? null;
  } catch {
    return null;
  }
}

const CACHE = "public, max-age=604800, immutable";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string; archivo: string }> }) {
  const { id, archivo } = await params;
  if (archivo !== "video" && archivo !== "imagen") return new NextResponse(null, { status: 404 });
  const { data: t } = await supabaseAdmin().from("testimonios").select("imagen_key, video_key, visible").eq("id", Number(id)).maybeSingle();
  const clave = archivo === "video" ? t?.video_key : t?.imagen_key;
  if (!t?.visible || !clave) return new NextResponse(null, { status: 404 });
  const b = bucket();
  if (!b) return new NextResponse(null, { status: 503 });

  const cab = await b.head(clave);
  if (!cab) return new NextResponse(null, { status: 404 });
  const tipo = cab.httpMetadata?.contentType ?? (archivo === "video" ? "video/mp4" : "image/jpeg");
  const base = { "content-type": tipo, "accept-ranges": "bytes", "cache-control": CACHE, etag: cab.httpEtag, "x-content-type-options": "nosniff" };

  const rango = request.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
  if (rango && (rango[1] || rango[2])) {
    const total = cab.size;
    let inicio = rango[1] ? Number(rango[1]) : total - Number(rango[2]);
    let fin = rango[1] && rango[2] ? Number(rango[2]) : total - 1;
    inicio = Math.max(0, inicio);
    fin = Math.min(total - 1, fin);
    if (inicio > fin) return new NextResponse(null, { status: 416, headers: { "content-range": `bytes */${total}` } });
    const obj = await b.get(clave, { range: { offset: inicio, length: fin - inicio + 1 } });
    if (!obj) return new NextResponse(null, { status: 404 });
    return new NextResponse(obj.body, { status: 206, headers: { ...base, "content-length": String(fin - inicio + 1), "content-range": `bytes ${inicio}-${fin}/${total}` } });
  }

  const obj = await b.get(clave);
  if (!obj) return new NextResponse(null, { status: 404 });
  return new NextResponse(obj.body, { headers: { ...base, "content-length": String(obj.size) } });
}
