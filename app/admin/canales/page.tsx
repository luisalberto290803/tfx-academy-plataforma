import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirEquipo } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { canales } from "@/lib/canales";
import { slugDe, type Canal } from "@/lib/comunidad";
import s from "../admin.module.css";

export const dynamic = "force-dynamic";

const IR = "/admin/canales";

// Lee y valida los campos del formulario de un canal.
function campos(datos: FormData) {
  const nombre = String(datos.get("nombre") ?? "").trim().replace(/^#+\s*/, "").slice(0, 60);
  const descripcion = String(datos.get("descripcion") ?? "").trim().slice(0, 300);
  const categoria = String(datos.get("categoria") ?? "").trim().slice(0, 40);
  const tipo = datos.get("tipo") === "foro" ? "foro" : "chat";
  const publica = datos.get("publica") === "equipo" ? "equipo" : "todos";
  const etiquetas = [
    ...new Set(
      String(datos.get("etiquetas") ?? "")
        .split(",")
        .map((t) => t.trim().slice(0, 20))
        .filter(Boolean),
    ),
  ].slice(0, 12);
  const ok = nombre.length >= 2 && categoria.length >= 2 && slugDe(nombre).length >= 2;
  return { ok, nombre, descripcion, categoria, tipo, publica, etiquetas };
}

// Guarda el orden de toda la lista (10, 20, 30...).
async function numerar(lista: { slug: string }[]) {
  const db = supabaseAdmin();
  await Promise.all(lista.map((c, i) => db.from("canales").update({ orden: (i + 1) * 10 }).eq("slug", c.slug)));
}

// Junta los canales por categoría, respetando el orden de las categorías.
const agrupar = (lista: Canal[], categorias: string[]) => categorias.flatMap((cat) => lista.filter((c) => c.categoria === cat));

function refrescar() {
  revalidatePath(IR);
  revalidatePath("/comunidad");
}

async function crear(datos: FormData) {
  "use server";
  await exigirEquipo();
  const c = campos(datos);
  if (!c.ok) redirect(`${IR}?error=datos`);
  const slug = slugDe(c.nombre);
  const { lista, categorias, desdeBase } = await canales();
  if (!desdeBase) redirect(`${IR}?error=migracion`);
  if (lista.some((x) => x.slug === slug)) redirect(`${IR}?error=existe`);
  const { error } = await supabaseAdmin()
    .from("canales")
    .insert({ slug, nombre: c.nombre, descripcion: c.descripcion, categoria: c.categoria, tipo: c.tipo, publica: c.publica, etiquetas: c.etiquetas });
  if (error) redirect(`${IR}?error=guardar`);
  // Queda al final de su categoría (o como categoría nueva al final).
  const nuevo = { slug, categoria: c.categoria } as Canal;
  const cats = categorias.includes(c.categoria) ? categorias : [...categorias, c.categoria];
  await numerar(agrupar([...lista, nuevo], cats));
  refrescar();
  redirect(`${IR}?ok=creado&c=${slug}`);
}

async function guardar(datos: FormData) {
  "use server";
  await exigirEquipo();
  const slug = String(datos.get("slug") ?? "");
  const c = campos(datos);
  if (!slug || !c.ok) redirect(`${IR}?error=datos`);
  const { lista, categorias } = await canales();
  const antes = lista.find((x) => x.slug === slug);
  if (!antes) redirect(IR);
  const { error } = await supabaseAdmin()
    .from("canales")
    .update({ nombre: c.nombre, descripcion: c.descripcion, categoria: c.categoria, tipo: c.tipo, publica: c.publica, etiquetas: c.etiquetas })
    .eq("slug", slug);
  if (error) redirect(`${IR}?error=guardar`);
  // Si cambió de categoría, pasa al final de la nueva.
  if (antes.categoria !== c.categoria) {
    const nueva = [...lista.filter((x) => x.slug !== slug), { ...antes, categoria: c.categoria }];
    const cats = [...categorias, c.categoria].filter((cat, k, todas) => todas.indexOf(cat) === k && nueva.some((x) => x.categoria === cat));
    await numerar(agrupar(nueva, cats));
  }
  refrescar();
  redirect(`${IR}?ok=guardado&c=${slug}`);
}

async function mover(datos: FormData) {
  "use server";
  await exigirEquipo();
  const dir = datos.get("dir") === "abajo" ? 1 : -1;
  const { lista, categorias } = await canales();
  const cat = String(datos.get("categoria") ?? "");
  if (cat) {
    // Mover una categoría completa.
    const i = categorias.indexOf(cat);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= categorias.length) redirect(IR);
    const cats = [...categorias];
    [cats[i], cats[j]] = [cats[j], cats[i]];
    await numerar(agrupar(lista, cats));
  } else {
    // Mover un canal dentro de su categoría.
    const slug = String(datos.get("slug") ?? "");
    const orden = agrupar(lista, categorias);
    const i = orden.findIndex((x) => x.slug === slug);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= orden.length || orden[j].categoria !== orden[i].categoria) redirect(IR);
    [orden[i], orden[j]] = [orden[j], orden[i]];
    await numerar(orden);
  }
  refrescar();
  redirect(IR);
}

