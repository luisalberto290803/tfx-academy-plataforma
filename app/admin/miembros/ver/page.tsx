import { exigirEquipo } from "@/lib/admin";
import { fechaLarga } from "@/lib/sala";
import { cuentasPorCorreo, miembros, pesos } from "@/lib/admin-datos";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { preguntas, rutas, type NombreRuta, type Respuestas } from "@/lib/rutas";
import s from "../../admin.module.css";

export const dynamic = "force-dynamic";

const fechaHora = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString("es-MX", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Mexico_City" }) : "Nunca";
const hace = (iso: string | null | undefined) => {
  if (!iso) return "";
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 864e5);
  return d <= 0 ? "hoy" : d === 1 ? "ayer" : `hace ${d} días`;
};
const minutos = (seg: number) => (seg < 3600 ? `${Math.round(seg / 60)} min` : `${(seg / 3600).toFixed(1)} h`);

type Leccion = { id: number; orden: number; codigo: string | null; titulo: string; duracion: number };
type Prog = { leccion_id: number; segundos: number; vista: boolean; vista_en: string | null; actualizado: string };

// Ficha de un miembro para darle seguimiento: datos, acceso, bienvenida, academia y comunidad.
export default async function Ficha({ searchParams }: { searchParams: Promise<{ correo?: string }> }) {
  await exigirEquipo(true);
  const correo = String((await searchParams).correo ?? "").trim().toLowerCase();
  const [cuentas, filas] = await Promise.all([cuentasPorCorreo(), miembros()]);
  const c = cuentas.get(correo);
  const fila = filas.find((f) => f.email === correo);

  if (!c) {
    return (
      <>
        <a href="/admin/miembros" className={s.notaForma}>← Miembros</a>
        <h1 className={s.titulo}>{correo || "Miembro"}</h1>
        <p className={s.sub}>Este correo todavía no tiene cuenta en la plataforma, así que no hay actividad que mostrar.</p>
      </>
    );
  }

  const db = supabaseAdmin();
  const [{ data: lecs }, { data: prog }, { count: mensajes }, { count: temas }, { data: ultimoMsg }, { data: visto }, { count: enClases }, { data: calif }] = await Promise.all([
    db.from("lecciones").select("id, orden, codigo, titulo, duracion").order("orden"),
    db.from("progreso").select("leccion_id, segundos, vista, vista_en, actualizado").eq("user_id", c.id),
    db.from("mensajes").select("id", { count: "exact", head: true }).eq("user_id", c.id),
    db.from("hilos").select("id", { count: "exact", head: true }).eq("user_id", c.id),
    db.from("mensajes").select("creado, canal").eq("user_id", c.id).order("creado", { ascending: false }).limit(1).maybeSingle(),
    db.from("comunidad_visto").select("visto_en").eq("user_id", c.id).order("visto_en", { ascending: false }).limit(1).maybeSingle(),
    db.from("preguntas").select("id", { count: "exact", head: true }).eq("user_id", c.id),
    db.from("calificaciones").select("nota, comentario, actualizado").eq("user_id", c.id).maybeSingle(),
  ]);

  const lecciones = (lecs ?? []) as Leccion[];
  const avance = new Map(((prog ?? []) as Prog[]).map((p) => [p.leccion_id, p]));
  const vistas = lecciones.filter((l) => avance.get(l.id)?.vista).length;
  const pct = lecciones.length ? Math.round((vistas / lecciones.length) * 100) : 0;
  const segundos = [...avance.values()].reduce((a, p) => a + (p.segundos || 0), 0);
  const ultimaClase = [...avance.values()].sort((a, b) => b.actualizado.localeCompare(a.actualizado))[0];
  const siguiente = lecciones.find((l) => !avance.get(l.id)?.vista);

  const ob = (c.onboarding ?? {}) as { respuestas?: Respuestas; ruta?: NombreRuta; completado?: string };
  const respuesta = (k: keyof Respuestas) => {
    const v = ob.respuestas?.[k];
    const q = preguntas().find((p) => p.k === k);
    const lista = Array.isArray(v) ? v : v ? [v] : [];
    return lista.map((x) => q?.o.find((o) => o[0] === x)?.[1] ?? x).join(", ") || "Sin respuesta";
  };

  const wa = c.whatsapp.replace(/[^\d+]/g, "");
  const estadoTxt = { activa: "Activa", cancela: "Activa hasta su fecha", rechazado: "Pago rechazado", vencida: "Vencida" };

  return (
    <>
      <a href="/admin/miembros" className={s.notaForma} style={{ color: "var(--gold)" }}>
        ← Miembros
      </a>
      <h1 className={s.titulo}>
        {c.nombre || <span style={{ color: "var(--gold)" }}>Sin nombre</span>}
      </h1>
      <p className={s.sub}>
        {c.email}
        {c.whatsapp && (
          <>
            {" · "}
            <a href={`https://wa.me/${wa.replace(/^\+/, "")}`} target="_blank" rel="noopener" style={{ color: "var(--gold)" }}>
              WhatsApp {c.whatsapp}
            </a>
          </>
        )}
      </p>

      <div className={s.cifras}>
        <div className={s.cifra}>
          <span>Academia</span>
          <b>{pct}%</b>
          <small>
            {vistas} de {lecciones.length} clases · {minutos(segundos)} vistos
          </small>
        </div>
        <div className={s.cifra}>
          <span>Bienvenida</span>
          <b>{c.bienvenida === "hecha" ? "Hecha" : c.bienvenida === "omitida" ? "La saltó" : "Pendiente"}</b>
          <small>{ob.ruta ? `Ruta ${ob.ruta}` : "Sin ruta todavía"}</small>
        </div>
        <div className={s.cifra}>
          <span>Último acceso</span>
          <b style={{ fontSize: 20 }}>{hace(c.ultimoAcceso) || "Nunca"}</b>
          <small>{fechaHora(c.ultimoAcceso)}</small>
        </div>
        <div className={s.cifra}>
          <span>Comunidad</span>
          <b>{mensajes ?? 0}</b>
          <small>
            mensajes · {temas ?? 0} temas · {enClases ?? 0} preguntas en clases
          </small>
        </div>
      </div>

      <div className={s.dos}>
        <section className={s.caja2} style={{ flex: "1 1 320px" }}>
          <h2>Cuenta y acceso</h2>
          <p className={s.notaForma}>Cuenta creada: {fechaHora(c.creada)}</p>
          {fila ? (
            <>
              <p className={s.notaForma}>
                Plan: {fila.plan} · {estadoTxt[fila.estado]}
                {fila.mensual ? ` · aporta ${pesos(fila.mensual)} al mes` : ""}
              </p>
              <p className={s.notaForma}>{fila.fecha ? `${fila.manual ? "Fecha de corte" : "Renueva o termina"}: ${fechaLarga(fila.fecha)}` : "Sin fecha de fin"}</p>
              <p className={s.notaForma}>{fila.manual ? "Alta manual (no paga con tarjeta todavía)" : "Paga con tarjeta"}</p>
            </>
          ) : (
            <p className={s.notaForma}>No tiene plan ni alta manual.</p>
          )}
        </section>

        <section className={s.caja2} style={{ flex: "1 1 320px" }}>
          <h2>Diagnóstico de bienvenida</h2>
          {c.bienvenida === "hecha" ? (
            <>
              {preguntas().map((p) => (
                <p key={p.k} className={s.notaForma}>
                  {p.t} <b style={{ color: "var(--ink)" }}>{respuesta(p.k)}</b>
                </p>
              ))}
              {ob.ruta && <p className={s.notaForma}>{rutas()[ob.ruta].porque}</p>}
              <p className={s.notaForma}>La hizo el {fechaHora(ob.completado)}.</p>
            </>
          ) : (
            <p className={s.notaForma}>{c.bienvenida === "omitida" ? "Se saltó la bienvenida, así que no hay respuestas." : "Todavía no hace la bienvenida."}</p>
          )}
        </section>

        <section className={s.caja2} style={{ flex: "1 1 320px" }}>
          <h2>Comunidad y opinión</h2>
          <p className={s.notaForma}>Último mensaje: {ultimoMsg ? `${fechaHora(ultimoMsg.creado)} en #${ultimoMsg.canal}` : "Nunca ha escrito"}</p>
          <p className={s.notaForma}>Última visita a la comunidad: {fechaHora(visto?.visto_en)}</p>
          <p className={s.notaForma}>
            Calificación del curso: {calif ? `${calif.nota} de 5${calif.comentario ? ` · "${calif.comentario}"` : ""}` : "Todavía no califica"}
          </p>
        </section>
      </div>

      <section className={s.caja2}>
        <h2>Avance por clase</h2>
        <p className={s.notaForma}>
          {ultimaClase ? `Última actividad en clases: ${fechaHora(ultimaClase.actualizado)}.` : "No ha abierto ninguna clase."}
          {siguiente ? ` Le toca: ${siguiente.codigo ? `${siguiente.codigo} · ` : ""}${siguiente.titulo}.` : lecciones.length ? " Terminó todas las clases." : ""}
        </p>
        <div className={s.tabla}>
          <table>
            <thead>
              <tr>
                <th>Clase</th>
                <th>Estado</th>
                <th>Visto</th>
                <th>Fecha</th>
              </tr>
            </thead>
            <tbody>
              {lecciones.map((l) => {
                const p = avance.get(l.id);
                const parte = p && l.duracion ? Math.min(100, Math.round((p.segundos / l.duracion) * 100)) : 0;
                return (
                  <tr key={l.id}>
                    <td>
                      {l.codigo ? `${l.codigo} · ` : ""}
                      {l.titulo}
                    </td>
                    <td>{p?.vista ? "Vista" : p && p.segundos > 30 ? "Empezada" : "Sin ver"}</td>
                    <td>{p?.vista ? "100%" : p ? `${parte}%` : "—"}</td>
                    <td>{p ? fechaLarga(p.vista_en ?? p.actualizado) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
