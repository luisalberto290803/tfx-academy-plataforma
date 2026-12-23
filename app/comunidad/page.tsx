import { meta, textos } from "@/lib/idioma-servidor";
import Marco from "@/components/sala/Marco";
import { miembro } from "@/lib/miembro";
import { supabaseServidor } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { canalEn, hace, iniciales, nombreReal, type Canal } from "@/lib/comunidad";
import { canales } from "@/lib/canales";
import { darBienvenida } from "@/lib/comunidad-servidor";
import { marcarUtil, moderar, publicar, reportar } from "./acciones";
import Texto from "./Texto";
import EnVivo from "./EnVivo";
import Archivo from "@/components/Archivo";
import { nombreRuta, type NombreRuta } from "@/lib/rutas";
import type { T } from "@/lib/idioma";
import s from "./comunidad.module.css";

export const generateMetadata = () => meta(["Comunidad · TFX Academy", "Community · TFX Academy"]);
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ c?: string; h?: string; nuevo?: string; t?: string; e?: string; ok?: string; lista?: string }> };

const errores = (t: T): Record<string, string> => ({
  vacio: t("Escribe tu mensaje (y un título de al menos 3 letras si es un tema nuevo).", "Write your message (and a title of at least 3 letters if it's a new topic)."),
  adjunto: t("Puedes adjuntar hasta 4 imágenes (PNG, JPG, WEBP o GIF de hasta 10 MB cada una) o un PDF de hasta 25 MB.", "You can attach up to 4 images (PNG, JPG, WEBP or GIF, up to 10 MB each) or one PDF of up to 25 MB."),
  limite: t("Llegaste al límite de 30 mensajes por hora. Intenta en un rato.", "You've reached the limit of 30 messages per hour. Try again in a while."),
  equipo: t("En este canal solo publica el equipo de TFX.", "Only the TFX team posts in this channel."),
  cerrado: t("Este tema está cerrado a nuevas respuestas.", "This topic is closed to new replies."),
  nombre: t("Para escribir en la comunidad pon tu nombre y apellido en Mi cuenta.", "To write in the community, add your first and last name in My account."),
  error: t("No se pudo publicar. Intenta de nuevo.", "We couldn't post that. Try again."),
});

type Hilo = { id: number; titulo: string; autor: string; es_equipo: boolean; fijado: boolean; cerrado: boolean; respuestas: number; ultima_actividad: string; etiqueta: string | null };
type Mensaje = {
  id: number;
  creado: string;
  user_id: string | null;
  autor: string;
  ruta: string | null;
  es_equipo: boolean;
  texto: string;
  imagen: string | null;
  imagenes: string[] | null;
  archivo: string | null;
  archivo_nombre: string | null;
  utiles: number;
  oculto: boolean;
  aviso: boolean;
  fijado: boolean;
};

const CAMPOS_MSG = "id, creado, user_id, autor, ruta, es_equipo, texto, imagen, imagenes, archivo, archivo_nombre, utiles, oculto, aviso, fijado";
const CAMPOS_HILO = "id, titulo, autor, es_equipo, fijado, cerrado, respuestas, ultima_actividad, etiqueta";

