import { exigirEquipo } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { hace } from "@/lib/comunidad";
import { moderar } from "@/app/comunidad/acciones";
import s from "../admin.module.css";

export const dynamic = "force-dynamic";

export default async function AdminComunidad() {
  await exigirEquipo();
  const db = supabaseAdmin();
  const [{ data: reps, error }, { count: temas }, { count: mensajes }] = await Promise.all([
    db
      .from("reportes")
      .select("id, creado, motivo, mensaje_id, mensajes(id, autor, texto, oculto, hilo_id, canal, hilos(titulo))")
      .eq("revisado", false)
      .order("creado", { ascending: false })
      .limit(100),
    db.from("hilos").select("id", { count: "exact", head: true }),
    db.from("mensajes").select("id", { count: "exact", head: true }).gte("creado", new Date(Date.now() - 7 * 86400 * 1000).toISOString()),
  ]);
  type Rep = { id: number; creado: string; motivo: string | null; mensaje_id: number; mensajes: { id: number; autor: string; texto: string; oculto: boolean; hilo_id: number | null; canal: string; hilos: { titulo: string } | null } | null };
  // Un mensaje puede tener varios reportes: se agrupan.
  const porMensaje = new Map<number, { rep: Rep; veces: number }>();
  ((reps ?? []) as unknown as Rep[]).forEach((r) => {
    const ya = porMensaje.get(r.mensaje_id);
    if (ya) ya.veces++;
    else porMensaje.set(r.mensaje_id, { rep: r, veces: 1 });
  });
  const lista = [...porMensaje.values()];

  return (
    <>
      <h1 className={s.titulo}>
        La <span style={{ color: "var(--gold)" }}>comunidad</span>
      </h1>
      <p className={s.sub}>
        Aquí llegan los mensajes que reportan los alumnos. Fijar, cerrar u ocultar temas se hace directo en <a href="/comunidad">la comunidad</a>: con tu cuenta del equipo ves los botones de moderación.
      </p>
      {error ? (
        <p className={s.malo}>Falta correr la migración 010 en Supabase.</p>
      ) : (
        <>
          <div className={s.cifras}>
            <div className={s.cifra}>
              <span>Reportes por revisar</span>
              <b>{lista.length}</b>
            </div>
            <div className={s.cifra}>
              <span>Temas en total</span>
              <b>{temas ?? 0}</b>
            </div>
            <div className={s.cifra}>
              <span>Mensajes en 7 días</span>
              <b>{mensajes ?? 0}</b>
            </div>
          </div>
          {lista.length === 0 ? (
            <p className={s.vacio}>No hay reportes pendientes.</p>
          ) : (
            lista.map(({ rep, veces }) => {
              const msg = rep.mensajes;
              return (
                <div key={rep.mensaje_id} className={s.caja2}>
                  <span style={{ fontSize: 14, color: "var(--muted)" }}>
                    {veces} {veces === 1 ? "reporte" : "reportes"} · último {hace(rep.creado)} · {msg ? `# ${msg.canal}${msg.hilos ? `, ${msg.hilos.titulo}` : ""}` : ""}
                  </span>
                  <b style={{ whiteSpace: "pre-wrap", lineHeight: 1.5 }}>{msg?.texto ?? "Mensaje borrado"}</b>
                  <span style={{ fontSize: 14, color: "var(--muted)" }}>Escribió {msg?.autor}</span>
                  <div className={s.acciones2}>
                    {msg && !msg.oculto && (
                      <form action={moderar}>
                        <input type="hidden" name="accion" value="ocultarMensaje" />
                        <input type="hidden" name="id" value={msg.id} />
                        <input type="hidden" name="desde" value="admin" />
                        <button type="submit" className={s.btnOro}>
                          Ocultar mensaje
                        </button>
                      </form>
                    )}
                    <form action={moderar}>
                      <input type="hidden" name="accion" value="revisado" />
                      <input type="hidden" name="id" value={rep.mensaje_id} />
                      <input type="hidden" name="desde" value="admin" />
                      <button type="submit" className={s.btnLinea}>
                        Está bien, dejarlo
                      </button>
                    </form>
                    {msg && (
                      <a className={s.btnMini} href={`/comunidad?c=${msg.canal}${msg.hilo_id ? `&h=${msg.hilo_id}` : ""}#m${msg.id}`}>
                        Ver en la conversación
                      </a>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </>
      )}
    </>
  );
}
