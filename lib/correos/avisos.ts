import { supabaseAdmin } from "../supabase/admin";
import { destinatarios, enviar, urlBase } from "../correo";
import { CAMPOS, type Publicacion } from "../publicaciones";
import { canalEn } from "../comunidad";
import { canales } from "../canales";
import { correoAvisoComunidad, correoEnVivo, correoPublicacion, correoSemanal } from "./plantillas";

// Cada aviso se manda una sola vez (la clave queda en correos_enviados) y solo a quien no lo apagó en Mi cuenta.

export async function avisarPublicacion(id: number) {
  const { data } = await supabaseAdmin().from("publicaciones").select(CAMPOS).eq("id", id).maybeSingle();
  const pub = data as Publicacion | null;
  if (!pub?.publicado_en) return;
  const base = await urlBase();
  return enviar(await destinatarios("ideas"), (i) => correoPublicacion(pub, base, i), `pub:${id}`);
}

export async function avisarEnVivo(id: number) {
  const { data: s } = await supabaseAdmin().from("sesiones_vivo").select("id, titulo, inicia, en_vivo").eq("id", id).maybeSingle();
  if (!s?.en_vivo) return;
  const base = await urlBase();
  return enviar(await destinatarios("vivo"), (i) => correoEnVivo(s, base, i), `vivo:${id}`);
}

export async function avisarComunidad(mensajeId: number) {
  const { data: m } = await supabaseAdmin().from("mensajes").select("id, canal, hilo_id, texto, aviso, oculto").eq("id", mensajeId).maybeSingle();
  if (!m?.aviso || m.oculto) return;
  const c = canalEn((await canales()).lista, m.canal);
  const base = await urlBase();
  return enviar(
    await destinatarios("comunidad"),
    (i) => correoAvisoComunidad({ id: m.id, canal: m.canal, nombreCanal: c.nombre, texto: m.texto, hilo: m.hilo_id }, base, i),
    `comunidad:${mensajeId}`,
  );
}

// Lo publicado en los últimos 7 días y las sesiones de los próximos 7. Clave por fecha: una vez por semana.
export async function enviarSemanal() {
  const db = supabaseAdmin();
  const ahora = Date.now();
  const desde = new Date(ahora - 7 * 86400 * 1000).toISOString();
  const hasta = new Date(ahora + 7 * 86400 * 1000).toISOString();
  const [{ data: pubs }, { data: ses }] = await Promise.all([
    db.from("publicaciones").select(CAMPOS).not("publicado_en", "is", null).gte("publicado_en", desde).order("publicado_en", { ascending: false }).limit(20),
    db.from("sesiones_vivo").select("titulo, inicia").eq("cancelada", false).is("termino", null).gte("inicia", new Date(ahora).toISOString()).lte("inicia", hasta).order("inicia").limit(10),
  ]);
  const hoy = new Date(ahora).toLocaleDateString("en-CA", { timeZone: "America/Mexico_City" });
  const base = await urlBase();
  return enviar(await destinatarios("semanal"), (i) => correoSemanal({ pubs: (pubs ?? []) as Publicacion[], sesiones: ses ?? [], desde }, base, i), `semanal:${hoy}`);
}
