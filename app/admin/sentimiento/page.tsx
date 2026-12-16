import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirEquipo } from "@/lib/admin";
import { bucketMaterial } from "@/lib/material";
import s from "../admin.module.css";

export const dynamic = "force-dynamic";

// Motivos del día de la sección Sentimiento. Claude deja un borrador cada mañana (privado/sentimiento-borrador.json,
// proceso sentimiento-motivos.yml); aquí se corrige y se aprueba. Solo lo aprobado llega a la terminal
// (data/sentimiento-motivos.json).

const IR = "/admin/sentimiento";
const BORRADOR = "privado/sentimiento-borrador.json";
const PUBLICADO = "data/sentimiento-motivos.json";

type Motivo = { tipo: "driver" | "overnight"; n?: number; titulo?: string; texto: string; evidencia: string; fuente?: string; url?: string };
type Archivo = { motivos: Motivo[]; generado?: string; aprobado?: string; por?: string; modelo?: string };

async function leer(clave: string): Promise<Archivo | null> {
  const obj = await bucketMaterial()?.get(clave);
  if (!obj) return null;
  try {
    return (await new Response(obj.body).json()) as Archivo;
  } catch {
    return null;
  }
}

const limpio = (v: FormDataEntryValue | null, max: number) => String(v ?? "").replace(/[—–]/g, ",").trim().slice(0, max);