async function borrar(datos: FormData) {
  "use server";
  await exigirEquipo();
  const slug = String(datos.get("slug") ?? "");
  if (datos.get("confirmo") !== "si") redirect(`${IR}?error=confirmar&c=${slug}`);
  const { lista } = await canales();
  if (lista.length <= 1) redirect(`${IR}?error=ultimo`);
  const db = supabaseAdmin();
  const { error } = await db.from("canales").delete().eq("slug", slug);
  if (error) redirect(`${IR}?error=guardar`);
  await db.from("comunidad_visto").delete().eq("canal", slug);
  refrescar();
  redirect(`${IR}?ok=borrado`);
}

const ERRORES: Record<string, string> = {
  datos: "Revisa el nombre (al menos 2 letras) y la categoría.",
  existe: "Ya hay un canal con ese nombre. Usa otro.",
  guardar: "No se pudo guardar. Intenta de nuevo.",
  confirmar: "Para borrar el canal marca la casilla de confirmación.",
  ultimo: "La comunidad necesita al menos un canal.",
  migracion: "Falta correr la migración 015 en Supabase para poder crear canales.",
};

const OK: Record<string, string> = {
  creado: "Canal creado. Ya aparece en la comunidad.",
  guardado: "Cambios guardados.",
  borrado: "Canal borrado. Ya no aparece en la comunidad.",
};

type Props = { searchParams: Promise<{ ok?: string; error?: string; c?: string }> };

// Campos compartidos por el formulario de crear y el de editar.
function Campos({ c, id, categorias }: { c?: Canal; id: string; categorias: string[] }) {
  return (
    <>
      <div className={s.campo}>
        <label htmlFor={`${id}-nombre`}>
          Nombre <small>Así se ve en la lista, por ejemplo # dudas-de-la-sala</small>
        </label>
        <input id={`${id}-nombre`} name="nombre" type="text" required minLength={2} maxLength={60} defaultValue={c?.nombre} />
      </div>
      <div className={s.campo}>
        <label htmlFor={`${id}-descripcion`}>
          Descripción <small>Una línea que explica para qué es el canal</small>
        </label>
        <input id={`${id}-descripcion`} name="descripcion" type="text" maxLength={300} defaultValue={c?.desc} />
      </div>
      <div className={s.campo}>
        <label htmlFor={`${id}-categoria`}>
          Categoría <small>Elige una que ya existe o escribe una nueva</small>
        </label>
        <input id={`${id}-categoria`} name="categoria" type="text" required minLength={2} maxLength={40} list="categorias" defaultValue={c?.categoria ?? categorias[categorias.length - 1]} />
      </div>
      <div className={s.campo}>
        <span>Tipo</span>
        <div className={s.chips}>
          <label>
            <input type="radio" name="tipo" value="chat" defaultChecked={c?.tipo !== "foro"} />
            <span>Chat con temas</span>
          </label>
          <label>
            <input type="radio" name="tipo" value="foro" defaultChecked={c?.tipo === "foro"} />
            <span>Foro (solo temas)</span>
          </label>
        </div>
      </div>
      <div className={s.campo}>
        <span>Quién publica</span>
        <div className={s.chips}>
          <label>
            <input type="radio" name="publica" value="todos" defaultChecked={c ? c.publica === "todos" : true} />
            <span>Todos los miembros</span>
          </label>
          <label>
            <input type="radio" name="publica" value="equipo" defaultChecked={c?.publica === "equipo"} />
            <span>Solo el equipo</span>
          </label>
        </div>
      </div>
      <div className={s.campo}>
        <label htmlFor={`${id}-etiquetas`}>
          Etiquetas <small>Opcional. Separadas por coma, por ejemplo: FX, Índices, Metales. Sirven para filtrar los temas.</small>
        </label>
        <input id={`${id}-etiquetas`} name="etiquetas" type="text" maxLength={260} defaultValue={c?.etiquetas?.join(", ")} />
      </div>
    </>
  );
}

function Flecha({ dir, slug, categoria, desactivada }: { dir: "arriba" | "abajo"; slug?: string; categoria?: string; desactivada: boolean }) {
  return (
    <form action={mover}>
      <input type="hidden" name="dir" value={dir} />
      {slug && <input type="hidden" name="slug" value={slug} />}
      {categoria && <input type="hidden" name="categoria" value={categoria} />}
      <button type="submit" className={s.btnMini} disabled={desactivada} aria-label={`Mover ${categoria ? "categoría" : "canal"} hacia ${dir}`}>
        {dir === "arriba" ? "Subir" : "Bajar"}
      </button>
    </form>
  );
}

