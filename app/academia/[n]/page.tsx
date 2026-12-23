import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Tema from "@/components/Tema";
import SelectorIdioma from "@/components/Idioma";
import { textos } from "@/lib/idioma-servidor";
import { miembro } from "@/lib/miembro";
import { supabaseServidor } from "@/lib/supabase/server";
import { pct, programa, temario } from "@/lib/academia";
import { STREAM_HOST, tokenDe } from "@/lib/stream";
import { materialDe, vista } from "@/lib/material";
import Reproductor from "./Reproductor";
import s from "../academia.module.css";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ n: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { n } = await params;
  const { t, idioma } = await textos();
  return { title: `${t("Lección", "Lesson")} ${n} · ${programa(idioma).nombre} · TFX Academy` };
}

export default async function Leccion({ params }: Props) {
  const { n } = await params;
  const { t, idioma } = await textos();
  const PROGRAMA = programa(idioma);
  const orden = Number(n);
  if (!Number.isInteger(orden) || orden < 1) notFound();

  const m = await miembro(`/academia/${orden}`, "academia");
  const supabase = await supabaseServidor();
  const { lecciones, avance, vistas } = await temario(supabase);
  const l = lecciones.find((x) => x.orden === orden);
  if (!l) notFound();

  const [token, { data: nota }, { data: pregs }, material] = await Promise.all([
    tokenDe(l.stream_uid),
    supabase.from("notas").select("texto").eq("leccion_id", l.id).maybeSingle(),
    supabase.from("preguntas").select("id, creado, autor, pregunta, respuesta, user_id").eq("leccion_id", l.id).order("creado", { ascending: false }).limit(100),
    materialDe(l.orden),
  ]);

  const a = avance.get(l.id);
  const idx = lecciones.indexOf(l);
  const siguiente = lecciones[idx + 1] ?? null;
  const p = pct(vistas, lecciones.length);
  // Retoma donde se quedó, salvo que ya la haya visto o esté casi al final.
  const inicio = a && !a.vista && a.segundos < l.duracion - 60 ? a.segundos : 0;

  return (
    <div className={s.pagina}>
      <header className={s.barraSup}>
        <div className={s.migas}>
          <a className={s.volver} href="/academia">
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
            {t("Academia", "Academy")}
          </a>
          <span className={s.ruta}>
            <svg width="20" height="24" viewBox="0 0 30 34" aria-hidden="true">
              <path d="M24 2 6 18h9l-9 14 18-17h-9z" fill="none" stroke="var(--gold)" strokeWidth="2" strokeLinejoin="round" />
            </svg>
            <span>{PROGRAMA.nombre}</span>
            <i>/</i>
            <b>
              {l.codigo} · {l.titulo}
            </b>
          </span>
        </div>
        <div className={s.avanceSup}>
          <span>{t(`Programa al ${p}%`, `Program ${p}% done`)}</span>
          <div className={s.barra} aria-hidden="true">
            <i style={{ width: `${p}%` }} />
          </div>
          <SelectorIdioma />
          <Tema />
        </div>
      </header>

      <div className={s.cuerpo}>
        <Reproductor
          key={l.id}
          leccion={{ id: l.id, orden: l.orden, codigo: l.codigo, titulo: l.titulo, duracion: l.duracion, resumen: l.resumen, momentos: l.momentos ?? [] }}
          total={lecciones.length}
          src={`${STREAM_HOST}/${token}/iframe?preload=metadata&primaryColor=%23FFD248&letterboxColor=transparent${inicio ? `&startTime=${inicio}s` : ""}`}
          poster={`${STREAM_HOST}/${token}/thumbnails/thumbnail.jpg?time=${Math.min(60, Math.floor(l.duracion / 4))}s&height=720`}
          vista={!!a?.vista}
          inicio={inicio}
          siguiente={siguiente ? `/academia/${siguiente.orden}` : null}
          marca={m.user.email ?? ""}
          nota={nota?.texto ?? ""}
          material={material.map(vista)}
          preguntas={(pregs ?? []).map((q) => ({ id: q.id, creado: q.creado, autor: q.autor, pregunta: q.pregunta, respuesta: q.respuesta, mia: q.user_id === m.user.id }))}
        />

        <aside className={s.lado} aria-label={t("Contenido del programa", "Program contents")}>
          <div className={s.ladoCab}>
            <h2>{t("Contenido", "Contents")}</h2>
            <span>
              {t(`${vistas} de ${lecciones.length} vistas`, `${vistas} of ${lecciones.length} watched`)}
            </span>
          </div>
          <ol className={s.temario}>
            {lecciones.map((x) => {
              const on = x.id === l.id;
              const hecha = !!avance.get(x.id)?.vista;
              return (
                <li key={x.id}>
                  <a className={`${s.item} ${on ? s.itemOn : ""}`} href={`/academia/${x.orden}`} aria-current={on ? "page" : undefined}>
                    <span className={`${s.circulo} ${hecha ? s.circuloHecho : on ? s.circuloOn : ""}`} aria-hidden="true">
                      {hecha ? "✓" : on ? "▶" : x.orden}
                    </span>
                    <span className={s.itemTxt}>
                      <small>{x.codigo}</small>
                      <span>{x.titulo}</span>
                    </span>
                  </a>
                </li>
              );
            })}
          </ol>
        </aside>
      </div>
    </div>
  );
}