async function publicar(datos: FormData) {
  "use server";
  const { email } = await exigirEquipo();
  const motivos: Motivo[] = [];
  for (let n = 1; n <= 5; n++) {
    const titulo = limpio(datos.get(`titulo${n}`), 80), texto = limpio(datos.get(`texto${n}`), 600);
    if (!titulo || !texto) continue;
    const url = limpio(datos.get(`url${n}`), 400);
    motivos.push({ tipo: "driver", n: motivos.length + 1, titulo, texto, evidencia: limpio(datos.get(`evidencia${n}`), 240), fuente: limpio(datos.get(`fuente${n}`), 120), url: /^https:\/\//.test(url) ? url : "" });
  }
  if (motivos.length < 3) redirect(`${IR}?error=pocos`);
  const ovTexto = limpio(datos.get("ovTexto"), 700);
  if (ovTexto) motivos.push({ tipo: "overnight", texto: ovTexto, evidencia: limpio(datos.get("ovEvidencia"), 240) });
  const archivo: Archivo = { motivos, aprobado: new Date().toISOString(), por: email };
  await bucketMaterial()?.put(PUBLICADO, new TextEncoder().encode(JSON.stringify(archivo)).buffer as ArrayBuffer, { httpMetadata: { contentType: "application/json" } });
  revalidatePath(IR);
  redirect(`${IR}?ok=publicado`);
}

async function retirar() {
  "use server";
  const { email } = await exigirEquipo();
  const archivo: Archivo = { motivos: [], aprobado: new Date().toISOString(), por: email };
  await bucketMaterial()?.put(PUBLICADO, new TextEncoder().encode(JSON.stringify(archivo)).buffer as ArrayBuffer, { httpMetadata: { contentType: "application/json" } });
  revalidatePath(IR);
  redirect(`${IR}?ok=retirado`);
}

const fecha = (iso?: string) =>
  iso ? new Intl.DateTimeFormat("es-MX", { timeZone: "America/Cancun", dateStyle: "medium", timeStyle: "short" }).format(new Date(iso)) : "";

type Props = { searchParams: Promise<{ ok?: string; error?: string }> };

export default async function AdminSentimiento({ searchParams }: Props) {
  await exigirEquipo();
  const q = await searchParams;
  const [borrador, publicado] = await Promise.all([leer(BORRADOR), leer(PUBLICADO)]);
  // Se edita lo más reciente: el borrador nuevo de la mañana o lo ya publicado si se aprobó después.
  const usarBorrador = borrador && (!publicado?.aprobado || (borrador.generado ?? "") > publicado.aprobado);
  const base = (usarBorrador ? borrador : publicado)?.motivos ?? [];
  const drivers = base.filter((m) => m.tipo === "driver");
  const ov = base.find((m) => m.tipo === "overnight");
  const enTerminal = (publicado?.motivos ?? []).filter((m) => m.tipo === "driver").length;

  return (
    <>
      <h1 className={s.titulo}>
        Motivos del <span style={{ color: "var(--gold)" }}>día</span>
      </h1>
      <p className={s.sub}>
        Cada mañana de lunes a viernes, antes de la apertura de Nueva York, Claude lee las noticias y deja aquí un borrador con los 5 motivos del sentimiento. Revísalo, corrige lo que haga falta y apruébalo: hasta entonces no aparece en la terminal.
      </p>
      {q.ok === "publicado" && <p className={s.ok}>Listo, ya se ve en Terminal → Sentimiento.</p>}
      {q.ok === "retirado" && <p className={s.ok}>Se quitaron los motivos de la terminal.</p>}
      {q.error === "pocos" && <p className={s.malo}>Escribe al menos 3 motivos con título y texto.</p>}

      <div className={s.caja2}>
        <p className={s.notaForma}>
          {enTerminal ? `En la terminal: ${enTerminal} motivos, aprobados el ${fecha(publicado?.aprobado)}.` : "En la terminal no hay motivos publicados."}
          {borrador ? ` Último borrador: ${fecha(borrador.generado)}${usarBorrador ? " (es el que ves abajo)." : "."}` : " Todavía no hay borrador de Claude: puedes escribirlos a mano."}
        </p>
      </div>

      <form action={publicar} className={s.forma}>
        {[1, 2, 3, 4, 5].map((n) => {
          const m = drivers[n - 1];
          return (
            <fieldset key={n} className={s.caja2} style={{ border: 0, margin: 0 }}>
              <b>Motivo {n}</b>
              <div className={s.campo}>
                <label htmlFor={`titulo${n}`}>Título</label>
                <input id={`titulo${n}`} name={`titulo${n}`} type="text" maxLength={80} defaultValue={m?.titulo} />
              </div>
              <div className={s.campo}>
                <label htmlFor={`texto${n}`}>Texto</label>
                <textarea id={`texto${n}`} name={`texto${n}`} rows={3} maxLength={600} defaultValue={m?.texto} />
              </div>
              <div className={s.campo}>
                <label htmlFor={`evidencia${n}`}>
                  Evidencia en precio <small>Sale en dorado debajo del texto</small>
                </label>
                <input id={`evidencia${n}`} name={`evidencia${n}`} type="text" maxLength={240} defaultValue={m?.evidencia} />
              </div>
              <div className={s.trio}>
                <div className={s.campo}>
                  <label htmlFor={`fuente${n}`}>
                    Fuente <small>Solo para el equipo, no se muestra</small>
                  </label>
                  <input id={`fuente${n}`} name={`fuente${n}`} type="text" maxLength={120} defaultValue={m?.fuente} />
                </div>
                <div className={s.campo}>
                  <label htmlFor={`url${n}`}>Enlace</label>
                  <input id={`url${n}`} name={`url${n}`} type="url" maxLength={400} defaultValue={m?.url} />
                </div>
              </div>
              {m?.url && (
                <a className={s.btnMini} href={m.url} target="_blank" rel="noopener noreferrer">
                  Abrir la fuente
                </a>
              )}
            </fieldset>
          );
        })}
        <fieldset className={s.caja2} style={{ border: 0, margin: 0 }}>
          <b>Contexto overnight</b>
          <div className={s.campo}>
            <label htmlFor="ovEvidencia">Resumen en una línea</label>
            <input id="ovEvidencia" name="ovEvidencia" type="text" maxLength={240} defaultValue={ov?.evidencia} />
          </div>
          <div className={s.campo}>
            <label htmlFor="ovTexto">Qué pasó en Asia, Europa y la apertura de NY</label>
            <textarea id="ovTexto" name="ovTexto" rows={4} maxLength={700} defaultValue={ov?.texto} />
          </div>
        </fieldset>
        <div className={s.acciones2}>
          <button type="submit" className={s.btnOro}>
            Aprobar y publicar
          </button>
        </div>
      </form>

      {enTerminal > 0 && (
        <form action={retirar} className={s.canalBorrar}>
          <button type="submit" className={s.btnLinea}>
            Quitar los motivos de la terminal
          </button>
        </form>
      )}
    </>
  );
}