export default async function AdminCanales({ searchParams }: Props) {
  await exigirEquipo();
  const q = await searchParams;
  const { lista, categorias, desdeBase } = await canales();

  return (
    <>
      <h1 className={s.titulo}>
        Canales de la <span style={{ color: "var(--gold)" }}>comunidad</span>
      </h1>
      <p className={s.sub}>Crea, edita, ordena y borra los canales que ven los miembros en la comunidad. Los cambios se ven al momento.</p>
      {!desdeBase && <p className={s.malo}>Falta correr la migración 015 en Supabase. Mientras tanto se muestran los canales originales y no se pueden cambiar.</p>}
      {q.ok && OK[q.ok] && <p className={s.ok}>{OK[q.ok]}</p>}
      {q.error && ERRORES[q.error] && <p className={s.malo}>{ERRORES[q.error]}</p>}

      <datalist id="categorias">
        {categorias.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>

      <div className={s.dos}>
        <form action={crear} className={s.forma}>
          <b>Nuevo canal</b>
          <Campos id="nuevo" categorias={categorias} />
          <div className={s.acciones2}>
            <button type="submit" className={s.btnOro} disabled={!desdeBase}>
              Crear canal
            </button>
          </div>
        </form>
        <div className={s.lado2}>
          <div className={s.caja2}>
            <h2>Cómo funciona</h2>
            <p className={s.notaForma}>
              En un chat los miembros platican en la conversación del canal y también pueden abrir temas. En un foro solo hay temas, cada uno con su título, y las etiquetas sirven para filtrarlos.
            </p>
            <p className={s.notaForma}>Si eliges que solo publica el equipo, los miembros pueden leer pero no escribir.</p>
            <p className={s.notaForma}>
              Borrar un canal lo quita de la comunidad pero no borra sus mensajes. Si un día creas otro canal con el mismo nombre, esos mensajes vuelven a aparecer.
            </p>
          </div>
        </div>
      </div>

      {categorias.map((cat, ci) => {
        const deCat = lista.filter((c) => c.categoria === cat);
        return (
          <section key={cat} className={s.caja2}>
            <div className={s.canalCab}>
              <h2>{cat}</h2>
              {desdeBase && categorias.length > 1 && (
                <div className={s.pubAcc}>
                  <Flecha dir="arriba" categoria={cat} desactivada={ci === 0} />
                  <Flecha dir="abajo" categoria={cat} desactivada={ci === categorias.length - 1} />
                </div>
              )}
            </div>
            {deCat.map((c, i) => (
              <details key={c.slug} className={s.canalItem} open={q.c === c.slug && (q.ok === "guardado" || q.error === "confirmar")}>
                <summary>
                  <span>
                    <b># {c.nombre}</b>
                    <small>
                      {c.tipo === "foro" ? "Foro" : "Chat"} · {c.publica === "equipo" ? "Solo el equipo" : "Todos publican"}
                      {c.etiquetas?.length ? ` · ${c.etiquetas.join(", ")}` : ""}
                    </small>
                  </span>
                  <em>Editar</em>
                </summary>
                {desdeBase ? (
                  <div className={s.canalEdit}>
                    <div className={s.pubAcc}>
                      <Flecha dir="arriba" slug={c.slug} desactivada={i === 0} />
                      <Flecha dir="abajo" slug={c.slug} desactivada={i === deCat.length - 1} />
                      <a className={s.btnMini} href={`/comunidad?c=${c.slug}`}>
                        Ver en la comunidad
                      </a>
                    </div>
                    <form action={guardar} className={s.canalForma}>
                      <input type="hidden" name="slug" value={c.slug} />
                      <Campos c={c} id={c.slug} categorias={categorias} />
                      <div className={s.acciones2}>
                        <button type="submit" className={s.btnOro}>
                          Guardar cambios
                        </button>
                      </div>
                    </form>
                    <form action={borrar} className={s.canalBorrar}>
                      <input type="hidden" name="slug" value={c.slug} />
                      <label>
                        <input type="checkbox" name="confirmo" value="si" required /> Sí, quiero borrar # {c.nombre}
                      </label>
                      <button type="submit" className={s.btnLinea}>
                        Borrar canal
                      </button>
                    </form>
                  </div>
                ) : (
                  <p className={s.notaForma}>Se puede editar cuando corras la migración 015.</p>
                )}
              </details>
            ))}
          </section>
        );
      })}
    </>
  );
}
