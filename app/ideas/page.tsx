import { meta, textos } from "@/lib/idioma-servidor";
import Marco from "@/components/sala/Marco";
import { miembro } from "@/lib/miembro";
import { supabaseServidor } from "@/lib/supabase/server";
import { conEnlaces, fechaCorta, nombreTipo, parrafos, publicadas, riesgo, vistaEnlace, type Publicacion } from "@/lib/publicaciones";
import { supabaseAdmin } from "@/lib/supabase/admin";
import YouTube from "@/components/sala/YouTube";
import { reportesTerminal } from "@/lib/datos-terminal";
import type { T } from "@/lib/idioma";
import s from "./ideas.module.css";

export const generateMetadata = () => meta(["Ideas y reportes · TFX Academy", "Ideas and reports · TFX Academy"]);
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

const filtros = (t: T) => [
  ["todo", t("Todo", "All")],
  ["idea", t("Ideas de trading", "Trading ideas")],
  ["reporte", t("Reportes", "Reports")],
  ["aviso", t("Avisos", "Notices")],
];

const cats = (t: T): Record<string, string> => ({ diarios: t("Reporte diario", "Daily report"), semanales: t("Reporte semanal", "Weekly report"), bancarios: t("Reporte bancario", "Bank report") });

export default async function Ideas({ searchParams }: { searchParams: Promise<{ f?: string; p?: string }> }) {
  const { t, idioma } = await textos();
  const CATS = cats(t);
  const { f = "todo", p } = await searchParams;
  const m = await miembro("/ideas", "ideas");
  const supabase = await supabaseServidor();
  const [pubs, reps] = await Promise.all([publicadas(supabase), reportesTerminal()]);

  const entradas: Entrada[] = [
    ...pubs.map((x) => ({
      clave: `p-${x.id}`,
      grupo: x.tipo,
      etiqueta: nombreTipo(x.tipo, idioma),
      fecha: fechaCorta(x.publicado_en, idioma),
      orden: Date.parse(x.publicado_en ?? x.creado),
      titulo: x.titulo,
      sub: x.tipo === "aviso" ? t("Toda la sala", "Whole room") : x.pares.join(" · ") || t("Varios activos", "Several assets"),
      pub: x,
    })),
    ...reps.map((r) => ({
      clave: `t-${r.id}`,
      grupo: "reporte" as const,
      etiqueta: CATS[r.cat] ?? t("Reporte", "Report"),
      fecha: fechaCorta(`${r.date}T12:00:00Z`, idioma),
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
  const conLinks = (texto: string) =>
    conEnlaces(texto).map((x, i) =>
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
      ceja={t("Ideas y reportes", "Ideas and reports")}
      cuadricula
      titulo={<>{t("Lo que estamos", "What we're")} <span style={{ color: "var(--gold)" }}>{t("vigilando", "watching")}</span></>}
      acciones={<a className="btn" href="/terminal" style={{ padding: "13px 22px", fontSize: 15 }}>{t("Abrir la terminal", "Open the terminal")}</a>}
    >
      <div className={s.filtros} role="group" aria-label={t("Filtrar por tipo", "Filter by type")}>
        {filtros(t).map(([k, texto]) => (
          <a key={k} href={k === "todo" ? "/ideas" : `/ideas?f=${k}`} className={`${s.filtro} ${f === k ? s.filtroOn : ""}`} aria-current={f === k ? "page" : undefined}>
            {texto}
          </a>
        ))}
      </div>

      <div className={s.cuerpo}>
        <section className={s.lista} aria-label={t("Publicaciones", "Posts")}>
          {visibles.length === 0 && <p className={s.vacio}>{t("Todavía no hay publicaciones de este tipo. Aparecen aquí en cuanto el equipo las publica.", "No posts of this type yet. They appear here as soon as the team publishes them.")}</p>}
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
                            <img src={firmadas[i].signedUrl} alt={im.pie || `${t("Imagen", "Image")} ${i + 1} · ${sel.titulo}`} loading="lazy" decoding="async" />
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
                        <h3>{t("Contexto", "Context")}</h3>
                        {parrafos(sel.pub.contexto).map((par, i) => (
                          <p key={i}>{conLinks(par)}</p>
                        ))}
                      </>
                    )}
                    {sel.pub.invalidacion && (
                      <>
                        <h3>{t("Qué invalidaría la idea", "What would invalidate the idea")}</h3>
                        {parrafos(sel.pub.invalidacion).map((par, i) => (
                          <p key={i}>{conLinks(par)}</p>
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
                          <img src={v.imagen} alt={e.texto || t("Gráfico de TradingView", "TradingView chart")} loading="lazy" decoding="async" />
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
                        {e.texto || `${t("Abrir en", "Open on")} ${(vistaEnlace(e.url) as { sitio: string }).sitio}`}
                      </a>
                    ))}
                  {sel.pub.tipo !== "aviso" && (
                    <a className={s.boton} href="/terminal#posicion">
                      {t("Ver el activo en la terminal", "See the asset in the terminal")}
                    </a>
                  )}
                  {sel.pub.pdf_path && (
                    <a className={s.boton2} href={`/ideas/pdf/${sel.pub.id}`} target="_blank" rel="noopener">
                      {t("Abrir el reporte en PDF", "Open the report as a PDF")}
                    </a>
                  )}
                </div>
              </>
            ) : (
              <>
                <p className={s.resumen}>{t("Reporte de la biblioteca de la terminal.", "Report from the terminal's library.")}</p>
                <div className={s.botones}>
                  <a className={s.boton} href={sel.archivo} target="_blank" rel="noopener">
                    {t("Abrir el reporte", "Open the report")}
                  </a>
                </div>
              </>
            )}
            {sel.grupo !== "aviso" && <p className={s.riesgo}>{riesgo(idioma)}</p>}
          </article>
        )}
      </div>
    </Marco>
  );
}
