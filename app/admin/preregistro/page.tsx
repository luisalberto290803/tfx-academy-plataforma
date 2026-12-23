import { exigirEquipo } from "@/lib/admin";
import { apertura, cuandoAbre } from "@/lib/apertura";
import { supabaseAdmin } from "@/lib/supabase/admin";
import s from "../admin.module.css";

const fechaHora = (iso: string) => new Date(iso).toLocaleString("es-MX", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Mexico_City" });

export default async function AdminPreregistro() {
  await exigirEquipo(true);
  const { data, error, count } = await supabaseAdmin()
    .from("preregistros")
    .select("id, creado, nombre, correo, whatsapp, idioma, origen", { count: "exact" })
    .order("creado", { ascending: false })
    .limit(1000);
  const filas = data ?? [];
  const { cerrada, fecha } = apertura();
  const hoy = Date.now() - 86400 * 1000;

  return (
    <>
      <h1 className={s.titulo}>
        Lista de <span style={{ color: "var(--gold)" }}>preregistro</span>
      </h1>
      <p className={s.sub}>{cerrada ? `${cuandoAbre(fecha, "es")}. Mientras, la gente nueva solo puede preregistrarse.` : "La sala está abierta: la página muestra los planes y ya no recibe preregistros."}</p>
      <div className={s.cifras}>
        <div className={s.cifra}>
          <span>En la lista</span>
          <b>{count ?? filas.length}</b>
        </div>
        <div className={s.cifra}>
          <span>Últimas 24 horas</span>
          <b>{filas.filter((f) => Date.parse(f.creado) > hoy).length}</b>
        </div>
        <div className={s.cifra}>
          <span>Con WhatsApp</span>
          <b>{filas.filter((f) => f.whatsapp).length}</b>
        </div>
      </div>
      <div className={s.tabla}>
        {error ? (
          <p className={s.vacio}>Falta correr la migración 021 en Supabase para ver la lista.</p>
        ) : filas.length === 0 ? (
          <p className={s.vacio}>Todavía no hay preregistros. Aparecen aquí en cuanto alguien llena el formulario de la página de inicio.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Persona</th>
                <th>WhatsApp</th>
                <th>Llegó</th>
                <th>De dónde</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f.id}>
                  <td>
                    {f.nombre}
                    <div style={{ fontWeight: 400, color: "var(--muted)", fontSize: 14 }}>
                      {f.correo}
                      {f.idioma === "en" ? " · en inglés" : ""}
                    </div>
                  </td>
                  <td>{f.whatsapp ? <a href={`https://wa.me/${f.whatsapp.replace(/\D/g, "")}`}>{f.whatsapp}</a> : "No lo dejó"}</td>
                  <td>{fechaHora(f.creado)}</td>
                  <td>{f.origen ?? "Directo"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
