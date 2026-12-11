import { redirect } from "next/navigation";
import { enSegundoPlano } from "@/lib/correo";
import { avisarPublicacion } from "@/lib/correos/avisos";
import Archivo from "@/components/Archivo";
import { revalidatePath } from "next/cache";
import { exigirEquipo } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { CAMPOS, fechaCorta, PARES, TIPOS, type Publicacion, type Tipo } from "@/lib/publicaciones";
import s from "../admin.module.css";

const NIVELES = ["Zona de interés", "Invalidación", "Objetivo"];
const MAX_PDF = 20 * 1024 * 1024;

const texto = (d: FormData, k: string, max: number) => String(d.get(k) ?? "").trim().slice(0, max);

// Crea o actualiza una publicación. "accion" decide si sale publicada ya o queda como borrador.
async function guardar(datos: FormData) {
  "use server";
  const { email } = await exigirEquipo();
  const id = Number(datos.get("id")) || null;
  const tipo = String(datos.get("tipo")) as Tipo;
  const titulo = texto(datos, "titulo", 200);
  if (!["idea", "reporte", "aviso"].includes(tipo) || titulo.length < 3) redirect(`/admin/publicar?error=titulo${id ? `&editar=${id}` : ""}`);

  const niveles = NIVELES.map((k, i) => ({ k, v: texto(datos, `nivel${i}`, 60) })).filter((n) => n.v);
  const fila: Record<string, unknown> = {
    tipo,
    titulo,
    resumen: texto(datos, "resumen", 800) || null,
    contexto: texto(datos, "contexto", 12000) || null,
    invalidacion: texto(datos, "invalidacion", 2000) || null,
    pares: datos.getAll("pares").map(String).filter((p) => PARES.includes(p)),
    niveles: tipo === "idea" ? niveles : [],
    actualizado: new Date().toISOString(),
  };
  const db = supabaseAdmin();
  // Al editar algo ya publicado se conserva su fecha; solo lo nuevo o los borradores toman la fecha de hoy.
  const previa = id ? (await db.from("publicaciones").select("publicado_en").eq("id", id).maybeSingle()).data : null;
  if (datos.get("accion") === "publicar") fila.publicado_en = previa?.publicado_en ?? new Date().toISOString();
  else fila.publicado_en = null;
  const pdf = datos.get("pdf");
  if (pdf instanceof File && pdf.size > 0) {
    if (pdf.type !== "application/pdf" || pdf.size > MAX_PDF) redirect(`/admin/publicar?error=pdf${id ? `&editar=${id}` : ""}`);
    const ruta = `${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.pdf`;
    const { error } = await db.storage.from("reportes").upload(ruta, pdf, { contentType: "application/pdf" });
    if (error) redirect(`/admin/publicar?error=subida${id ? `&editar=${id}` : ""}`);
    fila.pdf_path = ruta;
  }

  let guardado = id;
  if (id) {
    const { error } = await db.from("publicaciones").update(fila).eq("id", id);
    if (error) redirect(`/admin/publicar?error=guardar&editar=${id}`);
  } else {
    fila.autor = email;
    const { data: nueva, error } = await db.from("publicaciones").insert(fila).select("id").single();
    if (error || !nueva) redirect("/admin/publicar?error=guardar");
    guardado = nueva.id;
  }
  // Correo a los miembros solo la primera vez que se publica (editar algo publicado no vuelve a avisar).
  if (fila.publicado_en && !previa?.publicado_en && guardado) enSegundoPlano(avisarPublicacion(guardado));
  revalidatePath("/admin/publicar");
  redirect(`/admin/publicar?listo=${datos.get("accion") === "publicar" ? "publicado" : "borrador"}`);
}

// Publica un borrador o retira de la sala algo ya publicado (no se borra: queda como borrador).
async function cambiarVisibilidad(datos: FormData) {
  "use server";
  await exigirEquipo();
  const id = Number(datos.get("id"));
  const publicar = datos.get("publicar") === "1";
  if (!id) return;
  await supabaseAdmin()
    .from("publicaciones")
    .update({ publicado_en: publicar ? new Date().toISOString() : null, actualizado: new Date().toISOString() })
    .eq("id", id);
  if (publicar) enSegundoPlano(avisarPublicacion(id));
  revalidatePath("/admin/publicar");
}

const ERRORES: Record<string, string> = {
  titulo: "Ponle un título de al menos 3 letras y elige qué vas a publicar.",
  pdf: "El archivo tiene que ser un PDF de máximo 20 MB.",
  subida: "No se pudo subir el PDF. Revisa que la migración 006 esté corrida e intenta de nuevo.",
  guardar: "No se pudo guardar. Revisa que la migración 006 esté corrida e intenta de nuevo.",
};

