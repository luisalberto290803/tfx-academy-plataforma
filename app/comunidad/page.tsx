import type { Metadata } from "next";
import Marco from "@/components/sala/Marco";
import { miembro } from "@/lib/miembro";
import { supabaseServidor } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { CANALES, REGLAS, canalDe, hace, iniciales } from "@/lib/comunidad";
import { crearHilo, marcarUtil, moderar, reportar, responder } from "./acciones";
import s from "./comunidad.module.css";

export const metadata: Metadata = { title: "Comunidad · TFX Academy" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ c?: string; h?: string; nuevo?: string; e?: string; ok?: string }> };

const ERRORES: Record<string, string> = {
  vacio: "Escribe un título de al menos 3 letras y tu mensaje.",
  imagen: "La imagen debe ser PNG, JPG o WEBP de máximo 5 MB.",
  limite: "Llegaste al límite de 30 mensajes por hora. Intenta en un rato.",
  equipo: "En este canal solo publica el equipo de TFX.",
  cerrado: "Este tema está cerrado a nuevas respuestas.",
  error: "No se pudo publicar. Intenta de nuevo.",
};

type Hilo = { id: number; titulo: string; autor: string; es_equipo: boolean; fijado: boolean; cerrado: boolean; respuestas: number; ultima_actividad: string };
type Mensaje = { id: number; creado: string; user_id: string; autor: string; ruta: string | null; es_equipo: boolean; texto: string; imagen: string | null; utiles: number; oculto: boolean };

