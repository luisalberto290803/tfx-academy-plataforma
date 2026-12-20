import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirEquipo } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { fechaHoraCdmx } from "@/lib/datos-terminal";
import { enlaceSeguro } from "@/lib/vivo";
import { youtubeId } from "@/lib/comunidad";
import { subirImagen } from "@/lib/comunidad-servidor";
import Archivo from "@/components/Archivo";
import { enSegundoPlano } from "@/lib/correo";
import { avisarEnVivo } from "@/lib/correos/avisos";
import s from "../admin.module.css";

export const dynamic = "force-dynamic";

// La fecha y hora del formulario se leen como hora del centro de México (UTC-6, sin horario de verano).
const aIso = (fecha: string, hora: string) => (/^\d{4}-\d{2}-\d{2}$/.test(fecha) && /^\d{2}:\d{2}$/.test(hora) ? `${fecha}T${hora}:00-06:00` : null);

async function crear(datos: FormData) {
  "use server";
  await exigirEquipo();
  const titulo = String(datos.get("titulo") ?? "").trim().slice(0, 160);
  const enlace = enlaceSeguro(String(datos.get("enlace") ?? ""));
  const ahora = datos.get("ahora") === "si";
  const inicia = ahora ? new Date().toISOString() : aIso(String(datos.get("fecha") ?? ""), String(datos.get("hora") ?? ""));
  if (titulo.length < 3 || !enlace || !inicia) redirect("/admin/en-vivo?error=1");
  const banner = await subirImagen("vivo", datos.get("banner"));
  if (banner === "error") redirect("/admin/en-vivo?error=banner");
  const { data: nueva } = await supabaseAdmin().from("sesiones_vivo").insert({ titulo, enlace, inicia, en_vivo: ahora, banner }).select("id").single();
  if (ahora && nueva) enSegundoPlano(avisarEnVivo(nueva.id));
  revalidatePath("/admin/en-vivo");
  redirect(`/admin/en-vivo?ok=${ahora ? "vivo" : "programada"}`);
}

async function cambiar(datos: FormData) {
  "use server";
  await exigirEquipo();
  const id = Number(datos.get("id"));
  const accion = String(datos.get("accion"));
  if (!id) return;
  const db = supabaseAdmin();
  if (accion === "empezar") {
    // Solo una a la vez: si había otra marcada en vivo, se termina.
    await db.from("sesiones_vivo").update({ en_vivo: false, termino: new Date().toISOString() }).eq("en_vivo", true).neq("id", id);
    await db.from("sesiones_vivo").update({ en_vivo: true, inicia: new Date().toISOString() }).eq("id", id);
    enSegundoPlano(avisarEnVivo(id));
  } else if (accion === "terminar") await db.from("sesiones_vivo").update({ en_vivo: false, termino: new Date().toISOString() }).eq("id", id);
  else if (accion === "cancelar") await db.from("sesiones_vivo").update({ cancelada: true, en_vivo: false }).eq("id", id);
  revalidatePath("/admin/en-vivo");
}

async function ponerRepeticion(datos: FormData) {
  "use server";
  await exigirEquipo();
  const id = Number(datos.get("id"));
  if (!id) return;
  const quitar = datos.get("quitar") === "1";
  const url = enlaceSeguro(String(datos.get("repeticion") ?? ""));
  if (!quitar && (!url || !youtubeId(url))) redirect("/admin/en-vivo?error=repeticion");
  const db = supabaseAdmin();
  const { error } = await db.from("sesiones_vivo").update({ repeticion: quitar ? null : url }).eq("id", id);
  // Una sesión que ya pasó y nunca se marcó como terminada se cierra al recibir su repetición (sale de Programadas).
  if (!error && !quitar) await db.from("sesiones_vivo").update({ termino: new Date().toISOString(), en_vivo: false }).eq("id", id).is("termino", null).lt("inicia", new Date().toISOString());
  if (error) redirect("/admin/en-vivo?error=columna");
  revalidatePath("/admin/en-vivo");
  redirect(`/admin/en-vivo?ok=${quitar ? "sinrepeticion" : "repeticion"}`);
}

