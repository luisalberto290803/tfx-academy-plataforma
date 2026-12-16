import { exigirEquipo } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { secreto } from "@/lib/entorno";
import { destinatarios, urlBase } from "@/lib/correo";
import { CAMPOS, type Publicacion } from "@/lib/publicaciones";
import { correoAvisoComunidad, correoEnVivo, correoPublicacion, correoSemanal } from "@/lib/correos/plantillas";
import s from "../admin.module.css";

export const dynamic = "force-dynamic";

// Vista previa de los correos que manda la plataforma, con lo último que se publicó (o un ejemplo marcado como tal).
export default async function AdminCorreos() {
  await exigirEquipo();
  const db = supabaseAdmin();
  const base = await urlBase();
  const [{ data: pubs }, { data: ses }, { data: msg }, ideas, vivo, comunidad, semanal] = await Promise.all([
    db.from("publicaciones").select(CAMPOS).not("publicado_en", "is", null).order("publicado_en", { ascending: false }).limit(5),
    db.from("sesiones_vivo").select("id, titulo, inicia").eq("cancelada", false).order("inicia", { ascending: false }).limit(3),
    db.from("mensajes").select("id, canal, hilo_id, texto").eq("es_equipo", true).eq("oculto", false).order("creado", { ascending: false }).limit(1),
    destinatarios("ideas"),
    destinatarios("vivo"),
    destinatarios("comunidad"),
    destinatarios("semanal"),
  ]);
  const ejemplo: Publicacion = {
    id: 0,
    creado: new Date().toISOString(),
    publicado_en: new Date().toISOString(),
    tipo: "idea",
    titulo: "Ejemplo de idea (así se vería)",
    resumen: "Aquí va el resumen corto que escribe el equipo al publicar la idea.",
    contexto: null,
    invalidacion: "Aquí va qué invalidaría la idea.",
    pares: ["EURUSD"],
    niveles: [{ k: "Entrada", v: "Ejemplo" }],
    pdf_path: null,
    autor: null,
    imagenes: [],
    enlaces: [],
  };
  const lista = (pubs ?? []) as Publicacion[];
  const sesion = ses?.[0] ?? { id: 0, titulo: "Ejemplo de sesión en vivo", inicia: new Date().toISOString() };
  const aviso = msg?.[0] ?? { id: 0, canal: "avisos", hilo_id: null, texto: "Ejemplo de aviso del equipo en la comunidad." };
  const correos = [
    { nombre: "Idea o reporte nuevo", a: ideas.length, c: correoPublicacion(lista[0] ?? ejemplo, base) },
    { nombre: "Sesión en vivo", a: vivo.length, c: correoEnVivo(sesion, base) },
    { nombre: "Aviso en la comunidad", a: comunidad.length, c: correoAvisoComunidad({ id: aviso.id, canal: aviso.canal, nombreCanal: aviso.canal, texto: aviso.texto, hilo: aviso.hilo_id }, base) },
    { nombre: "Resumen semanal", a: semanal.length, c: correoSemanal({ pubs: lista, sesiones: [], desde: "" }, base) },
  ];
  const listo = !!secreto("RESEND_API_KEY") && !!secreto("CORREO_REMITENTE");

  return (
    <>
      <h1 className={s.titulo}>
        Los <span style={{ color: "var(--gold)" }}>correos</span>
      </h1>
      <p className={listo ? s.ok : s.malo}>
        {listo
          ? "El envío está activo."
          : "El envío todavía no está activo: falta configurar Resend con el dominio (RESEND_API_KEY y CORREO_REMITENTE). Mientras tanto no sale ningún correo."}
      </p>
      <p className={s.sub}>
        Se mandan solos al publicar una idea o reporte por primera vez, al empezar una sesión en vivo, al marcar un mensaje de la comunidad como aviso para todos, y el resumen cada domingo a las 6 pm. Cada miembro elige cuáles recibe en Mi cuenta. Si el contenido todavía no existe, la vista previa usa un ejemplo marcado como tal.
      </p>
      {correos.map(({ nombre, a, c }) => (
        <section key={nombre} className={s.caja2}>
          <h2>{nombre}</h2>
          <span style={{ fontSize: 14, color: "var(--muted)" }}>
            Asunto: {c.asunto} · Lo recibirían {a} {a === 1 ? "miembro" : "miembros"}
          </span>
          <iframe title={`Vista previa: ${nombre}`} srcDoc={c.html} style={{ width: "100%", height: 560, border: "1px solid var(--line)", borderRadius: 12, background: "#111" }} sandbox="" />
        </section>
      ))}
    </>
  );
}
