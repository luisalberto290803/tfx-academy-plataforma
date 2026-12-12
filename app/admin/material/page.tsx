import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirEquipo } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServidor } from "@/lib/supabase/server";
import { temario } from "@/lib/academia";
import { MAX_BYTES, TIPOS, bucketMaterial, claveDe, extension, materiales, nombreDe, tamano, ETIQUETA_TIPO, type Material } from "@/lib/material";
import Archivo from "@/components/Archivo";
import Importar from "./Importar";
import s from "../admin.module.css";

export const dynamic = "force-dynamic";

const IR = "/admin/material";

// "16, 17" → [16, 17]
const leerLecciones = (txt: string) =>
  [
    ...new Set(
      txt
        .split(/[,\s]+/)
        .map((x) => Number(x))
        .filter((n) => Number.isInteger(n) && n > 0 && n < 200),
    ),
  ].sort((a, b) => a - b);

function refrescar() {
  revalidatePath(IR);
  revalidatePath("/academia", "layout");
}

async function subir(datos: FormData) {
  "use server";
  await exigirEquipo();
  const f = datos.get("archivo");
  if (!(f instanceof File) || f.size === 0) redirect(`${IR}?error=archivo`);
  const tipo = extension(f.name);
  if (!TIPOS[tipo] || f.size > MAX_BYTES) redirect(`${IR}?error=archivo`);
  const bucket = bucketMaterial();
  if (!bucket) redirect(`${IR}?error=guardar`);
  const r2_key = claveDe(`s${Date.now()}`, f.name);
  await bucket.put(r2_key, await f.arrayBuffer(), { httpMetadata: { contentType: TIPOS[tipo] } });
  const lecciones = leerLecciones(String(datos.get("lecciones") ?? ""));
  const grupo = lecciones.length ? null : String(datos.get("grupo") ?? "").trim().slice(0, 60) || "Recursos";
  const nombre = String(datos.get("nombre") ?? "").trim().slice(0, 160) || nombreDe(f.name);
  const { error } = await supabaseAdmin().from("materiales").insert({ nombre, archivo: f.name, tipo, bytes: f.size, lecciones, grupo, r2_key, subido: true, orden: 1000 });
  if (error) redirect(`${IR}?error=guardar`);
  refrescar();
  redirect(`${IR}?ok=subido`);
}

async function guardar(datos: FormData) {
  "use server";
  await exigirEquipo();
  const id = Number(datos.get("id"));
  const lecciones = leerLecciones(String(datos.get("lecciones") ?? ""));
  const nombre = String(datos.get("nombre") ?? "").trim().slice(0, 160);
  const grupo = lecciones.length ? null : String(datos.get("grupo") ?? "").trim().slice(0, 60) || "Recursos";
  if (!id || !nombre) redirect(`${IR}?error=datos`);
  await supabaseAdmin().from("materiales").update({ nombre, lecciones, grupo }).eq("id", id);
  refrescar();
  redirect(`${IR}?ok=guardado`);
}

async function borrar(datos: FormData) {
  "use server";
  await exigirEquipo();
  const id = Number(datos.get("id"));
  if (datos.get("confirmo") !== "si") redirect(`${IR}?error=confirmar`);
  const db = supabaseAdmin();
  const { data: m } = await db.from("materiales").select("r2_key").eq("id", id).maybeSingle();
  if (!m) redirect(IR);
  await bucketMaterial()?.delete(m.r2_key);
  await db.from("materiales").delete().eq("id", id);
  refrescar();
  redirect(`${IR}?ok=borrado`);
}

const OK: Record<string, string> = { subido: "Archivo subido. Ya lo ven los miembros.", guardado: "Cambios guardados.", borrado: "Archivo borrado." };
const ERRORES: Record<string, string> = {
  archivo: "Sube un PDF, Excel, Word, PowerPoint, CSV, TXT o ZIP de hasta 95 MB.",
  datos: "El nombre no puede ir vacío.",
  confirmar: "Para borrar marca la casilla de confirmación.",
  guardar: "No se pudo guardar. Intenta de nuevo.",
};

type Props = { searchParams: Promise<{ ok?: string; error?: string }> };

