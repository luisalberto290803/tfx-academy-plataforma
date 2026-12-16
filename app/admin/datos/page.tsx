import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirEquipo } from "@/lib/admin";
import { leerPlantilla, PRINCIPALES, type Lectura, type Manual } from "@/lib/datos-manuales";
import { bucketMaterial } from "@/lib/material";
import Archivo from "@/components/Archivo";
import { CLAVE, guardarJson, lanzarCalculo, leerJson, manualActual, PROPUESTA } from "./manual";
import s from "../admin.module.css";

export const dynamic = "force-dynamic";

const IR = "/admin/datos";
type Propuesta = Lectura & { subido: string; por: string };

// Cuándo ya debería estar el dato siguiente (mismo criterio que el vigilante de la terminal).
const REZAGO: Record<string, number> = { pmi: 3, nmi: 5, lei_6m: 25, cei_6m: 25 };
function atrasado(k: string, periodo?: string): boolean {
  if (!periodo || !(k in REZAGO)) return false;
  const [y, m] = periodo.split("-").map(Number);
  return Date.now() > Date.UTC(y, m + 1, 0) + (REZAGO[k] + 4) * 864e5;
}

async function revisar(datos: FormData) {
  "use server";
  const { email } = await exigirEquipo();
  const f = datos.get("archivo");
  let texto = String(datos.get("texto") ?? "");
  if (f instanceof File && f.size > 0) {
    if (f.size > 200_000) redirect(`${IR}?error=grande`);
    texto = await f.text();
  }
  if (!texto.trim()) redirect(`${IR}?error=vacio`);
  const lectura = leerPlantilla(texto, await manualActual());
  await guardarJson(PROPUESTA, { ...lectura, subido: new Date().toISOString(), por: email } satisfies Propuesta);
  redirect(`${IR}?revisar=1`);
}

async function confirmar() {
  "use server";
  const { email } = await exigirEquipo();
  const p = await leerJson<Propuesta>(PROPUESTA);
  if (!p || p.errores.length || !p.cambios.length) redirect(IR);
  // Se vuelve a aplicar sobre lo que hay hoy (por si alguien más cambió algo mientras tanto) conservando las notas del archivo.
  const actual = await manualActual();
  const nuevo: Manual = { ...actual, ...p.nuevo, _actualizado: new Date().toISOString(), _por: email };
  await guardarJson(CLAVE, nuevo);
  await bucketMaterial()?.delete(PROPUESTA);
  const lanzado = await lanzarCalculo();
  revalidatePath(IR);
  redirect(`${IR}?ok=${lanzado ? "1" : "2"}`);
}

async function descartar() {
  "use server";
  await exigirEquipo();
  await bucketMaterial()?.delete(PROPUESTA);
  redirect(IR);
}

const ERRORES: Record<string, string> = { vacio: "Sube la plantilla o pega su contenido.", grande: "El archivo es demasiado grande para ser la plantilla." };

type Props = { searchParams: Promise<{ revisar?: string; ok?: string; error?: string }> };

export default async function DatosManuales({ searchParams }: Props) {
  await exigirEquipo();
  const q = await searchParams;
  const [m, propuesta] = await Promise.all([manualActual(), q.revisar ? leerJson<Propuesta>(PROPUESTA) : null]);

  return (
    <>
      <h1 className={s.titulo}>
        Datos <span style={{ color: "var(--gold)" }}>manuales</span>
      </h1>
      <p className={s.sub}>
        ISM, Conference Board y UMich no se descargan solos porque tienen licencia. Baja la plantilla, cambia los números cuando salga un dato nuevo y súbela. Al confirmar, la terminal se recalcula y los muestra en unos minutos.
      </p>
      {q.ok === "1" && <p className={s.ok}>Listo, datos guardados. La terminal se está recalculando y los muestra en unos 3 minutos.</p>}
      {q.ok === "2" && <p className={s.ok}>Datos guardados. No se pudo lanzar el cálculo ahora; la terminal los muestra en su siguiente actualización (mañana o cierre de Nueva York, entre semana).</p>}
      {q.error && ERRORES[q.error] && <p className={s.malo}>{ERRORES[q.error]}</p>}

      {propuesta && (
        <section className={s.caja2}>
          <h2>Revisa antes de guardar</h2>
          {propuesta.errores.length > 0 ? (
            <>
              <p className={s.malo}>Hay errores en la plantilla. Corrígelos y vuelve a subirla; no se guardó nada.</p>
              {propuesta.errores.map((e) => (
                <p key={e} className={s.notaForma}>
                  {e}
                </p>
              ))}
            </>
          ) : propuesta.cambios.length === 0 ? (
            <p className={s.notaForma}>La plantilla no trae cambios contra lo que ya tiene la terminal.</p>
          ) : (
            <table className={s.tabla}>
              <thead>
                <tr>
                  <th>Dato</th>
                  <th>Hoy</th>
                  <th>Nuevo</th>
                </tr>
              </thead>
              <tbody>
                {propuesta.cambios.map((c) => (
                  <tr key={c.dato}>
                    <td>{c.dato}</td>
                    <td>{c.antes}</td>
                    <td>
                      <b>{c.despues}</b>
                      {c.aviso && <small style={{ display: "block", color: "var(--cool, #8EA9FF)" }}>{c.aviso}</small>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div className={s.acciones2}>
            {propuesta.errores.length === 0 && propuesta.cambios.length > 0 && (
              <form action={confirmar}>
                <button type="submit" className={s.btnOro}>
                  Confirmar y guardar
                </button>
              </form>
            )}
            <form action={descartar}>
              <button type="submit" className={s.btnLinea}>
                Descartar
              </button>
            </form>
          </div>
        </section>
      )}

      <div className={s.dos}>
        <form action={revisar} className={s.forma}>
          <b>Subir la plantilla</b>
          <p className={s.notaForma}>
            1. <a href="/admin/datos/plantilla" style={{ color: "var(--gold)" }}>Baja la plantilla</a> (ya viene con los datos de hoy). 2. Cambia los periodos y los números que salieron. 3. Súbela aquí y revisa los cambios antes de guardar.
          </p>
          <div className={s.campo}>
            <span>Archivo .md</span>
            <Archivo id="archivo" name="archivo" accept=".md,.txt,text/markdown,text/plain" texto="Elegir la plantilla" />
          </div>
          <div className={s.campo}>
            <label htmlFor="texto">
              O pega aquí el contenido <small>(si lo editaste en otro lado)</small>
            </label>
            <textarea id="texto" name="texto" rows={6} />
          </div>
          <div className={s.acciones2}>
            <button type="submit" className={s.btnOro}>
              Revisar cambios
            </button>
          </div>
        </form>

        <section className={s.lado2}>
          <div className={s.caja2}>
            <h2>Lo que tiene hoy la terminal</h2>
            {PRINCIPALES.map((p) => {
              const d = m[p.k] as { periodo?: string; valor?: number; preliminar?: boolean } | undefined;
              const tarde = atrasado(p.k, d?.periodo);
              return (
                <p key={p.k} className={s.notaForma}>
                  {p.nombre}: <b>{d?.valor ?? "vacío"}</b> {d?.periodo ? `(${d.periodo}${d.preliminar ? ", preliminar" : ""})` : ""}
                  {tarde && <span style={{ color: "var(--gold)" }}> · ya debió salir el siguiente</span>}
                </p>
              );
            })}
            <p className={s.notaForma}>Componentes del ISM: {m.ism_componentes?.periodo ?? "vacío"}</p>
          </div>
        </section>
      </div>
    </>
  );
}
