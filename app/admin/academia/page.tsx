import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirEquipo } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { duracionTexto, reloj } from "@/lib/stream";
import s from "../admin.module.css";

export const dynamic = "force-dynamic";

const fechaHora = (iso: string) =>
  new Date(iso).toLocaleString("es-MX", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Mexico_City" });

// "5:12 Cómo leer el PMI" por renglón → [{ s: 312, t: "Cómo leer el PMI" }]
function leerMomentos(txt: string) {
  return txt
    .split("\n")
    .map((r) => r.trim())
    .filter(Boolean)
    .map((r) => {
      const m = r.match(/^(?:(\d+):)?(\d{1,2}):(\d{2})\s+(.+)$/);
      if (!m) return null;
      const seg = Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]);
      return { s: seg, t: m[4].slice(0, 160) };
    })
    .filter((x): x is { s: number; t: string } => !!x)
    .sort((a, b) => a.s - b.s)
    .slice(0, 30);
}

async function responder(datos: FormData) {
  "use server";
  await exigirEquipo();
  const id = Number(datos.get("id"));
  const respuesta = String(datos.get("respuesta") ?? "").trim().slice(0, 4000);
  if (!id) return;
  await supabaseAdmin()
    .from("preguntas")
    .update({ respuesta: respuesta || null, respondida_en: respuesta ? new Date().toISOString() : null })
    .eq("id", id);
  revalidatePath("/admin/academia");
}

async function ocultar(datos: FormData) {
  "use server";
  await exigirEquipo();
  const id = Number(datos.get("id"));
  const oculta = datos.get("oculta") === "si";
  if (!id) return;
  await supabaseAdmin().from("preguntas").update({ oculta }).eq("id", id);
  revalidatePath("/admin/academia");
}

async function guardarLeccion(datos: FormData) {
  "use server";
  await exigirEquipo();
  const id = Number(datos.get("id"));
  const titulo = String(datos.get("titulo") ?? "").trim().slice(0, 160);
  if (!id || !titulo) return;
  await supabaseAdmin()
    .from("lecciones")
    .update({
      titulo,
      resumen: String(datos.get("resumen") ?? "").trim().slice(0, 12000) || null,
      momentos: leerMomentos(String(datos.get("momentos") ?? "")),
      publicada: datos.get("publicada") === "si",
      actualizado: new Date().toISOString(),
    })
    .eq("id", id);
  revalidatePath("/admin/academia");
  redirect("/admin/academia?vista=lecciones&ok=1");
}

type Props = { searchParams: Promise<{ vista?: string; editar?: string; ok?: string }> };