function Fila({ x, titulos }: { x: Material; titulos: Map<number, string> }) {
  return (
    <details className={s.canalItem}>
      <summary>
        <span>
          <b>{x.nombre}</b>
          <small>
            {ETIQUETA_TIPO[x.tipo] ?? x.tipo} · {x.subido ? tamano(x.bytes) : "Falta copiarlo desde Drive"}
            {x.lecciones.length ? ` · ${x.lecciones.map((n) => titulos.get(n) ?? `Lección ${n}`).join(", ")}` : ` · ${x.grupo ?? "Recursos"}`}
          </small>
        </span>
        <em>Editar</em>
      </summary>
      <div className={s.canalEdit}>
        <form action={guardar} className={s.canalForma}>
          <input type="hidden" name="id" value={x.id} />
          <div className={s.campo}>
            <label htmlFor={`n-${x.id}`}>Nombre</label>
            <input id={`n-${x.id}`} name="nombre" type="text" required maxLength={160} defaultValue={x.nombre} />
          </div>
          <div className={s.campo}>
            <label htmlFor={`l-${x.id}`}>
              Lecciones <small>Números de lección separados por coma. Vacío si es material general.</small>
            </label>
            <input id={`l-${x.id}`} name="lecciones" type="text" defaultValue={x.lecciones.join(", ")} />
          </div>
          <div className={s.campo}>
            <label htmlFor={`g-${x.id}`}>
              Grupo <small>Solo para material general</small>
            </label>
            <input id={`g-${x.id}`} name="grupo" type="text" maxLength={60} list="grupos" defaultValue={x.grupo ?? ""} />
          </div>
          <div className={s.acciones2}>
            <button type="submit" className={s.btnOro}>
              Guardar cambios
            </button>
            {x.subido && (
              <a className={s.btnMini} href={`/academia/material/${x.id}`}>
                Descargar
              </a>
            )}
          </div>
        </form>
        <form action={borrar} className={s.canalBorrar}>
          <input type="hidden" name="id" value={x.id} />
          <label>
            <input type="checkbox" name="confirmo" value="si" required /> Sí, quiero borrar este archivo
          </label>
          <button type="submit" className={s.btnLinea}>
            Borrar
          </button>
        </form>
      </div>
    </details>
  );
}

export default async function AdminMaterial({ searchParams }: Props) {
  await exigirEquipo();
  const q = await searchParams;
  const [lista, { lecciones }] = await Promise.all([materiales(false), temario(await supabaseServidor())]);
  const titulos = new Map(lecciones.map((l) => [l.orden, `${l.orden}. ${l.titulo}`]));
  const pendientes = lista.filter((x) => !x.subido && x.drive_id).map((x) => ({ id: x.id, nombre: x.nombre }));
  const deLeccion = lista.filter((x) => x.lecciones.length);
  const generales = lista.filter((x) => !x.lecciones.length);
  const grupos = [...new Set(generales.map((x) => x.grupo ?? "Recursos"))];

  return (
    <>
      <h1 className={s.titulo}>
        Material de <span style={{ color: "var(--gold)" }}>estudio</span>
      </h1>
      <p className={s.sub}>
        Los archivos que los miembros descargan en cada lección y en <a href="/academia/material">Material de estudio</a>. Solo los bajan quienes tienen la sala activa.
      </p>
      {q.ok && OK[q.ok] && <p className={s.ok}>{OK[q.ok]}</p>}
      {q.error && ERRORES[q.error] && <p className={s.malo}>{ERRORES[q.error]}</p>}

      <datalist id="grupos">
        {grupos.map((g) => (
          <option key={g} value={g} />
        ))}
      </datalist>

      <Importar pendientes={pendientes} />

      <div className={s.dos}>
        <form action={subir} className={s.forma}>
          <b>Subir archivo</b>
          <div className={s.campo}>
            <span>Archivo</span>
            <Archivo id="archivo" name="archivo" accept=".pdf,.xlsx,.xls,.docx,.doc,.pptx,.csv,.txt,.zip" texto="Agregar archivo" ayuda="PDF, Excel, Word, PowerPoint, CSV, TXT o ZIP de hasta 95 MB" />
          </div>
          <div className={s.campo}>
            <label htmlFor="nombre">
              Nombre <small>Opcional. Si lo dejas vacío se usa el nombre del archivo.</small>
            </label>
            <input id="nombre" name="nombre" type="text" maxLength={160} />
          </div>
          <div className={s.campo}>
            <label htmlFor="lecciones">
              Lecciones <small>Por ejemplo 16 o 18, 19, 20. Vacío si es material general.</small>
            </label>
            <input id="lecciones" name="lecciones" type="text" />
          </div>
          <div className={s.campo}>
            <label htmlFor="grupo">
              Grupo <small>Solo para material general, por ejemplo Indicadores líderes</small>
            </label>
            <input id="grupo" name="grupo" type="text" maxLength={60} list="grupos" />
          </div>
          <div className={s.acciones2}>
            <button type="submit" className={s.btnOro}>
              Subir
            </button>
          </div>
        </form>
        <div className={s.lado2}>
          <div className={s.caja2}>
            <h2>En la plataforma</h2>
            <p className={s.notaForma}>
              {lista.filter((x) => x.subido).length} archivos listos · {deLeccion.length} de lecciones · {generales.length} generales
            </p>
          </div>
        </div>
      </div>

      {deLeccion.length > 0 && (
        <section className={s.caja2}>
          <h2>De las lecciones</h2>
          {deLeccion.map((x) => (
            <Fila key={x.id} x={x} titulos={titulos} />
          ))}
        </section>
      )}
      {grupos.map((g) => (
        <section key={g} className={s.caja2}>
          <h2>{g}</h2>
          {generales
            .filter((x) => (x.grupo ?? "Recursos") === g)
            .map((x) => (
              <Fila key={x.id} x={x} titulos={titulos} />
            ))}
        </section>
      ))}
    </>
  );
}
