import { redirect } from "next/navigation";
import { exigirEquipo } from "@/lib/admin";
import { destinatarios, enviar as enviarCorreo, urlBase } from "@/lib/correo";
import { correoAnuncio, type Anuncio } from "@/lib/correos/plantillas";
import { secreto } from "@/lib/entorno";
import { supabaseAdmin } from "@/lib/supabase/admin";
import Formulario from "./Formulario";
import s from "../admin.module.css";

export const dynamic = "force-dynamic";

// Correo que el equipo escribe a mano y se manda a los miembros con la sala vigente que no apagaron
// "Anuncios que manda el equipo" en Mi cuenta. Solo administradores.

const IR = "/admin/correo";

function leer(d: FormData): Anuncio | null {
  const t = (k: string, max: number) => String(d.get(k) ?? "").trim().slice(0, max);
  const a: Anuncio = { asunto: t("asunto", 120), titulo: t("titulo", 120), texto: t("texto", 6000), botonTexto: t("botonTexto", 40), botonUrl: t("botonUrl", 400), riesgo: d.get("riesgo") === "si" };
  return a.asunto.length >= 3 && a.titulo.length >= 3 && a.texto.length >= 10 ? a : null;
}

async function probar(d: FormData) {
  "use server";
  const { email } = await exigirEquipo(true);
  const a = leer(d);
  if (!a) redirect(`${IR}?error=datos`);
  const r = await enviarCorreo([{ email, idioma: "es" }], correoAnuncio({ ...a, asunto: `[Prueba] ${a.asunto}` }, await urlBase()));
  redirect(r.enviados ? `${IR}?ok=prueba` : `${IR}?error=${r.motivo === "sin configurar" ? "config" : "envio"}`);
}

async function enviar(d: FormData) {
  "use server";
  await exigirEquipo(true);
  const a = leer(d);
  if (!a || d.get("confirmo") !== "si") redirect(`${IR}?error=datos`);
  const para = await destinatarios("anuncios");
  const clave = `anuncio:${new Date().toISOString()}:${a.asunto.slice(0, 80)}`;
  const r = await enviarCorreo(para, correoAnuncio(a, await urlBase()), clave);
  redirect(r.enviados ? `${IR}?ok=enviado&n=${r.enviados}` : `${IR}?error=${r.motivo === "sin configurar" ? "config" : "envio"}`);
}

const ERRORES: Record<string, string> = {
  datos: "Falta el asunto, el título o el texto (o la casilla de confirmación).",
  config: "El envío de correos no está activo: falta la conexión con el servicio de correo.",
  envio: "No se pudo mandar. Intenta de nuevo en unos minutos.",
};

type Props = { searchParams: Promise<{ ok?: string; error?: string; n?: string }> };

export default async function MandarCorreo({ searchParams }: Props) {
  const { email } = await exigirEquipo(true);
  const q = await searchParams;
  const [para, base] = await Promise.all([destinatarios("anuncios"), urlBase()]);
  const { data: historial } = await supabaseAdmin().from("correos_enviados").select("clave, creado, destinatarios").like("clave", "anuncio:%").order("creado", { ascending: false }).limit(10);
  const activo = !!secreto("RESEND_API_KEY") && !!secreto("CORREO_REMITENTE");

  return (
    <>
      <h1 className={s.titulo}>
        Mandar un <span style={{ color: "var(--gold)" }}>correo</span>
      </h1>
      <p className={s.sub}>
        Para anuncios del equipo: una sesión especial, un cambio en la sala, una promoción. Le llega a los miembros con la sala vigente que no apagaron los anuncios en Mi cuenta. La prueba te llega a {email}.
      </p>
      {!activo && <p className={s.malo}>{ERRORES.config}</p>}
      {q.ok === "prueba" && <p className={s.ok}>Listo, revisa tu correo. Si se ve bien, márcalo y mándalo a todos.</p>}
      {q.ok === "enviado" && <p className={s.ok}>Enviado a {q.n} {q.n === "1" ? "miembro" : "miembros"}.</p>}
      {q.error && ERRORES[q.error] && <p className={s.malo}>{ERRORES[q.error]}</p>}
      <Formulario base={base} total={para.length} probar={probar} enviar={enviar} />
      {(historial ?? []).length > 0 && (
        <section className={s.caja2}>
          <h2>Enviados</h2>
          {(historial ?? []).map((h) => (
            <p key={h.clave} className={s.notaForma}>
              {new Intl.DateTimeFormat("es-MX", { timeZone: "America/Cancun", dateStyle: "medium", timeStyle: "short" }).format(new Date(h.creado))} · {h.clave.split(":").slice(4).join(":") || h.clave.split(":").slice(2).join(":")} · {h.destinatarios} {h.destinatarios === 1 ? "miembro" : "miembros"}
            </p>
          ))}
        </section>
      )}
    </>
  );
}
