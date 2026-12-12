import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirEquipo } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { bucketMaterial } from "@/lib/material";
import { PREFIJO_TESTIMONIOS, testimonios, urlImagen, urlVideo, type Testimonio } from "@/lib/testimonios";
import Archivo from "@/components/Archivo";
import s from "../admin.module.css";

export const dynamic = "force-dynamic";

const IR = "/admin/testimonios";
const MAX_IMAGEN = 8 * 1024 * 1024;
const MAX_VIDEO = 90 * 1024 * 1024;
const TIPOS_IMG: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const NOMBRE_TIPO: Record<Testimonio["tipo"], string> = { video: "Video", destacado: "Resultado destacado", captura: "Captura" };

// Ancho y alto de un JPG o PNG, para reservar su espacio en la página y que nada brinque al cargar.
function medidas(buf: ArrayBuffer): [number, number] | null {
  const b = new Uint8Array(buf);
  if (b[0] === 0x89 && b[1] === 0x50) return [(b[16] << 24) | (b[17] << 16) | (b[18] << 8) | b[19], (b[20] << 24) | (b[21] << 16) | (b[22] << 8) | b[23]];
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i < b.length - 9) {
      if (b[i] !== 0xff) return null;
      const m = b[i + 1];
      const largo = (b[i + 2] << 8) | b[i + 3];
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [(b[i + 7] << 8) | b[i + 8], (b[i + 5] << 8) | b[i + 6]];
      i += 2 + largo;
    }
  }
  return null;
}

