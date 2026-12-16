import type { Metadata } from "next";
import Marco from "@/components/sala/Marco";
import { miembro } from "@/lib/miembro";
import { supabaseServidor } from "@/lib/supabase/server";
import { conEnlaces, fechaCorta, parrafos, publicadas, RIESGO, TIPOS, vistaEnlace, type Publicacion } from "@/lib/publicaciones";
import { supabaseAdmin } from "@/lib/supabase/admin";
import YouTube from "@/components/sala/YouTube";
import { reportesTerminal } from "@/lib/datos-terminal";
import s from "./ideas.module.css";

export const metadata: Metadata = { title: "Ideas y reportes · TFX Academy" };
export const dynamic = "force-dynamic";

type Entrada = {
  clave: string;
  grupo: "idea" | "reporte" | "aviso";
  etiqueta: string;
  fecha: string;
  orden: number;
  titulo: string;
  sub: string;
  pub?: Publicacion;
  archivo?: string;
};

const FILTROS = [
  ["todo", "Todo"],
  ["idea", "Ideas de trading"],
  ["reporte", "Reportes"],
  ["aviso", "Avisos"],
] as const;

const CATS: Record<string, string> = { diarios: "Reporte diario", semanales: "Reporte semanal", bancarios: "Reporte bancario" };