export default async function Comunidad({ searchParams }: Props) {
  const { t, idioma } = await textos();
  const ERRORES = errores(t);
  const m = await miembro("/comunidad", "comunidad");
  const q = await searchParams;
  const { lista: CANALES, categorias: CATEGORIAS } = await canales();
  const canal: Canal = canalEn(CANALES, q.c);
  const equipo = !!m.rol;
  const supabase = await supabaseServidor();
  const admin = supabaseAdmin();
  // El equipo ve también lo oculto para poder revisarlo; los miembros solo lo visible (RLS).
  const db = equipo ? admin : supabase;

  const [{ data: noLeidos, error }, { count: visitas }] = await Promise.all([
    supabase.rpc("no_leidos"),
    supabase.from("comunidad_visto").select("canal", { count: "exact", head: true }),
  ]);
  if (!error) {
    await darBienvenida(m.user.id, m.nombre, m.user.email ?? "", (visitas ?? 0) > 0);
    await supabase.from("comunidad_visto").upsert({ user_id: m.user.id, canal: canal.slug, visto_en: new Date().toISOString() }, { onConflict: "user_id,canal" });
  }
  const nuevos = new Map<string, { nuevos: number; avisos: number }>(
    ((noLeidos ?? []) as { canal: string; nuevos: number; avisos: number }[]).map((x) => [x.canal, { nuevos: Number(x.nuevos), avisos: Number(x.avisos) }]),
  );

  const etiqueta = canal.etiquetas?.includes(q.t ?? "") ? (q.t as string) : null;
  let consultaHilos = supabase.from("hilos").select(CAMPOS_HILO).eq("canal", canal.slug).order("fijado", { ascending: false }).order("ultima_actividad", { ascending: false }).limit(60);
  if (etiqueta) consultaHilos = consultaHilos.eq("etiqueta", etiqueta);
  const { data: hs } = await consultaHilos;
  const hilos = (hs ?? []) as Hilo[];

  const hiloId = Number(q.h) || null;
  let hilo: Hilo | null = null;
  if (hiloId) {
    const { data: h } = await supabase.from("hilos").select(CAMPOS_HILO).eq("id", hiloId).eq("canal", canal.slug).maybeSingle();
    hilo = (h as Hilo | null) ?? null;
  }
  const nuevo = q.nuevo === "1";
  const enFeed = canal.tipo === "chat" && !hilo && !nuevo;

  let mensajes: Mensaje[] = [];
  let fijados: Mensaje[] = [];
  if (hilo) {
    const { data } = await db.from("mensajes").select(CAMPOS_MSG).eq("hilo_id", hilo.id).order("creado").limit(300);
    mensajes = (data ?? []) as Mensaje[];
  } else if (enFeed) {
    const [{ data }, { data: fj }] = await Promise.all([
      db.from("mensajes").select(CAMPOS_MSG).eq("canal", canal.slug).is("hilo_id", null).order("creado", { ascending: false }).limit(80),
      db.from("mensajes").select(CAMPOS_MSG).eq("canal", canal.slug).eq("fijado", true).order("creado", { ascending: false }).limit(5),
    ]);
    fijados = (fj ?? []) as Mensaje[];
    // Los fijados se ven arriba; no se repiten en la conversación.
    const ids = new Set(fijados.map((x) => x.id));
    mensajes = ((data ?? []) as Mensaje[]).filter((x) => !ids.has(x.id)).reverse();
  }

  const todos = [...fijados, ...mensajes];
  const ids = [...new Set(todos.map((x) => x.id))];
  const rutas = [...new Set(todos.flatMap((x) => [x.imagen, x.archivo, ...(x.imagenes ?? [])]).filter((x): x is string => !!x))];
  const [{ data: us }, firmadas] = await Promise.all([
    ids.length ? supabase.from("utiles").select("mensaje_id").in("mensaje_id", ids) : Promise.resolve({ data: [] as { mensaje_id: number }[] }),
    rutas.length ? admin.storage.from("comunidad").createSignedUrls(rutas, 3600) : Promise.resolve({ data: [] }),
  ]);
  const misUtiles = new Set((us ?? []).map((u) => u.mensaje_id));
  const enlaces = new Map<string, string>();
  (firmadas.data ?? []).forEach((f) => f.path && f.signedUrl && enlaces.set(f.path, f.signedUrl));

  const puedePublicar = canal.publica === "todos" || equipo;
  const nombreOk = equipo || nombreReal(m.nombre);
  const puedeResponder = !!hilo && puedePublicar && (equipo || !hilo.cerrado);
  // En el celular se ve una columna a la vez: la lista de temas o la conversación.
  const abierto = (!!hilo || nuevo || canal.tipo === "chat") && q.lista !== "1";
  const base = `/comunidad?c=${canal.slug}`;
  const aviso = q.e ? ERRORES[q.e] ?? ERRORES.error : null;

  // Los mensajes guardan "Ruta Fondeo"; en inglés se muestra "Funding path".
  const rutaVista = (r: string) => t(r, `${nombreRuta(r.replace(/^Ruta /, "") as NombreRuta, "en") ?? r} path`);

  const Composer = ({ tema }: { tema: boolean }) =>
    !nombreOk ? (
      <p className={s.aviso}>
        {t("Para escribir en la comunidad pon tu nombre y apellido en", "To write in the community, add your first and last name in")} <a href="/cuenta">{t("Mi cuenta", "My account")}</a>.
      </p>
    ) : (
      <form action={publicar} className={s.forma} id="escribir">
        <input type="hidden" name="canal" value={canal.slug} />
        {hilo && <input type="hidden" name="hilo" value={hilo.id} />}
        {tema && (
          <>
            <label htmlFor="nt">{t("Título", "Title")}</label>
            <input id="nt" name="titulo" className={s.campo} required minLength={3} maxLength={160} placeholder={t("Una pregunta o idea concreta", "A specific question or idea")} />
            {canal.etiquetas && (
              <>
                <label htmlFor="ne">{t("Etiqueta", "Tag")}</label>
                <select id="ne" name="etiqueta" className={s.campo} defaultValue={etiqueta ?? canal.etiquetas[0]}>
                  {canal.etiquetas.map((e) => (
                    <option key={e}>{e}</option>
                  ))}
                </select>
              </>
            )}
          </>
        )}
        <label htmlFor="tx">{tema ? t("Mensaje", "Message") : hilo ? t("Tu respuesta", "Your reply") : `${t("Mensaje en", "Message in")} # ${canal.nombre}`}</label>
        <textarea
          id="tx"
          name="texto"
          className={s.campo}
          rows={tema ? 7 : 3}
          maxLength={5000}
          placeholder={tema ? t("Explica tu análisis o tu duda. Si es sobre una operación, cuenta el contexto y tu plan, no solo la entrada.", "Explain your analysis or your question. If it's about a trade, share the context and your plan, not just the entry.") : t("Escribe aquí. Puedes adjuntar una captura o un PDF.", "Write here. You can attach a screenshot or a PDF.")}
        />
        <div className={s.fila}>
          <button type="submit" className={s.btnOro}>
            {tema ? t("Publicar tema", "Post topic") : t("Enviar", "Send")}
          </button>
          <Archivo name="adjunto" accept="image/png,image/jpeg,image/webp,image/gif,application/pdf" texto={t("Agregar imágenes o PDF", "Add images or PDF")} multiple />
          {equipo && (
            <label className={s.ayuda}>
              <input type="checkbox" name="aviso" value="si" /> {t("Aviso para todos", "Notice for everyone")}
            </label>
          )}
          {tema && (
            <a className={s.btnLinea} href={base}>
              {t("Cancelar", "Cancel")}
            </a>
          )}
        </div>
      </form>
    );

  const Msg = ({ x }: { x: Mensaje }) => {
    const mio = x.user_id === m.user.id;
    const util = misUtiles.has(x.id);
    const imgs = [x.imagen, ...(x.imagenes ?? [])].map((r) => (r ? enlaces.get(r) : null)).filter((u): u is string => !!u);
    const pdf = x.archivo ? enlaces.get(x.archivo) : null;
    return (
      <article id={`m${x.id}`} className={`${s.msg} ${x.es_equipo ? s.msgEq : ""} ${x.aviso ? s.msgAviso : ""} ${x.oculto ? s.msgOculto : ""}`}>
        <span aria-hidden="true" className={`${s.avatar} ${x.es_equipo ? s.avatarEq : ""}`}>
          {iniciales(x.autor, x.es_equipo)}
        </span>
        <div className={s.msgCuerpo}>
          <span className={s.msgCab}>
            <strong>{mio && !x.es_equipo ? t("Tú", "You") : x.autor}</strong>
            {x.es_equipo && <em className={s.insignia}>TFX</em>}
            {x.aviso && <em className={s.insignia}>{t("Aviso para todos", "Notice for everyone")}</em>}
            <span>
              {x.ruta && !x.es_equipo ? `${rutaVista(x.ruta)} · ` : ""}
              {hace(x.creado, idioma)}
              {x.fijado ? t(" · Fijado", " · Pinned") : ""}
              {x.oculto ? t(" · Oculto para los alumnos", " · Hidden from members") : ""}
            </span>
          </span>
          {!(x.texto === "Adjunto" && (imgs.length || pdf)) && <Texto texto={x.texto} />}
          {imgs.length > 0 && (
            <div className={imgs.length > 1 ? s.galeria : undefined}>
              {imgs.map((u, i) => (
                <a key={i} href={u} target="_blank" rel="noopener noreferrer">
                  <img className={imgs.length > 1 ? s.imgMini : s.img} src={u} alt={`${t("Imagen", "Image")} ${imgs.length > 1 ? `${i + 1} ` : ""}· ${x.autor}`} loading="lazy" />
                </a>
              ))}
            </div>
          )}
          {pdf && (
            <a className={s.pdf} href={pdf} target="_blank" rel="noopener noreferrer">
              <b>PDF</b> {x.archivo_nombre ?? t("Documento", "Document")}
            </a>
          )}
          <div className={s.acc}>
            <form action={marcarUtil}>
              <input type="hidden" name="mensaje" value={x.id} />
              <button type="submit" className={`${s.link} ${util ? s.linkOn : ""}`} disabled={mio} aria-pressed={util}>
                {t("Útil", "Helpful")} · {x.utiles}
              </button>
            </form>
            {!mio && !x.es_equipo && (
              <form action={reportar}>
                <input type="hidden" name="mensaje" value={x.id} />
                <button type="submit" className={s.link}>
                  {t("Reportar", "Report")}
                </button>
              </form>
            )}
            {equipo &&
              (
                [
                  [x.fijado ? "desfijarMensaje" : "fijarMensaje", x.fijado ? t("Desfijar", "Unpin") : t("Fijar", "Pin")],
                  [x.oculto ? "mostrarMensaje" : "ocultarMensaje", x.oculto ? t("Volver a mostrar", "Show again") : t("Ocultar", "Hide")],
                ] as const
              ).map(([accion, texto]) => (
                <form key={accion} action={moderar}>
                  <input type="hidden" name="accion" value={accion} />
                  <input type="hidden" name="id" value={x.id} />
                  <button type="submit" className={s.link}>
                    {texto}
                  </button>
                </form>
              ))}
          </div>
        </div>
      </article>
    );
  };

  return (
    <Marco m={m} activo="Comunidad" ceja={t("Comunidad", "Community")} titulo={<>{t("La", "The")} <span style={{ color: "var(--gold)" }}>{t("comunidad", "community")}</span></>}>
      {error ? (
        <p className={s.aviso}>{t("La comunidad está por abrir. Falta un paso de configuración del lado del equipo.", "The community is about to open. The team still has one setup step left.")}</p>
      ) : (
        <div className={`${s.tablero} ${abierto ? s.conAbierto : s.sinAbierto}`}>
          <nav className={s.canales} aria-label={t("Canales", "Channels")}>
            {CATEGORIAS.map((cat) => (
              <div key={cat} className={s.grupo}>
                <span className={s.k}>{cat}</span>
                {CANALES.filter((c) => c.categoria === cat).map((c) => {
                  const n = c.slug === canal.slug ? undefined : nuevos.get(c.slug);
                  return (
                    <a key={c.slug} href={`/comunidad?c=${c.slug}`} className={`${s.canal} ${c.slug === canal.slug ? s.canalOn : ""} ${n?.nuevos ? s.canalNuevo : ""}`} aria-current={c.slug === canal.slug ? "page" : undefined}>
                      <span># {c.nombre}</span>
                      {n?.nuevos ? (
                        <em className={`${s.cuenta} ${n.avisos ? s.cuentaAviso : ""}`} aria-label={`${n.nuevos} ${t("sin leer", "unread")}`}>
                          {n.nuevos > 99 ? "99+" : n.nuevos}
                        </em>
                      ) : null}
                    </a>
                  );
                })}
              </div>
            ))}
          </nav>

          <section className={s.hilos} aria-label={`${t("Temas de", "Topics in")} ${canal.nombre}`}>
            <div className={s.hilosCab}>
              <h2># {canal.nombre}</h2>
              {puedePublicar && nombreOk && (
                <a className={s.btnOro} href={`${base}&nuevo=1${etiqueta ? `&t=${encodeURIComponent(etiqueta)}` : ""}`}>
                  {canal.tipo === "foro" ? t("Nueva publicación", "New post") : t("Nuevo tema", "New topic")}
                </a>
              )}
            </div>
            <span className={s.desc}>
              {canal.desc}
              {canal.publica === "equipo" ? t(" Solo publica el equipo.", " Only the team posts here.") : ""}
            </span>
            {canal.etiquetas && (
              <div className={s.etiquetas} role="group" aria-label={t("Filtrar por etiqueta", "Filter by tag")}>
                <a className={`${s.etq} ${!etiqueta ? s.etqOn : ""}`} href={`${base}&lista=1`}>
                  {t("Todas", "All")}
                </a>
                {canal.etiquetas.map((e) => (
                  <a key={e} className={`${s.etq} ${etiqueta === e ? s.etqOn : ""}`} href={`${base}&lista=1&t=${encodeURIComponent(e)}`}>
                    {e}
                  </a>
                ))}
              </div>
            )}
            {canal.tipo === "chat" && (
              <a href={base} className={`${s.hilo} ${enFeed ? s.hiloOn : ""}`} aria-current={enFeed ? "true" : undefined}>
                <b>{t("Conversación del canal", "Channel conversation")}</b>
                <span className={s.meta}>{t("Los mensajes de", "Messages in")} # {canal.nombre}</span>
              </a>
            )}
            {canal.tipo === "chat" && hilos.length > 0 && <span className={s.k}>{t("Temas", "Topics")}</span>}
            {hilos.length === 0 && canal.tipo === "foro" ? (
              <p className={s.vacio}>{etiqueta ? t(`Todavía no hay publicaciones con la etiqueta ${etiqueta}.`, `No posts with the tag ${etiqueta} yet.`) : t("Todavía no hay publicaciones.", "No posts yet.")}</p>
            ) : (
              hilos.map((h) => (
                <a key={h.id} href={`${base}&h=${h.id}`} className={`${s.hilo} ${h.id === hilo?.id ? s.hiloOn : ""}`} aria-current={h.id === hilo?.id ? "true" : undefined}>
                  <span className={s.meta}>
                    {h.fijado && <span className={s.fijado}>{t("Fijado", "Pinned")} ·</span>}
                    {h.etiqueta && <span className={s.etqMini}>{h.etiqueta}</span>}
                    <span>
                      {h.autor} · {hace(h.ultima_actividad, idioma)}
                      {h.cerrado ? t(" · Cerrado", " · Closed") : ""}
                    </span>
                  </span>
                  <b>{h.titulo}</b>
                  <span className={s.meta}>
                    {h.respuestas} {h.respuestas === 1 ? t("respuesta", "reply") : t("respuestas", "replies")}
                  </span>
                </a>
              ))
            )}
          </section>

          <section className={s.conv} aria-label={t("Conversación", "Conversation")}>
            <a className={`${s.btnLinea} ${s.volver}`} href={`${base}&lista=1`}>
              {t("Ver temas de", "See topics in")} # {canal.nombre}
            </a>
            {(enFeed || (!nuevo && hilo)) && <EnVivo canal={canal.slug} hilo={hilo?.id ?? null} ultimo={mensajes.length ? mensajes[mensajes.length - 1].id : 0} />}
            {q.ok === "reporte" && <p className={s.aviso}>{t("Gracias. El equipo revisa el mensaje que reportaste.", "Thanks. The team will review the message you reported.")}</p>}
            {aviso && <p className={s.aviso}>{aviso}</p>}

            {nuevo && puedePublicar && (
              <>
                <div className={s.convCab}>
                  <h2>
                    {canal.tipo === "foro" ? t("Nueva publicación en ", "New post in ") : t("Nuevo tema en ", "New topic in ")}
                    <span style={{ color: "var(--gold)" }}># {canal.nombre}</span>
                  </h2>
                </div>
                <Composer tema />
              </>
            )}

            {enFeed && (
              <>
                <div className={s.convCab}>
                  <span># {canal.nombre}</span>
                  <span className={s.desc}>{canal.desc}</span>
                </div>
                <div className={s.mensajes} id="convMsgs">
                  {fijados.length > 0 && (
                    <div className={s.fijados}>
                      <span className={s.k}>{t("Fijados", "Pinned")}</span>
                      {fijados.map((x) => (
                        <Msg key={`f${x.id}`} x={x} />
                      ))}
                    </div>
                  )}
                  {mensajes.length === 0 ? (fijados.length ? null : <p className={s.vacio}>{t("Todavía no hay mensajes en este canal.", "No messages in this channel yet.")}</p>) : mensajes.map((x) => <Msg key={x.id} x={x} />)}
                </div>
                {puedePublicar ? <Composer tema={false} /> : <p className={s.vacio}>{t("En este canal solo publica el equipo de TFX.", "Only the TFX team posts in this channel.")}</p>}
              </>
            )}

            {!nuevo && !hilo && canal.tipo === "foro" && <p className={s.vacio}>{t("Elige una publicación de la lista.", "Choose a post from the list.")}</p>}

            {!nuevo && hilo && (
              <>
                <div className={s.convCab}>
                  <span>
                    # {canal.nombre}
                    {hilo.etiqueta ? ` · ${hilo.etiqueta}` : ""}
                  </span>
                  <h2>{hilo.titulo}</h2>
                </div>
                {equipo && (
                  <div className={s.mod}>
                    {t("Moderar tema:", "Moderate topic:")}
                    {(
                      [
                        [hilo.fijado ? "desfijar" : "fijar", hilo.fijado ? t("Desfijar", "Unpin") : t("Fijar arriba", "Pin to top")],
                        [hilo.cerrado ? "abrir" : "cerrar", hilo.cerrado ? t("Abrir respuestas", "Open replies") : t("Cerrar respuestas", "Close replies")],
                        ["ocultarHilo", t("Ocultar tema", "Hide topic")],
                      ] as const
                    ).map(([accion, texto]) => (
                      <form key={accion} action={moderar}>
                        <input type="hidden" name="accion" value={accion} />
                        <input type="hidden" name="id" value={hilo!.id} />
                        <input type="hidden" name="canal" value={canal.slug} />
                        <input type="hidden" name="hilo" value={hilo!.id} />
                        <button type="submit" className={s.link}>
                          {texto}
                        </button>
                      </form>
                    ))}
                  </div>
                )}
                <div className={s.mensajes} id="convMsgs">
                  {mensajes.map((x) => (
                    <Msg key={x.id} x={x} />
                  ))}
                </div>
                {puedeResponder ? (
                  <Composer tema={false} />
                ) : (
                  <p className={s.vacio}>{canal.publica === "equipo" ? t("Aquí solo responde el equipo de TFX.", "Only the TFX team replies here.") : t("Este tema está cerrado a nuevas respuestas.", "This topic is closed to new replies.")}</p>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </Marco>
  );
}
