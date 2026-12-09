import { revalidatePath } from "next/cache";
import { exigirEquipo } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";
import s from "../admin.module.css";

const ESTADOS = [
  ["nueva", "Nueva"],
  ["contactada", "Contactada"],
  ["llamada", "Llamada hecha"],
  ["cerrada", "Cerrada (compró)"],
  ["descartada", "Descartada"],
] as const;

async function cambiarEstado(datos: FormData) {
  "use server";
  await exigirEquipo(true);
  const id = Number(datos.get("id"));
  const estado = String(datos.get("estado"));
  if (!id || !ESTADOS.some(([k]) => k === estado)) return;
  await supabaseAdmin().from("aplicaciones_mentoria").update({ estado }).eq("id", id);
  revalidatePath("/admin/mentoria");
}

const fechaHora = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("es-MX", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Mexico_City" })
    : "Sin horario";

export default async function AdminMentoria() {
  await exigirEquipo(true);
  const { data, error } = await supabaseAdmin()
    .from("aplicaciones_mentoria")
    .select("id, creado, nombre, correo, whatsapp, cuenta, meta, freno, preferencia, estado")
    .order("creado", { ascending: false })
    .limit(200);
  const filas = data ?? [];
  const nuevas = filas.filter((f) => f.estado === "nueva").length;
  const cerradas = filas.filter((f) => f.estado === "cerrada").length;

  return (
    <>
      <h1 className={s.titulo}>
        Aplicaciones a <span style={{ color: "var(--gold)" }}>mentoría</span>
      </h1>
      <div className={s.cifras}>
        <div className={s.cifra}>
          <span>Por contactar</span>
          <b>{nuevas}</b>
        </div>
        <div className={s.cifra}>
          <span>Total recibidas</span>
          <b>{filas.length}</b>
        </div>
        <div className={s.cifra}>
          <span>Cerradas en total</span>
          <b>{cerradas}</b>
        </div>
      </div>
      <div className={s.tabla}>
        {error ? (
          <p className={s.vacio}>Falta correr la migración 005 en Supabase para ver las aplicaciones.</p>
        ) : filas.length === 0 ? (
          <p className={s.vacio}>Todavía no llegan aplicaciones. Aparecen aquí en cuanto alguien llena el formulario de /mentoria.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Persona</th>
                <th>Su trading</th>
                <th>Horario que pidió</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f.id}>
                  <td>
                    {f.nombre}
                    <div style={{ fontWeight: 400, color: "var(--muted)", fontSize: 14 }}>
                      {f.correo} · <a href={`https://wa.me/${f.whatsapp.replace(/\D/g, "")}`}>{f.whatsapp}</a>
                    </div>
                  </td>
                  <td style={{ maxWidth: 360 }}>
                    <b style={{ color: "var(--ink)" }}>{f.cuenta}</b>
                    <div>{f.meta}</div>
                    {f.freno && <div style={{ color: "var(--muted)", fontSize: 14 }}>Lo frena: {f.freno}</div>}
                  </td>
                  <td>
                    {fechaHora(f.preferencia)}
                    <div style={{ color: "var(--faint)", fontSize: 13 }}>Llegó {fechaHora(f.creado)}</div>
                  </td>
                  <td>
                    <form key={`${f.id}-${f.estado}`} action={cambiarEstado} style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <input type="hidden" name="id" value={f.id} />
                      <select name="estado" defaultValue={f.estado} aria-label={`Estado de ${f.nombre}`} style={{ background: "var(--bg)", color: "var(--ink)", border: "1px solid var(--line-strong)", borderRadius: 10, padding: "8px 10px", font: "inherit" }}>
                        {ESTADOS.map(([k, t]) => (
                          <option key={k} value={k}>
                            {t}
                          </option>
                        ))}
                      </select>
                      <button type="submit" style={{ background: "transparent", border: "1px solid var(--line-strong)", color: "var(--ink)", borderRadius: 999, padding: "8px 12px", font: "600 13px var(--font-schibsted), Arial, sans-serif", cursor: "pointer" }}>
                        Guardar
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