export default async function Ideas({ searchParams }: { searchParams: Promise<{ f?: string; p?: string }> }) {
  const { f = "todo", p } = await searchParams;
  const m = await miembro("/ideas", "ideas");
  const supabase = await supabaseServidor();
  const [pubs, reps] = await Promise.all([publicadas(supabase), reportesTerminal()]);

  const entradas: Entrada[] = [
    ...pubs.map((x) => ({
      clave: `p-${x.id}`,
      grupo: x.tipo,
      etiqueta: TIPOS[x.tipo],
      fecha: fechaCorta(x.publicado_en),
      orden: Date.parse(x.publicado_en ?? x.creado),
      titulo: x.titulo,
      sub: x.tipo === "aviso" ? "Toda la sala" : x.pares.join(" · ") || "Varios activos",
      pub: x,
    })),
    ...reps.map((r) => ({
      clave: `t-${r.id}`,
      grupo: "reporte" as const,
      etiqueta: CATS[r.cat] ?? "Reporte",
      fecha: fechaCorta(`${r.date}T12:00:00Z`),
      orden: Date.parse(`${r.date}T12:00:00Z`),
      titulo: r.title,
      sub: r.type === "pdf" ? "PDF" : r.type.toUpperCase(),
      archivo: "/terminal/" + r.file.split("/").map(encodeURIComponent).join("/"),
    })),
  ].sort((a, b) => b.orden - a.orden);

  const visibles = entradas.filter((e) => f === "todo" || e.grupo === f);
  const sel = visibles.find((e) => e.clave === p) ?? visibles[0];
  // Imágenes de la publicación abierta: enlaces firmados que vencen en una hora (el bucket es privado).
  const imgs = sel?.pub?.imagenes ?? [];
  const firmadas = imgs.length ? (await supabaseAdmin().storage.from("reportes").createSignedUrls(imgs.map((im) => im.ruta), 3600)).data ?? [] : [];
  const conLinks = (t: string) =>
    conEnlaces(t).map((x, i) =>
      x.url ? (
        <a key={i} href={x.url} target="_blank" rel="noopener noreferrer">
          {x.t}
        </a>
      ) : (
        x.t
      ),
    );
  const enlace = (clave: string) => `/ideas?${new URLSearchParams({ ...(f !== "todo" ? { f } : {}), p: clave })}`;

  return (
    <Marco
      m={m}
      activo="Ideas y reportes"
      ceja="Ideas y reportes"
      cuadricula
      titulo={<>Lo que estamos <span style={{ color: "var(--gold)" }}>vigilando</span></>}
      acciones={<a className="btn" href="/terminal" style={{ padding: "13px 22px", fontSize: 15 }}>Abrir la terminal</a>}
    >
      <div className={s.filtros} role="group" aria-label="Filtrar por tipo">
        {FILTROS.map(([k, t]) => (
          <a key={k} href={k === "todo" ? "/ideas" : `/ideas?f=${k}`} className={`${s.filtro} ${f === k ? s.filtroOn : ""}`} aria-current={f === k ? "page" : undefined}>
            {t}
          </a>
        ))}
      </div>

      <div className={s.cuerpo}>
        <section className={s.lista} aria-label="Publicaciones">
          {visibles.length === 0 && <p className={s.vacio}>Todavía no hay publicaciones de este tipo. Aparecen aquí en cuanto el equipo las publica.</p>}
          {visibles.map((e) => (
            <a key={e.clave} href={enlace(e.clave)} className={`${s.item} ${sel?.clave === e.clave ? s.itemOn : ""}`} aria-current={sel?.clave === e.clave ? "true" : undefined}>
              <span className={s.itemCab}>
                <b>{e.etiqueta}</b>
                <span>{e.fecha}</span>
              </span>
              <strong>{e.titulo}</strong>
              <small>{e.sub}</small>
            </a>
          ))}
        </section>

        {sel && (
          <article className={s.lector}>
            <div className={s.meta}>
              <span className={s.chip}>{sel.etiqueta}</span>
              <span>{sel.fecha}</span>
              <span>·</span>
              <span>{sel.sub}</span>
            </div>
            <h2>{sel.titulo}</h2>
            {sel.pub ? (
              <>
                {sel.pub.resumen && <p className={s.resumen}>{conLinks(sel.pub.resumen)}</p>}
                {sel.pub.niveles.length > 0 && (
                  <div className={s.niveles}>
                    {sel.pub.niveles.map((n) => (
                      <div key={n.k} className={s.nivel}>
                        <span>{n.k}</span>
                        <b>{n.v}</b>
                      </div>
                    ))}
                  </div>
                )}
                {imgs.length > 0 && (
                  <div className={s.galeria}>
                    {imgs.map((im, i) =>
                      firmadas[i]?.signedUrl ? (
                        <figure key={im.ruta}>
                          <a href={firmadas[i].signedUrl} target="_blank" rel="noopener">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={firmadas[i].signedUrl} alt={im.pie || `Imagen ${i + 1} de ${sel.titulo}`} loading="lazy" decoding="async" />
                          </a>
                          {im.pie && <figcaption>{im.pie}</figcaption>}
                        </figure>
                      ) : null,
                    )}
                  </div>
                )}
                {(sel.pub.contexto || sel.pub.invalidacion) && (
                  <div className={s.texto}>
                    {sel.pub.contexto && (
                      <>
                        <h3>Contexto</h3>
                        {parrafos(sel.pub.contexto).map((t, i) => (
                          <p key={i}>{conLinks(t)}</p>
                        ))}
                      </>
                    )}
                    {sel.pub.invalidacion && (
                      <>
                        <h3>Qué invalidaría la idea</h3>
                        {parrafos(sel.pub.invalidacion).map((t, i) => (
                          <p key={i}>{conLinks(t)}</p>
                        ))}
                      </>
                    )}
                  </div>
                )}
                {(sel.pub.enlaces ?? []).map((e) => {
                  const v = vistaEnlace(e.url);
                  if (v.tipo === "youtube") return <YouTube key={e.url} id={v.id} titulo={e.texto || sel.titulo} />;
                  if (v.tipo === "tradingview")
                    return (
                      <a key={e.url} className={s.galeria} href={e.url} target="_blank" rel="noopener noreferrer">
                        <figure>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={v.imagen} alt={e.texto || "Gráfico de TradingView"} loading="lazy" decoding="async" />
                          {e.texto && <figcaption>{e.texto}</figcaption>}
                        </figure>
                      </a>
                    );
                  return null;
                })}
                <div className={s.botones}>
                  {(sel.pub.enlaces ?? [])
                    .filter((e) => vistaEnlace(e.url).tipo === "link")
                    .map((e) => (
                      <a key={e.url} className={s.boton2} href={e.url} target="_blank" rel="noopener noreferrer">
                        {e.texto || `Abrir en ${(vistaEnlace(e.url) as { sitio: string }).sitio}`}
                      </a>
                    ))}
                  {sel.pub.tipo !== "aviso" && (
                    <a className={s.boton} href="/terminal#posicion">
                      Ver el activo en la terminal
                    </a>
                  )}
                  {sel.pub.pdf_path && (
                    <a className={s.boton2} href={`/ideas/pdf/${sel.pub.id}`} target="_blank" rel="noopener">
                      Abrir el reporte en PDF
                    </a>
                  )}
                </div>
              </>
            ) : (
              <>
                <p className={s.resumen}>Reporte de la biblioteca de la terminal.</p>
                <div className={s.botones}>
                  <a className={s.boton} href={sel.archivo} target="_blank" rel="noopener">
                    Abrir el reporte
                  </a>
                </div>
              </>
            )}
            {sel.grupo !== "aviso" && <p className={s.riesgo}>{RIESGO}</p>}
          </article>
        )}
      </div>
    </Marco>
  );
}
