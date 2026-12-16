import { exigirEquipo } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { miembros, pesos } from "@/lib/admin-datos";
import { fechaCorta, TIPOS, type Publicacion } from "@/lib/publicaciones";
import { secreto } from "@/lib/entorno";
import s from "../admin.module.css";

// Porcentaje de miembros activos que ya hicieron la bienvenida (diagnóstico y ruta).
async function onboarding(correos: string[]): Promise<number | null> {
  if (correos.length === 0) return null;
  const { data, error } = await supabaseAdmin().auth.admin.listUsers({ perPage: 1000 });
  if (error) return null;
  const activos = new Set(correos.map((c) => c.toLowerCase()));
  const usuarios = data.users.filter((u) => u.email && activos.has(u.email.toLowerCase()));
  if (usuarios.length === 0) return 0;
  const hechos = usuarios.filter((u) => (u.user_metadata?.onboarding as { completado?: string } | undefined)?.completado).length;
  return Math.round((hechos / usuarios.length) * 100);
}

export default async function Resumen() {
  await exigirEquipo(true);
  const db = supabaseAdmin();
  const [filas, { count: aplicaciones }, { data: pubs }, { count: borradores }] = await Promise.all([
    miembros(),
    db.from("aplicaciones_mentoria").select("id", { count: "exact", head: true }).eq("estado", "nueva"),
    db.from("publicaciones").select("id, tipo, titulo, publicado_en").not("publicado_en", "is", null).order("publicado_en", { ascending: false }).limit(4),
    db.from("publicaciones").select("id", { count: "exact", head: true }).is("publicado_en", null),
  ]);
  const activas = filas.filter((f) => f.estado === "activa" || f.estado === "cancela");
  const rechazados = filas.filter((f) => f.estado === "rechazado").length;
  const recurrente = activas.reduce((suma, f) => suma + f.mensual, 0);
  const ob = await onboarding(activas.map((f) => f.email));
  const ultimas = (pubs as Pick<Publicacion, "id" | "tipo" | "titulo" | "publicado_en">[] | null) ?? [];
  const avance = Math.min(100, Math.round((recurrente / 72000) * 100));

  const enSemana = filas.filter((f) => f.manual && f.estado === "cancela" && f.fecha && Date.parse(f.fecha) - Date.now() < 7 * 86400000).length;
  const correosListos = !!secreto("RESEND_API_KEY") && !!secreto("CORREO_REMITENTE");
  const atencion = [
    !correosListos && { t: "Los correos no están saliendo", d: "Falta la conexión con el servicio de correo: a los miembros no les llegan avisos.", href: "/admin/correos", cta: "Ver detalle" },
    enSemana > 0 && { t: `${enSemana} ${enSemana === 1 ? "alta manual vence" : "altas manuales vencen"} esta semana`, d: "Si no agregan su tarjeta, se les cierra la sala en su fecha de corte.", href: "/admin/miembros?filtro=activos", cta: "Ver quiénes" },
    rechazados > 0 && { t: `${rechazados} ${rechazados === 1 ? "cobro rechazado" : "cobros rechazados"}`, d: "Stripe los reintenta solo; si no pasan, toca escribirles.", href: "/admin/miembros?filtro=rechazado", cta: "Ver lista" },
    (aplicaciones ?? 0) > 0 && { t: `${aplicaciones} ${aplicaciones === 1 ? "aplicación nueva" : "aplicaciones nuevas"} a mentoría`, d: "Escríbeles por WhatsApp para confirmar la llamada.", href: "/admin/mentoria", cta: "Ver aplicaciones" },
    (borradores ?? 0) > 0 && { t: `${borradores} ${borradores === 1 ? "borrador" : "borradores"} sin publicar`, d: "Nadie los ve hasta que se publiquen.", href: "/admin/publicar", cta: "Revisar" },
  ].filter(Boolean) as { t: string; d: string; href: string; cta: string }[];

  return (
    <>
      <h1 className={s.titulo}>
        Cómo va la <span style={{ color: "var(--gold)" }}>sala</span>
      </h1>
      <div className={s.cifras}>
        <div className={s.cifra}>
          <span>Suscriptores activos</span>
          <b>{activas.length}</b>
          <small>Meta: unos 34</small>
        </div>
        <div className={s.cifra}>
          <span>Recurrente al mes</span>
          <b>{pesos(recurrente)}</b>
          <small>{avance}% de los 72,000 · anuales entre 12</small>
        </div>
        <div className={s.cifra}>
          <span>Cobros rechazados</span>
          <b>{rechazados}</b>
          <small>Stripe los reintenta solo</small>
        </div>
        <div className={s.cifra}>
          <span>Bienvenida completa</span>
          <b>{ob === null ? "—" : `${ob}%`}</b>
          <small>De los miembros activos</small>
        </div>
      </div>

      <div className={s.dos}>
        <section className={s.caja2} style={{ flex: "1 1 360px" }}>
          <h2>Necesitan atención</h2>
          {atencion.length === 0 && <p className={s.notaForma}>Nada pendiente por ahora.</p>}
          {atencion.map((a) => (
            <div key={a.t} className={s.fila2}>
              <span>
                <b>{a.t}</b>
                <small>{a.d}</small>
              </span>
              <a className={s.btnMini} href={a.href}>
                {a.cta}
              </a>
            </div>
          ))}
        </section>
        <section className={s.caja2} style={{ flex: "1 1 360px" }}>
          <h2>Publicado últimamente</h2>
          {ultimas.length === 0 && <p className={s.notaForma}>Todavía no hay nada publicado desde la plataforma.</p>}
          {ultimas.map((p) => (
            <div key={p.id} className={s.fila2}>
              <span>
                <b>{p.titulo}</b>
                <small>
                  {TIPOS[p.tipo]} · {fechaCorta(p.publicado_en)}
                </small>
              </span>
            </div>
          ))}
          <a className={s.btnOro} href="/admin/publicar" style={{ alignSelf: "flex-start" }}>
            Publicar algo nuevo
          </a>
        </section>
      </div>
      <p className={s.notaForma}>
        Correos: {correosListos ? "el envío está activo" : "el envío no está activo"} ·{" "}
        <a href="/admin/correos" style={{ color: "var(--gold)" }}>
          ver cómo le llegan a los miembros
        </a>
      </p>
    </>
  );
}