export default async function Comunidad({ searchParams }: Props) {
  const m = await miembro("/comunidad", "comunidad");
  const q = await searchParams;
  const canal = canalDe(q.c);
  const equipo = !!m.rol;
  const supabase = await supabaseServidor();
  // El equipo ve también lo oculto para poder revisarlo; los miembros solo lo visible (RLS).
  const db = equipo ? supabaseAdmin() : supabase;

  const { data: hs, error } = await supabase
    .from("hilos")
    .select("id, titulo, autor, es_equipo, fijado, cerrado, respuestas, ultima_actividad")
    .eq("canal", canal.slug)
    .order("fijado", { ascending: false })
    .order("ultima_actividad", { ascending: false })
    .limit(60);
  const hilos = (hs ?? []) as Hilo[];

  const hiloId = Number(q.h) || null;
  let hilo: Hilo | null = null;
  let mensajes: Mensaje[] = [];
  const misUtiles = new Set<number>();
  const imagenes = new Map<string, string>();
  if (hiloId) {
    const { data: h } = await supabase.from("hilos").select("id, titulo, autor, es_equipo, fijado, cerrado, respuestas, ultima_actividad").eq("id", hiloId).maybeSingle();
    hilo = (h as Hilo | null) ?? null;
    if (hilo) {
      const { data: ms } = await db
        .from("mensajes")
        .select("id, creado, user_id, autor, ruta, es_equipo, texto, imagen, utiles, oculto")
        .eq("hilo_id", hilo.id)
        .order("creado")
        .limit(300);
      mensajes = (ms ?? []) as Mensaje[];
      const ids = mensajes.map((x) => x.id);
      const conImagen = mensajes.filter((x) => x.imagen).map((x) => x.imagen as string);
      const [{ data: us }, firmadas] = await Promise.all([
        ids.length ? supabase.from("utiles").select("mensaje_id").in("mensaje_id", ids) : Promise.resolve({ data: [] as { mensaje_id: number }[] }),
        conImagen.length ? supabaseAdmin().storage.from("comunidad").createSignedUrls(conImagen, 3600) : Promise.resolve({ data: [] }),
      ]);
      (us ?? []).forEach((u) => misUtiles.add(u.mensaje_id));
      (firmadas.data ?? []).forEach((f) => f.path && f.signedUrl && imagenes.set(f.path, f.signedUrl));
    }
  }

  const nuevo = q.nuevo === "1" && (!canal.soloEquipo || equipo);
  const abierto = !!hilo || nuevo;
  const puedeCrear = !canal.soloEquipo || equipo;
  const puedeResponder = hilo && (equipo || (!hilo.cerrado && !canal.soloEquipo));
  const base = `/comunidad?c=${canal.slug}`;

  return (
    <Marco m={m} activo="Comunidad" ceja="Comunidad" titulo={<>La <span style={{ color: "var(--gold)" }}>comunidad</span></>}>
      {error ? (
        <p className={s.aviso}>La comunidad está por abrir. Falta un paso de configuración del lado del equipo.</p>
      ) : (
        <div className={`${s.tablero} ${abierto ? s.conAbierto : s.sinAbierto}`}>
          <nav className={s.canales} aria-label="Canales">
            <span className={s.k}>Canales</span>
            {CANALES.map((c) => (
              <a key={c.slug} href={`/comunidad?c=${c.slug}`} className={`${s.canal} ${c.slug === canal.slug ? s.canalOn : ""}`} aria-current={c.slug === canal.slug ? "page" : undefined}>
                # {c.nombre}
              </a>
            ))}
            <div className={s.reglas}>
              <strong>Reglas.</strong> {REGLAS}
            </div>
          </nav>

          <section className={s.hilos} aria-label={`Temas de ${canal.nombre}`}>
            <div className={s.hilosCab}>
              <h2># {canal.nombre}</h2>
              {puedeCrear && (
                <a className={s.btnOro} href={`${base}&nuevo=1`}>
                  Nuevo tema
                </a>
              )}
            </div>
            <span className={s.desc}>{canal.desc}</span>
            {q.e && !abierto && <p className={s.aviso}>{ERRORES[q.e] ?? ERRORES.error}</p>}
            {hilos.length === 0 ? (
              <p className={s.vacio}>{puedeCrear ? "Todavía no hay temas aquí. Abre el primero." : "Todavía no hay anuncios."}</p>
            ) : (
              hilos.map((h) => (
                <a key={h.id} href={`${base}&h=${h.id}`} className={`${s.hilo} ${h.id === hilo?.id ? s.hiloOn : ""}`} aria-current={h.id === hilo?.id ? "true" : undefined}>
                  <span className={s.meta}>
                    {h.fijado && (
                      <>
                        <span className={s.fijado}>Fijado</span>·
                      </>
                    )}
                    <span>{h.autor}</span>·<span>{hace(h.ultima_actividad)}</span>
                    {h.cerrado && <>· Cerrado</>}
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
            <a className={`${s.btnLinea} ${s.volver}`} href={base}>
              Volver a # {canal.nombre}
            </a>

            {nuevo && (
              <form action={crearHilo} className={s.forma} style={{ borderTop: 0, paddingTop: 0 }}>
                <input type="hidden" name="canal" value={canal.slug} />
                <div className={s.convCab}>
                  <h2>
                    Nuevo tema en <span style={{ color: "var(--gold)" }}># {canal.nombre}</span>
                  </h2>
                </div>
                {q.e && <p className={s.aviso}>{ERRORES[q.e] ?? ERRORES.error}</p>}
                <label htmlFor="nt">Título</label>
                <input id="nt" name="titulo" className={s.campo} required minLength={3} maxLength={160} placeholder="Una pregunta o idea concreta" />
                <label htmlFor="nb">Mensaje</label>
                <textarea
                  id="nb"
                  name="texto"
                  className={s.campo}
                  rows={7}
                  required
                  maxLength={5000}
                  placeholder="Explica tu análisis o tu duda. Si es sobre una operación, cuenta el contexto y tu plan, no solo la entrada."
                />
                <label htmlFor="ni">
                  Captura de tu gráfico <span className={s.ayuda}>(opcional, PNG o JPG hasta 5 MB)</span>
                </label>
                <input id="ni" name="imagen" type="file" accept="image/png,image/jpeg,image/webp" className={s.archivo} />
                <div className={s.fila}>
                  <button type="submit" className={s.btnOro}>
                    Publicar tema
                  </button>
                  <a className={s.btnLinea} href={base}>
                    Cancelar
                  </a>
                </div>
              </form>
            )}

            {!nuevo && !hilo && (
              <p className={s.vacio}>
                Elige un tema de la lista{puedeCrear ? " o abre uno nuevo" : ""}. {REGLAS}
              </p>
            )}

            {!nuevo && hilo && (
              <>
                <div className={s.convCab}>
                  <span># {canal.nombre}</span>
                  <h2>{hilo.titulo}</h2>
                </div>
                {q.ok === "reporte" && <p className={s.aviso}>Gracias. El equipo revisa el mensaje que reportaste.</p>}
                {q.e && <p className={s.aviso}>{ERRORES[q.e] ?? ERRORES.error}</p>}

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

                {mensajes.map((x) => {
                  const mio = x.user_id === m.user.id;
                  const util = misUtiles.has(x.id);
                  return (
                    <article key={x.id} id={`m${x.id}`} className={`${s.msg} ${x.es_equipo ? s.msgEq : ""} ${x.oculto ? s.msgOculto : ""}`}>
                      <span aria-hidden="true" className={`${s.avatar} ${x.es_equipo ? s.avatarEq : ""}`}>
                        {iniciales(x.autor, x.es_equipo)}
                      </span>
                      <div className={s.msgCuerpo}>
                        <span className={s.msgCab}>
                          <strong>{mio && !x.es_equipo ? "Tú" : x.autor}</strong>
                          {x.es_equipo && <em className={s.insignia}>TFX</em>}
                          <span>
                            {x.ruta && !x.es_equipo ? `${x.ruta} · ` : ""}
                            {hace(x.creado)}
                            {x.oculto ? " · Oculto para los alumnos" : ""}
                          </span>
                        </span>
                        <p className={s.texto}>{x.texto}</p>
                        {x.imagen && imagenes.get(x.imagen) && (
                          <a href={imagenes.get(x.imagen)} target="_blank" rel="noopener noreferrer">
                            <img className={s.img} src={imagenes.get(x.imagen)} alt={`Imagen que compartió ${x.autor}`} loading="lazy" />
                          </a>
                        )}
                        <div className={s.acc}>
                          <form action={marcarUtil}>
                            <input type="hidden" name="mensaje" value={x.id} />
                            <button type="submit" className={`${s.link} ${util ? s.linkOn : ""}`} disabled={mio} aria-pressed={util}>
                              Útil · {x.utiles}
                            </button>
                          </form>
                          {puedeResponder && (
                            <a className={s.link} href="#responder">
                              Responder
                            </a>
                          )}
                          {!mio && !x.es_equipo && (
                            <form action={reportar}>
                              <input type="hidden" name="mensaje" value={x.id} />
                              <button type="submit" className={s.link}>
                                Reportar
                              </button>
                            </form>
                          )}
                          {equipo && (
                            <form action={moderar}>
                              <input type="hidden" name="accion" value={x.oculto ? "mostrarMensaje" : "ocultarMensaje"} />
                              <input type="hidden" name="id" value={x.id} />
                              <button type="submit" className={s.link}>
                                {x.oculto ? "Volver a mostrar" : "Ocultar mensaje"}
                              </button>
                            </form>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}

                {puedeResponder ? (
                  <form action={responder} className={s.forma} id="responder">
                    <input type="hidden" name="hilo" value={hilo.id} />
                    <label htmlFor="cr">Tu respuesta</label>
                    <textarea id="cr" name="texto" className={s.campo} rows={4} required maxLength={5000} placeholder="Escribe tu respuesta. Puedes adjuntar una captura de tu gráfico." />
                    <div className={s.fila}>
                      <button type="submit" className={s.btnOro}>
                        Publicar respuesta
                      </button>
                      <input name="imagen" type="file" accept="image/png,image/jpeg,image/webp" className={s.archivo} aria-label="Adjuntar captura" />
                    </div>
                  </form>
                ) : (
                  <p className={s.vacio}>{canal.soloEquipo ? "En los anuncios solo responde el equipo." : "Este tema está cerrado a nuevas respuestas."}</p>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </Marco>
  );
}
