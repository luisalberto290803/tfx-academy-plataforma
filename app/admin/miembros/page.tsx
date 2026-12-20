import { exigirEquipo } from "@/lib/admin";
import { nombreValido } from "@/lib/nombre";
import { fechaLarga } from "@/lib/sala";
import { miembros, pesos, type Fila } from "@/lib/admin-datos";
import { agregarMiembros, cambiarCorte, reenviarInvitacion } from "./acciones";
import s from "../admin.module.css";

const FILTROS = [
  ["todos", "Todos"],
  ["activos", "Activos"],
  ["rechazado", "Pago rechazado"],
  ["vencidos", "Vencidos"],
  ["sinnombre", "Sin nombre"],
] as const;


const ETIQUETA: Record<Fila["estado"], [string, string]> = {
  activa: ["Activa", s.activa],
  cancela: ["Activa hasta su fecha", s.activa],
  rechazado: ["Pago rechazado", s.rechazado],
  vencida: ["Vencida", s.vencida],
};

const URL_SALA = "https://tfxmacrotrading.com/acceso";
const aFecha = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/Mexico_City" }) : "");

type Params = { filtro?: string; agregados?: string; correo?: string; error?: string; actualizado?: string; invitados?: string; invitacion?: string };

export default async function Miembros({ searchParams }: { searchParams: Promise<Params> }) {
  await exigirEquipo(true);
  const { filtro = "todos", agregados, correo, error, actualizado, invitados, invitacion } = await searchParams;
  const todas = await miembros();

  const activas = todas.filter((f) => f.estado === "activa" || f.estado === "cancela");
  const rechazadas = todas.filter((f) => f.estado === "rechazado");
  const recurrente = activas.reduce((suma, f) => suma + f.mensual, 0);

  const filas = todas
    .filter((f) =>
      filtro === "activos" ? activas.includes(f) : filtro === "rechazado" ? f.estado === "rechazado" : filtro === "vencidos" ? f.estado === "vencida" : filtro === "sinnombre" ? f.cuenta && !nombreValido(f.nombre) : true,
    )
    .sort((a, b) => a.email.localeCompare(b.email));

  return (
    <>
      <h1 className={s.titulo}>
        Miembros de la <span style={{ color: "var(--gold)" }}>sala</span>
      </h1>

      {agregados && (
        <div className={s.ok} role="status">
          {agregados === "1" ? `Listo, ${correo} ya tiene acceso hasta su fecha de corte.` : `Listo, ${agregados} miembros ya tienen acceso hasta su fecha de corte.`}{" "}
          {Number(invitados) > 0 ? `Les llegó el correo para crear su cuenta (${invitados}). Si quieres, mándales también este mensaje:` : "Ya tenían cuenta, o el correo no salió. Si hace falta, mándales este mensaje:"}
          <span style={{ display: "block", marginTop: 8, color: "var(--text-2)" }}>
            “Ya está lista la nueva plataforma de TFX. Entra a {URL_SALA}, elige ‘Crea tu cuenta’ con este mismo correo y listo: tu acceso sigue igual hasta tu fecha de corte. Si quieres, desde Mi cuenta agregas tu tarjeta y el primer cobro cae ese día.”
          </span>
        </div>
      )}
      {actualizado && <div className={s.ok} role="status">Fecha de corte actualizada para {actualizado}.</div>}
      {invitacion !== undefined && (
        <div className={Number(invitacion) > 0 ? s.ok : s.malo} role="status">
          {Number(invitacion) > 0 ? `Listo, salió el correo para crear su cuenta (${invitacion}).` : "No salió ningún correo: ya tenían cuenta o falló el envío."}
        </div>
      )}
      {error && (
        <div className={s.malo} role="alert">
          {error === "guardar" ? "No se pudo guardar. Intenta de nuevo." : error === "fecha" ? "Revisa la fecha." : error === "vacio" ? "Escribe al menos un correo con su fecha." : `Estas líneas no se agregaron (revisa correo y fecha): ${error}`}
        </div>
      )}

      <details className={s.caja2}>
        <summary style={{ cursor: "pointer", fontWeight: 700, fontSize: 17 }}>Agregar miembros con su fecha de corte</summary>
        <p className={s.notaForma}>
          Para quien ya pagó por otro lado (la plataforma anterior, transferencia o cortesía). Entra a la sala sin tarjeta hasta su fecha de corte. Ese día se le cierra el acceso y, para volver, paga con tarjeta. Si agrega su tarjeta antes, el primer cobro cae en su fecha de corte.
        </p>
        <form action={agregarMiembros} className={s.forma} style={{ padding: 0, border: 0, background: "none" }}>
          <div className={s.trio}>
            <div className={s.campo}>
              <label htmlFor="correo">Correo</label>
              <input id="correo" name="correo" type="text" inputMode="email" autoComplete="off" placeholder="alumno@correo.com" />
            </div>
            <div className={s.campo}>
              <label htmlFor="fecha">Fecha de corte</label>
              <input id="fecha" name="fecha" type="date" className={s.archivo} style={{ padding: "11px 12px" }} />
            </div>
            <div className={s.campo}>
              <span>Plan que pagó</span>
              <div className={s.chips}>
                {[["mensual", "Mensual"], ["anual", "Anual"], ["", "Otro"]].map(([v, t]) => (
                  <label key={t}>
                    <input type="radio" name="plan" value={v} defaultChecked={v === "mensual"} />
                    <span>{t}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
          <div className={s.campo}>
            <span>De dónde viene</span>
            <div className={s.chips}>
              {["Plataforma anterior", "Transferencia", "Cortesía"].map((o) => (
                <label key={o}>
                  <input type="radio" name="origen" value={o} defaultChecked={o === "Plataforma anterior"} />
                  <span>{o}</span>
                </label>
              ))}
            </div>
          </div>
          <div className={s.campo}>
            <label htmlFor="lote">
              Varios a la vez <small>(uno por línea: correo, fecha de corte, plan · por ejemplo: ana@correo.com, 2027-01-15, anual)</small>
            </label>
            <textarea id="lote" name="lote" rows={4} placeholder={"ana@correo.com, 2027-01-15, anual\nbeto@correo.com, 20/12/2026, mensual"} />
          </div>
          <div className={s.acciones2}>
            <button type="submit" className={s.btnOro}>
              Dar acceso
            </button>
          </div>
        </form>
      </details>

      <div className={s.cifras}>
        <div className={s.cifra}>
          <span>Activos</span>
          <b>{activas.length}</b>
        </div>
        <div className={s.cifra}>
          <span>Recurrente equivalente al mes · meta 72,000</span>
          <b>{pesos(recurrente)}</b>
        </div>
        <div className={s.cifra}>
          <span>Con pago rechazado</span>
          <b>{rechazadas.length}</b>
        </div>
      </div>

      {todas.some((f) => !f.cuenta && (f.estado === "activa" || f.estado === "cancela")) && (
        <form action={reenviarInvitacion} style={{ marginBottom: 12 }}>
          <button type="submit" className={s.btnMini}>
            Mandar el correo para crear cuenta a los {todas.filter((f) => !f.cuenta && (f.estado === "activa" || f.estado === "cancela")).length} que tienen acceso y aún no la crean
          </button>
        </form>
      )}
      <div className={s.filtros} role="group" aria-label="Filtro">
        {FILTROS.map(([clave, texto]) => (
          <a key={clave} href={clave === "todos" ? "/admin/miembros" : `/admin/miembros?filtro=${clave}`} className={`${s.filtro} ${filtro === clave ? s.filtroOn : ""}`} aria-current={filtro === clave ? "page" : undefined}>
            {clave === "sinnombre" ? `${texto} · ${todas.filter((f) => f.cuenta && !nombreValido(f.nombre)).length}` : texto}
          </a>
        ))}
      </div>

      <div className={s.tabla}>
        {filas.length === 0 ? (
          <p className={s.vacio}>No hay miembros en este filtro.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Miembro</th>
                <th>Plan</th>
                <th>Estado</th>
                <th>Renueva o termina</th>
                <th>Fecha de corte</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f.email}>
                  <td>
                    {f.nombre && nombreValido(f.nombre) ? <b style={{ display: "block" }}>{f.nombre}</b> : f.cuenta ? <b style={{ display: "block", color: "var(--gold)" }}>{f.nombre ? `${f.nombre} · falta apellido` : "Sin nombre"}</b> : <span style={{ display: "block", color: "var(--faint)", fontSize: 14 }}>Aún no crea su cuenta</span>}
                    <span style={{ color: "var(--text-2)", fontSize: 14 }}>{f.email}</span>
                  </td>
                  <td>{f.plan}</td>
                  <td>
                    <span className={`${s.estado} ${ETIQUETA[f.estado][1]}`}>{ETIQUETA[f.estado][0]}</span>
                  </td>
                  <td>{f.fecha ? fechaLarga(f.fecha) : "Sin fecha de fin"}</td>
                  <td>
                    {f.manual ? (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
                        <form action={cambiarCorte} style={{ display: "flex", gap: 6 }}>
                          <input type="hidden" name="email" value={f.email} />
                          <input type="date" name="fecha" defaultValue={aFecha(f.fecha)} aria-label={`Fecha de corte de ${f.email}`} className={s.archivo} style={{ padding: "6px 8px", fontSize: 14 }} />
                          <button type="submit" className={s.btnMini}>
                            Guardar
                          </button>
                        </form>
                        {f.estado !== "vencida" && (
                          <form action={cambiarCorte}>
                            <input type="hidden" name="email" value={f.email} />
                            <input type="hidden" name="cortar" value="1" />
                            <button type="submit" className={s.btnMini}>
                              Cortar hoy
                            </button>
                          </form>
                        )}
                      </div>
                    ) : (
                      <span style={{ color: "var(--faint)", fontSize: 14 }}>Paga con tarjeta</span>
                    )}
                    {!f.cuenta && f.estado !== "vencida" && f.estado !== "rechazado" && (
                      <form action={reenviarInvitacion} style={{ marginTop: 6 }}>
                        <input type="hidden" name="email" value={f.email} />
                        <button type="submit" className={s.btnMini}>
                          Mandar correo para crear cuenta
                        </button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <p className={s.nota}>Salen de los pagos de Stripe y de las altas manuales. El anual cuenta como 2,000 al mes. Las altas manuales no suman al recurrente hasta que pagan con tarjeta.</p>
    </>
  );
}