async function subirImagen(f: FormDataEntryValue | null) {
  if (!(f instanceof File) || f.size === 0) return null;
  const ext = TIPOS_IMG[f.type];
  if (!ext || f.size > MAX_IMAGEN) return "error" as const;
  const datos = await f.arrayBuffer();
  const key = `${PREFIJO_TESTIMONIOS}${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  await bucketMaterial()?.put(key, datos, { httpMetadata: { contentType: f.type } });
  const m = medidas(datos);
  return { key, ancho: m?.[0] ?? null, alto: m?.[1] ?? null };
}

async function subirVideo(f: FormDataEntryValue | null) {
  if (!(f instanceof File) || f.size === 0) return null;
  if (f.type !== "video/mp4" || f.size > MAX_VIDEO) return "error" as const;
  const key = `${PREFIJO_TESTIMONIOS}${Date.now()}-${Math.random().toString(36).slice(2, 8)}.mp4`;
  await bucketMaterial()?.put(key, await f.arrayBuffer(), { httpMetadata: { contentType: "video/mp4" } });
  return key;
}

function textos(datos: FormData) {
  return {
    nombre: String(datos.get("nombre") ?? "").trim().slice(0, 80),
    frase: String(datos.get("frase") ?? "").trim().slice(0, 240),
    etiqueta: String(datos.get("etiqueta") ?? "").trim().slice(0, 40),
    fecha: String(datos.get("fecha") ?? "").trim().slice(0, 40),
  };
}

function refrescar() {
  revalidatePath(IR);
  revalidatePath("/");
}

async function crear(datos: FormData) {
  "use server";
  await exigirEquipo();
  const tipo = String(datos.get("tipo")) as Testimonio["tipo"];
  const t = textos(datos);
  if (!NOMBRE_TIPO[tipo] || t.nombre.length < 2) redirect(`${IR}?error=datos`);
  const img = await subirImagen(datos.get("imagen"));
  const video = tipo === "video" ? await subirVideo(datos.get("video")) : null;
  if (img === "error" || video === "error") redirect(`${IR}?error=archivo`);
  if (!img || (tipo === "video" && !video)) redirect(`${IR}?error=faltan`);
  const { error } = await supabaseAdmin()
    .from("testimonios")
    .insert({ tipo, ...t, imagen_key: img.key, imagen_ancho: img.ancho, imagen_alto: img.alto, video_key: video, orden: 1000 + Math.floor(Date.now() / 1000) % 100000 });
  if (error) redirect(`${IR}?error=guardar`);
  refrescar();
  redirect(`${IR}?ok=creado`);
}

async function guardar(datos: FormData) {
  "use server";
  await exigirEquipo();
  const id = Number(datos.get("id"));
  const t = textos(datos);
  if (!id || t.nombre.length < 2) redirect(`${IR}?error=datos`);
  const cambios: Record<string, unknown> = { ...t, visible: datos.get("visible") === "si" };
  const img = await subirImagen(datos.get("imagen"));
  if (img === "error") redirect(`${IR}?error=archivo`);
  if (img) Object.assign(cambios, { imagen_key: img.key, imagen_ancho: img.ancho, imagen_alto: img.alto });
  await supabaseAdmin().from("testimonios").update(cambios).eq("id", id);
  refrescar();
  redirect(`${IR}?ok=guardado`);
}

async function mover(datos: FormData) {
  "use server";
  await exigirEquipo();
  const id = Number(datos.get("id"));
  const dir = datos.get("dir") === "abajo" ? 1 : -1;
  const todos = await testimonios(false);
  const yo = todos.find((x) => x.id === id);
  if (!yo) redirect(IR);
  const mismos = todos.filter((x) => x.tipo === yo.tipo);
  const i = mismos.indexOf(yo);
  const j = i + dir;
  if (j < 0 || j >= mismos.length) redirect(IR);
  [mismos[i], mismos[j]] = [mismos[j], mismos[i]];
  const db = supabaseAdmin();
  await Promise.all(mismos.map((x, k) => db.from("testimonios").update({ orden: (k + 1) * 10 }).eq("id", x.id)));
  refrescar();
  redirect(IR);
}

async function borrar(datos: FormData) {
  "use server";
  await exigirEquipo();
  const id = Number(datos.get("id"));
  if (datos.get("confirmo") !== "si") redirect(`${IR}?error=confirmar`);
  const db = supabaseAdmin();
  const { data: t } = await db.from("testimonios").select("imagen_key, video_key").eq("id", id).maybeSingle();
  if (!t) redirect(IR);
  const b = bucketMaterial();
  if (t.imagen_key) await b?.delete(t.imagen_key);
  if (t.video_key) await b?.delete(t.video_key);
  await db.from("testimonios").delete().eq("id", id);
  refrescar();
  redirect(`${IR}?ok=borrado`);
}

const OK: Record<string, string> = { creado: "Listo, ya aparece en la página de inicio.", guardado: "Cambios guardados.", borrado: "Testimonio borrado." };
const ERRORES: Record<string, string> = {
  datos: "Falta el nombre.",
  faltan: "Sube la imagen (captura o portada) y, si es video, también el MP4.",
  archivo: "La imagen debe ser JPG, PNG o WEBP de hasta 8 MB y el video MP4 de hasta 90 MB.",
  confirmar: "Para borrar marca la casilla de confirmación.",
  guardar: "No se pudo guardar. Intenta de nuevo.",
};

function Campos({ t }: { t?: Testimonio }) {
  return (
    <>
      <div className={s.campo}>
        <label htmlFor={`nombre-${t?.id ?? "n"}`}>Nombre del alumno</label>
        <input id={`nombre-${t?.id ?? "n"}`} name="nombre" type="text" required minLength={2} maxLength={80} defaultValue={t?.nombre} />
      </div>
      <div className={s.campo}>
        <label htmlFor={`frase-${t?.id ?? "n"}`}>
          Frase <small>Lo más importante del testimonio, en sus palabras</small>
        </label>
        <input id={`frase-${t?.id ?? "n"}`} name="frase" type="text" maxLength={240} defaultValue={t?.frase} />
      </div>
      <div className={s.trio}>
        <div className={s.campo}>
          <label htmlFor={`etiqueta-${t?.id ?? "n"}`}>
            Etiqueta <small>Opcional</small>
          </label>
          <input id={`etiqueta-${t?.id ?? "n"}`} name="etiqueta" type="text" maxLength={40} defaultValue={t?.etiqueta} placeholder="Prueba de fondeo" />
        </div>
        <div className={s.campo}>
          <label htmlFor={`fecha-${t?.id ?? "n"}`}>
            Fecha <small>Opcional</small>
          </label>
          <input id={`fecha-${t?.id ?? "n"}`} name="fecha" type="text" maxLength={40} defaultValue={t?.fecha} placeholder="junio 2026" />
        </div>
      </div>
    </>
  );
}

function Fila({ t, primero, ultimo }: { t: Testimonio; primero: boolean; ultimo: boolean }) {
  const img = urlImagen(t);
  const vid = urlVideo(t);
  return (
    <details className={s.canalItem}>
      <summary>
        <span>
          <b>
            {t.nombre}
            {t.visible ? "" : " (oculto)"}
          </b>
          <small>{t.frase || "Sin frase"}</small>
        </span>
        <em>Editar</em>
      </summary>
      <div className={s.canalEdit}>
        <div className={s.pubAcc}>
          {(["arriba", "abajo"] as const).map((d) => (
            <form key={d} action={mover}>
              <input type="hidden" name="id" value={t.id} />
              <input type="hidden" name="dir" value={d} />
              <button type="submit" className={s.btnMini} disabled={d === "arriba" ? primero : ultimo}>
                {d === "arriba" ? "Subir" : "Bajar"}
              </button>
            </form>
          ))}
          {img && (
            <a className={s.btnMini} href={img} target="_blank" rel="noopener">
              Ver imagen
            </a>
          )}
          {vid && (
            <a className={s.btnMini} href={vid} target="_blank" rel="noopener">
              Ver video
            </a>
          )}
        </div>
        <form action={guardar} className={s.canalForma}>
          <input type="hidden" name="id" value={t.id} />
          <Campos t={t} />
          <div className={s.campo}>
            <span>Cambiar imagen</span>
            <Archivo id={`img-${t.id}`} name="imagen" accept="image/jpeg,image/png,image/webp" texto="Elegir otra imagen" ayuda="Opcional" />
          </div>
          <div className={s.chips}>
            <label>
              <input type="checkbox" name="visible" value="si" defaultChecked={t.visible} />
              <span>Visible en la página</span>
            </label>
          </div>
          <div className={s.acciones2}>
            <button type="submit" className={s.btnOro}>
              Guardar cambios
            </button>
          </div>
        </form>
        <form action={borrar} className={s.canalBorrar}>
          <input type="hidden" name="id" value={t.id} />
          <label>
            <input type="checkbox" name="confirmo" value="si" required /> Sí, quiero borrar este testimonio
          </label>
          <button type="submit" className={s.btnLinea}>
            Borrar
          </button>
        </form>
      </div>
    </details>
  );
}

type Props = { searchParams: Promise<{ ok?: string; error?: string }> };

export default async function AdminTestimonios({ searchParams }: Props) {
  await exigirEquipo();
  const q = await searchParams;
  const lista = await testimonios(false);

  return (
    <>
      <h1 className={s.titulo}>
        Testimonios y <span style={{ color: "var(--gold)" }}>resultados</span>
      </h1>
      <p className={s.sub}>Lo que se ve en la sección Resultados de la comunidad en la página de inicio. Solo sube testimonios de alumnos que dieron permiso de usar su nombre, cara y resultados.</p>
      {q.ok && OK[q.ok] && <p className={s.ok}>{OK[q.ok]}</p>}
      {q.error && ERRORES[q.error] && <p className={s.malo}>{ERRORES[q.error]}</p>}

      <div className={s.dos}>
        <form action={crear} className={s.forma}>
          <b>Agregar</b>
          <div className={s.campo}>
            <span>Tipo</span>
            <div className={s.chips}>
              {(Object.keys(NOMBRE_TIPO) as Testimonio["tipo"][]).map((k, i) => (
                <label key={k}>
                  <input type="radio" name="tipo" value={k} defaultChecked={i === 0} />
                  <span>{NOMBRE_TIPO[k]}</span>
                </label>
              ))}
            </div>
          </div>
          <Campos />
          <div className={s.campo}>
            <span>
              Imagen <small>La captura del resultado o, si es video, su portada vertical</small>
            </span>
            <Archivo id="imagen" name="imagen" accept="image/jpeg,image/png,image/webp" texto="Agregar imagen" ayuda="JPG, PNG o WEBP de hasta 8 MB" />
          </div>
          <div className={s.campo}>
            <span>
              Video <small>Solo para el tipo Video. MP4 vertical, idealmente de 1 a 2 minutos</small>
            </span>
            <Archivo id="video" name="video" accept="video/mp4" texto="Agregar video" ayuda="MP4 de hasta 90 MB" />
          </div>
          <div className={s.acciones2}>
            <button type="submit" className={s.btnOro}>
              Agregar
            </button>
          </div>
        </form>
        <div className={s.lado2}>
          <div className={s.caja2}>
            <h2>Cómo se ven</h2>
            <p className={s.notaForma}>Los videos salen arriba en tarjetas verticales; el video solo se descarga cuando alguien le da play, así la página no se hace lenta.</p>
            <p className={s.notaForma}>Los resultados destacados salen grandes, dos por fila. Las capturas salen abajo, cuatro por fila.</p>
            <p className={s.notaForma}>Si una sección no tiene nada visible, no aparece.</p>
          </div>
        </div>
      </div>

      {(Object.keys(NOMBRE_TIPO) as Testimonio["tipo"][]).map((k) => {
        const deTipo = lista.filter((x) => x.tipo === k);
        if (!deTipo.length) return null;
        return (
          <section key={k} className={s.caja2}>
            <h2>{NOMBRE_TIPO[k]}</h2>
            {deTipo.map((t, i) => (
              <Fila key={t.id} t={t} primero={i === 0} ultimo={i === deTipo.length - 1} />
            ))}
          </section>
        );
      })}
    </>
  );
}