export default async function Publicar({ searchParams }: { searchParams: Promise<{ editar?: string; error?: string; listo?: string }> }) {
  await exigirEquipo();
  const { editar, error, listo } = await searchParams;
  const db = supabaseAdmin();
  const { data, error: errorLista } = await db.from("publicaciones").select(CAMPOS).order("creado", { ascending: false }).limit(40);
  const lista = (data as Publicacion[] | null) ?? [];
  const actual = editar ? lista.find((p) => p.id === Number(editar)) : undefined;
  const nivel = (k: string) => actual?.niveles.find((n) => n.k === k)?.v ?? "";

  return (
    <>
      <h1 className={s.titulo}>
        Publicar para la <span style={{ color: "var(--gold)" }}>sala</span>
      </h1>
      <p className={s.sub}>Ideas, reportes y avisos. Lo que publiques aparece al momento en Ideas y reportes y, si es idea, en el inicio de cada miembro.</p>

      {listo && <div className={s.ok} role="status">{listo === "publicado" ? "Publicado. Ya lo ven los miembros con la sala activa." : "Guardado como borrador. Nadie lo ve hasta que lo publiques."}</div>}
      {error && <div className={s.malo} role="alert">{ERRORES[error] ?? "Algo falló. Intenta de nuevo."}</div>}
      {errorLista && <div className={s.malo} role="alert">Falta correr la migración 006 en Supabase para poder publicar.</div>}

      <div className={s.dos}>
        <form className={s.forma} action={guardar} key={actual?.id ?? "nueva"}>
          {actual && <input type="hidden" name="id" value={actual.id} />}
          <div className={s.campo}>
            <span>Qué vas a publicar</span>
            <div className={s.chips} role="radiogroup" aria-label="Tipo">
              {(Object.keys(TIPOS) as Tipo[]).map((t) => (
                <label key={t}>
                  <input type="radio" name="tipo" value={t} defaultChecked={(actual?.tipo ?? "idea") === t} />
                  <span>{t === "idea" ? "Idea de la semana" : TIPOS[t]}</span>
                </label>
              ))}
            </div>
          </div>
          <div className={s.campo}>
            <label htmlFor="titulo">Título</label>
            <input id="titulo" name="titulo" type="text" required minLength={3} maxLength={200} defaultValue={actual?.titulo} placeholder="EURUSD: el dólar sigue fuerte mientras la inflación no ceda" />
          </div>
          <div className={s.campo}>
            <span>
              Pares o instrumentos <small>(los avisos no llevan)</small>
            </span>
            <div className={s.chips}>
              {PARES.map((p) => (
                <label key={p}>
                  <input type="checkbox" name="pares" value={p} defaultChecked={actual?.pares.includes(p)} />
                  <span>{p}</span>
                </label>
              ))}
            </div>
          </div>
          <div className={s.campo}>
            <label htmlFor="resumen">
              Resumen <small>(dos o tres líneas: escenario, dirección y marco de tiempo)</small>
            </label>
            <textarea id="resumen" name="resumen" rows={3} maxLength={800} defaultValue={actual?.resumen ?? ""} />
          </div>
          <div className={s.campo}>
            <span>
              Niveles <small>(solo ideas; deja vacío lo que no aplique)</small>
            </span>
            <div className={s.trio}>
              {NIVELES.map((k, i) => (
                <input key={k} type="text" name={`nivel${i}`} aria-label={k} placeholder={k} maxLength={60} defaultValue={nivel(k)} />
              ))}
            </div>
          </div>
          <div className={s.campo}>
            <label htmlFor="contexto">
              Tesis y contexto <small>(deja una línea en blanco entre párrafos)</small>
            </label>
            <textarea id="contexto" name="contexto" rows={7} defaultValue={actual?.contexto ?? ""} placeholder="Este es el dato, esto es lo que esperábamos, esto fue lo que pasó y así ajustamos la tesis." />
          </div>
          <div className={s.campo}>
            <label htmlFor="invalidacion">
              Qué invalidaría la idea <small>(solo ideas)</small>
            </label>
            <textarea id="invalidacion" name="invalidacion" rows={2} defaultValue={actual?.invalidacion ?? ""} />
          </div>
          <div className={s.campo}>
            <label htmlFor="pdf">
              PDF del reporte <small>(opcional, máximo 20 MB{actual?.pdf_path ? "; ya tiene uno, sube otro solo si lo quieres cambiar" : ""})</small>
            </label>
            <Archivo id="pdf" name="pdf" accept="application/pdf" texto="Agregar PDF" />
          </div>
          <p className={s.notaForma}>El aviso de riesgo completo se agrega solo al final de cada idea y reporte. Al publicar se manda un correo a los miembros que tienen encendido ese aviso (solo la primera vez).</p>
          <div className={s.acciones2}>
            <button type="submit" name="accion" value="publicar" className={s.btnOro}>
              {actual?.publicado_en ? "Guardar cambios" : "Publicar ahora"}
            </button>
            {!actual?.publicado_en && (
              <button type="submit" name="accion" value="borrador" className={s.btnLinea}>
                Guardar borrador
              </button>
            )}
            {actual && (
              <a href="/admin/publicar" className={s.btnLinea}>
                Cancelar
              </a>
            )}
          </div>
        </form>

        <section className={s.lado2} aria-label="Publicaciones">
          <h2 style={{ margin: 0, fontSize: 18 }}>Lo último</h2>
          {lista.length === 0 && <p className={s.notaForma}>Todavía no hay publicaciones.</p>}
          {lista.map((p) => (
            <div key={p.id} className={s.pub}>
              <span>
                {TIPOS[p.tipo]} · {p.publicado_en ? `publicada el ${fechaCorta(p.publicado_en)}` : "borrador"}
                {p.pdf_path ? " · con PDF" : ""}
              </span>
              <b>{p.titulo}</b>
              <div className={s.pubAcc}>
                <a className={s.btnMini} href={`/admin/publicar?editar=${p.id}`}>
                  Editar
                </a>
                <form action={cambiarVisibilidad}>
                  <input type="hidden" name="id" value={p.id} />
                  <input type="hidden" name="publicar" value={p.publicado_en ? "0" : "1"} />
                  <button type="submit" className={s.btnMini}>
                    {p.publicado_en ? "Retirar de la sala" : "Publicar"}
                  </button>
                </form>
                {p.publicado_en && (
                  <a className={s.btnMini} href={`/ideas?p=p-${p.id}`}>
                    Verla como miembro
                  </a>
                )}
              </div>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
