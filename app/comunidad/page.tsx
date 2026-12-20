import type { Metadata } from "next";
import Marco from "@/components/sala/Marco";
import { miembro } from "@/lib/miembro";
import { supabaseServidor } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { REGLAS, canalEn, hace, iniciales, nombreReal, type Canal } from "@/lib/comunidad";
import { canales } from "@/lib/canales";
import { darBienvenida } from "@/lib/comunidad-servidor";
import { marcarUtil, moderar, publicar, reportar } from "./acciones";
import Texto from "./Texto";
import EnVivo from "./EnVivo";
import Archivo from "@/components/Archivo";
import s from "./comunidad.module.css";

export const metadata: Metadata = { title: "Comunidad · TFX Academy" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ c?: string; h?: string; nuevo?: string; t?: string; e?: string; ok?: string; lista?: string }> };

const ERRORES: Record<string, string> = {
  vacio: "Escribe tu mensaje (y un título de al menos 3 letras si es un tema nuevo).",
  adjunto: "Puedes adjuntar hasta 4 imágenes (PNG, JPG, WEBP o GIF de hasta 10 MB cada una) o un PDF de hasta 25 MB.",
  limite: "Llegaste al límite de 30 mensajes por hora. Intenta en un rato.",
  equipo: "En este canal solo publica el equipo de TFX.",
  cerrado: "Este tema está cerrado a nuevas respuestas.",
  nombre: "Para escribir en la comunidad pon tu nombre y apellido en Mi cuenta.",
  error: "No se pudo publicar. Intenta de nuevo.",
};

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

  const Composer = ({ tema }: { tema: boolean }) =>
    !nombreOk ? (
      <p className={s.aviso}>
        Para escribir en la comunidad pon tu nombre y apellido en <a href="/cuenta">Mi cuenta</a>.
      </p>
    ) : (
      <form action={publicar} className={s.forma} id="escribir">
        <input type="hidden" name="canal" value={canal.slug} />
        {hilo && <input type="hidden" name="hilo" value={hilo.id} />}
        {tema && (
          <>
            <label htmlFor="nt">Título</label>
            <input id="nt" name="titulo" className={s.campo} required minLength={3} maxLength={160} placeholder="Una pregunta o idea concreta" />
            {canal.etiquetas && (
              <>
                <label htmlFor="ne">Etiqueta</label>
                <select id="ne" name="etiqueta" className={s.campo} defaultValue={etiqueta ?? canal.etiquetas[0]}>
                  {canal.etiquetas.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </>
            )}
          </>
        )}
        <label htmlFor="tx">{tema ? "Mensaje" : hilo ? "Tu respuesta" : `Mensaje en # ${canal.nombre}`}</label>
        <textarea
          id="tx"
          name="texto"
          className={s.campo}
          rows={tema ? 7 : 3}
          maxLength={5000}
          placeholder={tema ? "Explica tu análisis o tu duda. Si es sobre una operación, cuenta el contexto y tu plan, no solo la entrada." : "Escribe aquí. Puedes adjuntar una captura o un PDF."}
        />
        <div className={s.fila}>
          <button type="submit" className={s.btnOro}>
            {tema ? "Publicar tema" : "Enviar"}
          </button>
          <Archivo name="adjunto" accept="image/png,image/jpeg,image/webp,image/gif,application/pdf" texto="Agregar imágenes o PDF" multiple />
          {equipo && (
            <label className={s.ayuda}>
              <input type="checkbox" name="aviso" value="si" /> Aviso para todos
            </label>
          )}
          {tema && (
            <a className={s.btnLinea} href={base}>
              Cancelar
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
            <strong>{mio && !x.es_equipo ? "Tú" : x.autor}</strong>
            {x.es_equipo && <em className={s.insignia}>TFX</em>}
            {x.aviso && <em className={s.insignia}>Aviso para todos</em>}
            <span>
              {x.ruta && !x.es_equipo ? `${x.ruta} · ` : ""}
              {hace(x.creado)}
              {x.fijado ? " · Fijado" : ""}
              {x.oculto ? " · Oculto para los alumnos" : ""}
            </span>
          </span>
          {!(x.texto === "Adjunto" && (imgs.length || pdf)) && <Texto texto={x.texto} />}
          {imgs.length > 0 && (
            <div className={imgs.length > 1 ? s.galeria : undefined}>
              {imgs.map((u, i) => (
                <a key={i} href={u} target="_blank" rel="noopener noreferrer">
                  <img className={imgs.length > 1 ? s.imgMini : s.img} src={u} alt={`Imagen ${imgs.length > 1 ? `${i + 1} ` : ""}que compartió ${x.autor}`} loading="lazy" />
                </a>
              ))}
            </div>
          )}
          {pdf && (
            <a className={s.pdf} href={pdf} target="_blank" rel="noopener noreferrer">
              <b>PDF</b> {x.archivo_nombre ?? "Documento"}
            </a>
          )}
          <div className={s.acc}>
            <form action={marcarUtil}>
              <input type="hidden" name="mensaje" value={x.id} />
              <button type="submit" className={`${s.link} ${util ? s.linkOn : ""}`} disabled={mio} aria-pressed={util}>
                Útil · {x.utiles}
              </button>
            </form>
            {!mio && !x.es_equipo && (
              <form action={reportar}>
                <input type="hidden" name="mensaje" value={x.id} />
                <button type="submit" className={s.link}>
                  Reportar
                </button>
              </form>
            )}
            {equipo &&
              (
                [
                  [x.fijado ? "desfijarMensaje" : "fijarMensaje", x.fijado ? "Desfijar" : "Fijar"],
                  [x.oculto ? "mostrarMensaje" : "ocultarMensaje", x.oculto ? "Volver a mostrar" : "Ocultar"],
                ] as const
              ).map(([accion, t]) => (
                <form key={accion} action={moderar}>
                  <input type="hidden" name="accion" value={accion} />
                  <input type="hidden" name="id" value={x.id} />
                  <button type="submit" className={s.link}>
                    {t}
                  </button>
                </form>
              ))}
          </div>
        </div>
      </article>
    );
  };

  return (
    <Marco m={m} activo="Comunidad" ceja="Comunidad" titulo={<>La <span style={{ color: "var(--gold)" }}>comunidad</span></>}>
      {error ? (
        <p className={s.aviso}>La comunidad está por abrir. Falta un paso de configuración del lado del equipo.</p>
      ) : (
        <div className={`${s.tablero} ${abierto ? s.conAbierto : s.sinAbierto}`}>
          <nav className={s.canales} aria-label="Canales">
            {CATEGORIAS.map((cat) => (
              <div key={cat} className={s.grupo}>
                <span className={s.k}>{cat}</span>
                {CANALES.filter((c) => c.categoria === cat).map((c) => {
                  const n = c.slug === canal.slug ? undefined : nuevos.get(c.slug);
                  return (
                    <a key={c.slug} href={`/comunidad?c=${c.slug}`} className={`${s.canal} ${c.slug === canal.slug ? s.canalOn : ""} ${n?.nuevos ? s.canalNuevo : ""}`} aria-current={c.slug === canal.slug ? "page" : undefined}>
                      <span># {c.nombre}</span>
                      {n?.nuevos ? (
                        <em className={`${s.cuenta} ${n.avisos ? s.cuentaAviso : ""}`} aria-label={`${n.nuevos} sin leer`}>
                          {n.nuevos > 99 ? "99+" : n.nuevos}
                        </em>
                      ) : null}
                    </a>
                  );
                })}
              </div>
            ))}
            <div className={s.reglas}>
              <strong>Reglas.</strong> {REGLAS}
            </div>
          </nav>

          <section className={s.hilos} aria-label={`Temas de ${canal.nombre}`}>
            <div className={s.hilosCab}>
              <h2># {canal.nombre}</h2>
              {puedePublicar && nombreOk && (
                <a className={s.btnOro} href={`${base}&nuevo=1${etiqueta ? `&t=${encodeURIComponent(etiqueta)}` : ""}`}>
                  {canal.tipo === "foro" ? "Nueva publicación" : "Nuevo tema"}
                </a>
              )}
            </div>
            <span className={s.desc}>
              {canal.desc}
              {canal.publica === "equipo" ? " Solo publica el equipo." : ""}
            </span>
            {canal.etiquetas && (
              <div className={s.etiquetas} role="group" aria-label="Filtrar por etiqueta">
                <a className={`${s.etq} ${!etiqueta ? s.etqOn : ""}`} href={`${base}&lista=1`}>
                  Todas
                </a>
                {canal.etiquetas.map((t) => (
                  <a key={t} className={`${s.etq} ${etiqueta === t ? s.etqOn : ""}`} href={`${base}&lista=1&t=${encodeURIComponent(t)}`}>
                    {t}
                  </a>
                ))}
              </div>
            )}
            {canal.tipo === "chat" && (
              <a href={base} className={`${s.hilo} ${enFeed ? s.hiloOn : ""}`} aria-current={enFeed ? "true" : undefined}>
                <b>Conversación del canal</b>
                <span className={s.meta}>Los mensajes de # {canal.nombre}</span>
              </a>
            )}
            {canal.tipo === "chat" && hilos.length > 0 && <span className={s.k}>Temas</span>}
            {hilos.length === 0 && canal.tipo === "foro" ? (
              <p className={s.vacio}>{etiqueta ? `Todavía no hay publicaciones con la etiqueta ${etiqueta}.` : "Todavía no hay publicaciones."}</p>
            ) : (
              hilos.map((h) => (
                <a key={h.id} href={`${base}&h=${h.id}`} className={`${s.hilo} ${h.id === hilo?.id ? s.hiloOn : ""}`} aria-current={h.id === hilo?.id ? "true" : undefined}>
                  <span className={s.meta}>
                    {h.fijado && <span className={s.fijado}>Fijado ·</span>}
                    {h.etiqueta && <span className={s.etqMini}>{h.etiqueta}</span>}
                    <span>
                      {h.autor} · {hace(h.ultima_actividad)}
                      {h.cerrado ? " · Cerrado" : ""}
                    </span>
                  </span>
                  <b>{h.titulo}</b>
                  <span className={s.meta}>
                    {h.respuestas} {h.respuestas === 1 ? "respuesta" : "respuestas"}
                  </span>
                </a>
              ))
            )}
          </section>

          <section className={s.conv} aria-label="Conversación">
            <a className={`${s.btnLinea} ${s.volver}`} href={`${base}&lista=1`}>
              Ver temas de # {canal.nombre}
            </a>
            {(enFeed || (!nuevo && hilo)) && <EnVivo canal={canal.slug} hilo={hilo?.id ?? null} ultimo={mensajes.length ? mensajes[mensajes.length - 1].id : 0} />}
            {q.ok === "reporte" && <p className={s.aviso}>Gracias. El equipo revisa el mensaje que reportaste.</p>}
            {aviso && <p className={s.aviso}>{aviso}</p>}

            {nuevo && puedePublicar && (
              <>
                <div className={s.convCab}>
                  <h2>
                    {canal.tipo === "foro" ? "Nueva publicación en " : "Nuevo tema en "}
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
                      <span className={s.k}>Fijados</span>
                      {fijados.map((x) => (
                        <Msg key={`f${x.id}`} x={x} />
                      ))}
                    </div>
                  )}
                  {mensajes.length === 0 ? (fijados.length ? null : <p className={s.vacio}>Todavía no hay mensajes en este canal.</p>) : mensajes.map((x) => <Msg key={x.id} x={x} />)}
                </div>
                {puedePublicar ? <Composer tema={false} /> : <p className={s.vacio}>En este canal solo publica el equipo de TFX.</p>}
              </>
            )}

            {!nuevo && !hilo && canal.tipo === "foro" && <p className={s.vacio}>Elige una publicación de la lista.</p>}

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
                    Moderar tema:
                    {(
                      [
                        [hilo.fijado ? "desfijar" : "fijar", hilo.fijado ? "Desfijar" : "Fijar arriba"],
                        [hilo.cerrado ? "abrir" : "cerrar", hilo.cerrado ? "Abrir respuestas" : "Cerrar respuestas"],
                        ["ocultarHilo", "Ocultar tema"],
                      ] as const
                    ).map(([accion, t]) => (
                      <form key={accion} action={moderar}>
                        <input type="hidden" name="accion" value={accion} />
                        <input type="hidden" name="id" value={hilo!.id} />
                        <input type="hidden" name="canal" value={canal.slug} />
                        <input type="hidden" name="hilo" value={hilo!.id} />
                        <button type="submit" className={s.link}>
                          {t}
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
                  <p className={s.vacio}>{canal.publica === "equipo" ? "Aquí solo responde el equipo de TFX." : "Este tema está cerrado a nuevas respuestas."}</p>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </Marco>
  );
}
