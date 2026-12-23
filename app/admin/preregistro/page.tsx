import { exigirEquipo } from "@/lib/admin";
import { redirect } from "next/navigation";
import { apertura, cuandoAbre, diaApertura, esVistaPrevia } from "@/lib/apertura";
import { enviar as enviarCorreo, urlBase } from "@/lib/correo";
import { aperturaPara, mandarApertura, pendientesDeApertura } from "@/lib/preregistro";
import { supabaseAdmin } from "@/lib/supabase/admin";
import s from "../admin.module.css";

const fechaHora = (iso: string) => new Date(iso).toLocaleString("es-MX", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Mexico_City" });

const IR = "/admin/preregistro";

// La prueba lleva un código de ejemplo (persona 0): sus enlaces no dan acceso ni borran a nadie.
async function probar() {
  "use server";
  const { email } = await exigirEquipo(true);
  const { correo } = await aperturaPara({ id: 0, correo: email, idioma: "es" }, await urlBase());
  const r = await enviarCorreo([{ email, idioma: "es" }], { ...correo, asunto: `[Prueba] ${correo.asunto}` });
  redirect(r.enviados ? `${IR}?ok=prueba` : `${IR}?error=${r.motivo === "sin configurar" ? "config" : "envio"}`);
}

async function mandar(d: FormData) {
  "use server";
  await exigirEquipo(true);
  const { cerrada, anticipada } = apertura();
  if (d.get("confirmo") !== "si" || esVistaPrevia() || (cerrada && !anticipada)) redirect(`${IR}?error=antes`);
  const r = await mandarApertura();
  if (r.motivo === "sin configurar") redirect(`${IR}?error=config`);
  redirect(`${IR}?${r.motivo === "fallaron algunos" ? "error=envio&" : ""}ok=enviado&n=${r.enviados}`);
}

const ERRORES: Record<string, string> = {
  antes: "Falta la casilla de confirmación o todavía no es el día de mandarlo.",
  config: "El envío de correos no está activo: falta la conexión con el servicio de correo.",
  envio: "Algunos no se pudieron mandar. Vuelve a presionar el botón: solo les llega a los que faltan.",
};

export default async function AdminPreregistro({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string; n?: string }> }) {
  await exigirEquipo(true);
  const q = await searchParams;
  const { data, error, count } = await supabaseAdmin()
    .from("preregistros")
    .select("id, creado, nombre, correo, whatsapp, idioma, origen", { count: "exact" })
    .order("creado", { ascending: false })
    .limit(1000);
  const filas = data ?? [];
  const { cerrada, fecha, anticipo, anticipada } = apertura();
  const pendientes = error ? [] : await pendientesDeApertura();
  const vista = (await aperturaPara({ id: 0, correo: "", idioma: "es" }, await urlBase())).correo;
  const yaSePuede = (!cerrada || anticipada) && !esVistaPrevia();
  const hoy = Date.now() - 86400 * 1000;

  return (
    <>
      <h1 className={s.titulo}>
        Lista de <span style={{ color: "var(--gold)" }}>preregistro</span>
      </h1>
      <p className={s.sub}>{cerrada ? `${cuandoAbre(fecha, "es")}. Mientras, la gente nueva solo puede preregistrarse.${anticipo ? ` Los de la lista entran desde el ${diaApertura(anticipo, "es")}, con el enlace de su correo.` : ""}` : "La sala está abierta: la página muestra los planes y ya no recibe preregistros."}</p>
      <div className={s.cifras}>
        <div className={s.cifra}>
          <span>En la lista</span>
          <b>{count ?? filas.length}</b>
        </div>
        <div className={s.cifra}>
          <span>Últimas 24 horas</span>
          <b>{filas.filter((f) => Date.parse(f.creado) > hoy).length}</b>
        </div>
        <div className={s.cifra}>
          <span>Con WhatsApp</span>
          <b>{filas.filter((f) => f.whatsapp).length}</b>
        </div>
      </div>
      <div className={s.tabla}>
        {error ? (
          <p className={s.vacio}>Falta correr la migración 021 en Supabase para ver la lista.</p>
        ) : filas.length === 0 ? (
          <p className={s.vacio}>Todavía no hay preregistros. Aparecen aquí en cuanto alguien llena el formulario de la página de inicio.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Persona</th>
                <th>WhatsApp</th>
                <th>Llegó</th>
                <th>De dónde</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f.id}>
                  <td>
                    {f.nombre}
                    <div style={{ fontWeight: 400, color: "var(--muted)", fontSize: 14 }}>
                      {f.correo}
                      {f.idioma === "en" ? " · en inglés" : ""}
                    </div>
                  </td>
                  <td>{f.whatsapp ? <a href={`https://wa.me/${f.whatsapp.replace(/\D/g, "")}`}>{f.whatsapp}</a> : "No lo dejó"}</td>
                  <td>{fechaHora(f.creado)}</td>
                  <td>{f.origen ?? "Directo"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <section className={s.caja2}>
        <h2>Correo de apertura</h2>
        {q.ok === "prueba" && <p className={s.ok}>Listo, revisa tu correo.</p>}
        {q.ok === "enviado" && <p className={s.ok}>Enviado a {q.n} {q.n === "1" ? "persona" : "personas"}.</p>}
        {q.error && ERRORES[q.error] && <p className={s.malo}>{ERRORES[q.error]}</p>}
        <p className={s.notaForma}>
          Cada quien recibe su propio enlace para entrar, en su idioma. No le llega a quien ya es miembro ni a quien ya lo recibió, así que puedes mandarlo otra vez si se registró más gente.
          {!yaSePuede && (anticipo ? ` El botón para mandarlo se activa el ${diaApertura(anticipo, "es")}.` : " El botón para mandarlo se activa al abrir la sala.")}
        </p>
        <p className={s.notaForma}>Asunto: {vista.asunto}</p>
        <iframe title="Vista previa del correo" srcDoc={vista.html} sandbox="" style={{ width: "100%", height: 760, border: "1px solid var(--line)", borderRadius: 12, background: "#111" }} />
        <form className={s.acciones2}>
          <button type="submit" formAction={probar} className={s.btnLinea}>
            Mandarme una prueba
          </button>
        </form>
        <form action={mandar} className={s.acciones2}>
          <label className={s.quitarImg}>
            <input type="checkbox" name="confirmo" value="si" required disabled={!yaSePuede} /> Revisé el correo y quiero mandarlo
          </label>
          <button type="submit" className={s.btnOro} disabled={!yaSePuede || pendientes.length === 0}>
            Mandar a {pendientes.length} {pendientes.length === 1 ? "persona" : "personas"}
          </button>
        </form>
      </section>
    </>
  );
}