export default async function AdminAcademia({ searchParams }: Props) {
  await exigirEquipo();
  const q = await searchParams;
  const vista = q.vista === "lecciones" ? "lecciones" : "preguntas";
  const db = supabaseAdmin();
  const [{ data: lecs, error }, { data: pregs }, { count: alumnos }] = await Promise.all([
    db.from("lecciones").select("id, orden, codigo, titulo, duracion, resumen, momentos, publicada").order("orden"),
    db.from("preguntas").select("id, creado, leccion_id, autor, pregunta, respuesta, oculta").order("creado", { ascending: false }).limit(300),
    db.from("progreso").select("user_id", { count: "exact", head: true }),
  ]);
  const lecciones = lecs ?? [];
  const preguntas = pregs ?? [];
  const porId = new Map(lecciones.map((l) => [l.id, l]));
  const pendientes = preguntas.filter((p) => !p.respuesta && !p.oculta);
  const editar = lecciones.find((l) => String(l.orden) === q.editar);

  return (
    <>
      <h1 className={s.titulo}>
        La <span style={{ color: "var(--gold)" }}>academia</span>
      </h1>
      {error ? (
        <p className={s.malo}>Falta correr la migración 007 en Supabase y cargar las lecciones.</p>
      ) : (
        <>
          <div className={s.cifras}>
            <div className={s.cifra}>
              <span>Preguntas por responder</span>
              <b>{pendientes.length}</b>
            </div>
            <div className={s.cifra}>
              <span>Lecciones publicadas</span>
              <b>
                {lecciones.filter((l) => l.publicada).length} de {lecciones.length}
              </b>
            </div>
            <div className={s.cifra}>
              <span>Registros de avance</span>
              <b>{alumnos ?? 0}</b>
              <small>Una fila por alumno y lección abierta</small>
            </div>
          </div>

          <div className={s.filtros}>
            <a href="/admin/academia" className={`${s.filtro} ${vista === "preguntas" ? s.filtroOn : ""}`}>
              Preguntas
            </a>
            <a href="/admin/academia?vista=lecciones" className={`${s.filtro} ${vista === "lecciones" ? s.filtroOn : ""}`}>
              Lecciones
            </a>
          </div>

          {vista === "preguntas" &&
            (preguntas.length === 0 ? (
              <p className={s.vacio}>Todavía no hay preguntas. Aparecen aquí cuando un alumno pregunta desde una lección.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {[...pendientes, ...preguntas.filter((p) => !pendientes.includes(p))].map((p) => {
                  const l = porId.get(p.leccion_id);
                  return (
                    <div key={p.id} className={s.caja2} style={{ opacity: p.oculta ? 0.6 : 1 }}>
                      <span style={{ fontSize: 14, color: "var(--muted)" }}>
                        {p.autor} · {fechaHora(p.creado)} · {l ? `${l.codigo}, ${l.titulo}` : "Lección borrada"}
                        {p.oculta ? " · Oculta" : p.respuesta ? " · Respondida" : ""}
                      </span>
                      <b style={{ fontSize: 16, lineHeight: 1.5, whiteSpace: "pre-wrap" }}>{p.pregunta}</b>
                      <form action={responder} className={s.campo}>
                        <input type="hidden" name="id" value={p.id} />
                        <label htmlFor={`r${p.id}`}>Respuesta (la ven todos los alumnos, firmada como TFX)</label>
                        <textarea id={`r${p.id}`} name="respuesta" rows={3} defaultValue={p.respuesta ?? ""} />
                        <div className={s.acciones2}>
                          <button type="submit" className={s.btnOro}>
                            {p.respuesta ? "Guardar cambios" : "Responder"}
                          </button>
                        </div>
                      </form>
                      <form action={ocultar}>
                        <input type="hidden" name="id" value={p.id} />
                        <input type="hidden" name="oculta" value={p.oculta ? "no" : "si"} />
                        <button type="submit" className={s.btnMini}>
                          {p.oculta ? "Volver a mostrar" : "Ocultar a los alumnos"}
                        </button>
                      </form>
                    </div>
                  );
                })}
              </div>
            ))}

          {vista === "lecciones" && (
            <>
              {q.ok && <p className={s.ok}>Lección guardada.</p>}
              {editar && (
                <form action={guardarLeccion} className={s.forma}>
                  <input type="hidden" name="id" value={editar.id} />
                  <b>
                    Editar {editar.codigo} · {duracionTexto(editar.duracion)}
                  </b>
                  <div className={s.campo}>
                    <label htmlFor="titulo">Título</label>
                    <input id="titulo" name="titulo" type="text" defaultValue={editar.titulo} required maxLength={160} />
                  </div>
                  <div className={s.campo}>
                    <label htmlFor="resumen">
                      Resumen <small>Lo que se ve en la clase. Deja una línea en blanco entre párrafos.</small>
                    </label>
                    <textarea id="resumen" name="resumen" rows={12} defaultValue={editar.resumen ?? ""} />
                  </div>
                  <div className={s.campo}>
                    <label htmlFor="momentos">
                      Momentos de la clase <small>Uno por renglón, con el minuto al inicio. Ejemplo: 12:40 Cómo leer el PMI</small>
                    </label>
                    <textarea
                      id="momentos"
                      name="momentos"
                      rows={5}
                      defaultValue={((editar.momentos ?? []) as { s: number; t: string }[]).map((m) => `${reloj(m.s)} ${m.t}`).join("\n")}
                    />
                  </div>
                  <div className={s.chips}>
                    <label>
                      <input type="checkbox" name="publicada" value="si" defaultChecked={editar.publicada} />
                      <span>Visible para los alumnos</span>
                    </label>
                  </div>
                  <div className={s.acciones2}>
                    <button type="submit" className={s.btnOro}>
                      Guardar lección
                    </button>
                    <a href="/admin/academia?vista=lecciones" className={s.btnLinea}>
                      Cancelar
                    </a>
                  </div>
                </form>
              )}
              <div className={s.tabla}>
                <table>
                  <thead>
                    <tr>
                      <th>Lección</th>
                      <th>Duración</th>
                      <th>Resumen</th>
                      <th>Estado</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {lecciones.map((l) => (
                      <tr key={l.id}>
                        <td>
                          {l.orden}. {l.titulo}
                          <div style={{ fontWeight: 400, color: "var(--muted)", fontSize: 14 }}>{l.codigo}</div>
                        </td>
                        <td>{duracionTexto(l.duracion)}</td>
                        <td>{l.resumen ? "Listo" : "Falta"}</td>
                        <td>{l.publicada ? "Visible" : "Oculta"}</td>
                        <td>
                          <a className={s.btnMini} href={`/admin/academia?vista=lecciones&editar=${l.orden}`}>
                            Editar
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </>
  );
}