async function ponerBanner(datos: FormData) {
  "use server";
  await exigirEquipo();
  const id = Number(datos.get("id"));
  if (!id) return;
  const banner = await subirImagen("vivo", datos.get("banner"));
  if (banner === "error") redirect("/admin/en-vivo?error=banner");
  if (banner) await supabaseAdmin().from("sesiones_vivo").update({ banner }).eq("id", id);
  revalidatePath("/admin/en-vivo");
  redirect("/admin/en-vivo?ok=banner");
}

type Props = { searchParams: Promise<{ ok?: string; error?: string }> };

export default async function AdminEnVivo({ searchParams }: Props) {
  await exigirEquipo();
  const q = await searchParams;
  const { data, error } = await supabaseAdmin()
    .from("sesiones_vivo")
    .select("*")
    .order("inicia", { ascending: false })
    .limit(60);
  const lista = data ?? [];
  const vivo = lista.find((x) => x.en_vivo);
  const proximas = lista.filter((x) => !x.en_vivo && !x.termino && !x.cancelada).reverse();
  const pasadas = lista.filter((x) => x.termino && !x.cancelada).slice(0, 20);

  const Repeticion = ({ x }: { x: { id: number; titulo: string; repeticion?: string | null } }) => (
    <>
      <form action={ponerRepeticion} style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
        <input type="hidden" name="id" value={x.id} />
        <input name="repeticion" type="url" defaultValue={x.repeticion ?? ""} placeholder="Enlace de YouTube de la repetición" aria-label={`Repetición de ${x.titulo}`} className={s.archivo} style={{ flex: "1 1 260px", padding: "8px 10px", fontSize: 14 }} />
        <button type="submit" className={s.btnMini}>
          Guardar repetición
        </button>
      </form>
      {x.repeticion && (
        <form action={ponerRepeticion}>
          <input type="hidden" name="id" value={x.id} />
          <input type="hidden" name="quitar" value="1" />
          <button type="submit" className={s.btnMini}>
            Quitar repetición
          </button>
        </form>
      )}
    </>
  );

  const Acciones = ({ id, botones }: { id: number; botones: [string, string, boolean][] }) => (
    <div className={s.pubAcc}>
      {botones.map(([accion, t, oro]) => (
        <form key={accion} action={cambiar}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="accion" value={accion} />
          <button type="submit" className={oro ? s.btnOro : s.btnMini}>
            {t}
          </button>
        </form>
      ))}
    </div>
  );

  return (
    <>
      <h1 className={s.titulo}>
        Sesiones <span style={{ color: "var(--gold)" }}>en vivo</span>
      </h1>
      <p className={s.sub}>Cuando marcas una sesión en vivo, los miembros ven el aviso al entrar a Inicio con un botón para unirse y les llega un correo (si tienen encendido ese aviso). El enlace solo lo reciben quienes tienen la sala activa. Si el enlace es de YouTube, la transmisión y su chat se ven dentro de la terminal, en TV → TFX en vivo.</p>
      {error && <p className={s.malo}>Falta correr la migración 008 en Supabase.</p>}
      {q.ok === "vivo" && <p className={s.ok}>Listo, ya aparece el aviso de en vivo en Inicio.</p>}
      {q.ok === "banner" && <p className={s.ok}>Banner guardado. Ya se ve en Inicio cuando esa sesión sea la próxima o esté en vivo.</p>}
      {q.ok === "programada" && <p className={s.ok}>Sesión programada. Aparece en Inicio como próxima sesión.</p>}
      {q.error === "banner" && <p className={s.malo}>El banner debe ser una imagen PNG, JPG, WEBP o GIF de hasta 10 MB.</p>}
      {q.ok === "repeticion" && <p className={s.ok}>Repetición guardada. Los miembros la ven en la terminal, en TV → TFX en vivo.</p>}
      {q.ok === "sinrepeticion" && <p className={s.ok}>Repetición quitada.</p>}
      {q.error === "repeticion" && <p className={s.malo}>La repetición tiene que ser un enlace de YouTube.</p>}
      {q.error === "columna" && <p className={s.malo}>Falta preparar la base de datos para las repeticiones (migración 019).</p>}
      {q.error && !["banner", "repeticion", "columna"].includes(q.error) && <p className={s.malo}>Revisa el título, el enlace (debe empezar con https://) y la fecha.</p>}

      {vivo && (
        <div className={s.caja2} style={{ borderColor: "var(--gold)" }}>
          <h2>En vivo ahora: {vivo.titulo}</h2>
          <span style={{ color: "var(--muted)", fontSize: 14 }}>
            Desde {fechaHoraCdmx(vivo.inicia)} · {vivo.enlace}
          </span>
          <Acciones id={vivo.id} botones={[["terminar", "Terminar la sesión", true]]} />
        </div>
      )}

      <div className={s.dos}>
        <form action={crear} className={s.forma}>
          <b>Nueva sesión</b>
          <div className={s.campo}>
            <label htmlFor="titulo">Título</label>
            <input id="titulo" name="titulo" type="text" required minLength={3} maxLength={160} placeholder="Ejemplo: Revisión del NFP en vivo" />
          </div>
          <div className={s.campo}>
            <label htmlFor="enlace">
              Enlace para entrar <small>Zoom, Meet, YouTube, Discord o donde transmitan</small>
            </label>
            <input id="enlace" name="enlace" type="text" required placeholder="https://" />
          </div>
          <div className={s.trio}>
            <div className={s.campo}>
              <label htmlFor="fecha">Fecha</label>
              <input id="fecha" name="fecha" type="date" className={s.archivo} />
            </div>
            <div className={s.campo}>
              <label htmlFor="hora">
                Hora <small>de CDMX</small>
              </label>
              <input id="hora" name="hora" type="time" className={s.archivo} />
            </div>
          </div>
          <div className={s.campo}>
            <label htmlFor="banner">
              Banner <small>Opcional. Se ve en Inicio en lugar del aviso de texto. Horizontal, como los de #avisos.</small>
            </label>
            <Archivo id="banner" name="banner" accept="image/png,image/jpeg,image/webp,image/gif" texto="Agregar banner" />
          </div>
          <div className={s.acciones2}>
            <button type="submit" name="ahora" value="si" className={s.btnOro}>
              Empezar en vivo ahora
            </button>
            <button type="submit" name="ahora" value="no" className={s.btnLinea}>
              Programar
            </button>
          </div>
          <p className={s.notaForma}>Para empezar ya no hace falta la fecha. Para programar, pon fecha y hora; cuando arranques, pícale a Empezar en la lista.</p>
        </form>

        <div className={s.lado2}>
          <b>Programadas</b>
          {proximas.length === 0 ? (
            <p className={s.nota}>No hay sesiones programadas.</p>
          ) : (
            proximas.map((x) => (
              <div key={x.id} className={s.pub}>
                <b>{x.titulo}</b>
                <span>
                  {fechaHoraCdmx(x.inicia)}
                  {x.banner ? " · Con banner" : ""}
                </span>
                <Acciones
                  id={x.id}
                  botones={[
                    ["empezar", "Empezar ahora", false],
                    ["cancelar", "Cancelar", false],
                  ]}
                />
                <form action={ponerBanner} className={s.pubAcc}>
                  <input type="hidden" name="id" value={x.id} />
                  <Archivo name="banner" accept="image/png,image/jpeg,image/webp,image/gif" texto={x.banner ? "Cambiar banner" : "Agregar banner"} />
                  <button type="submit" className={s.btnMini}>
                    Guardar
                  </button>
                </form>
                {new Date(x.inicia).getTime() < Date.now() && <Repeticion x={x} />}
              </div>
            ))
          )}
          {pasadas.length > 0 && (
            <>
              <b style={{ marginTop: 8 }}>Anteriores</b>
              {pasadas.map((x) => (
                <div key={x.id} className={s.pub}>
                  <b>{x.titulo}</b>
                  <span>
                    {fechaHoraCdmx(x.inicia)} · {x.repeticion ? "Con repetición" : "Sin repetición"}
                  </span>
                  <Repeticion x={x} />
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </>
  );
}
