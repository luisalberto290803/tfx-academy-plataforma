import { meta, textos } from "@/lib/idioma-servidor";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { supabaseServidor } from "@/lib/supabase/server";
import { MAX_SESIONES, admitidas, cerrarSesion, dispositivo, revisarSesion, sesionActual, sesionesVivas } from "@/lib/sesiones";
import { region, type T } from "@/lib/idioma";
import Marca from "../../acceso/Marca";
import s from "../../acceso/acceso.module.css";

export const generateMetadata = () => meta(["Sesiones iniciadas · TFX Academy", "Active sessions · TFX Academy"]);
export const dynamic = "force-dynamic";

const interna = (r: string) => (r.startsWith("/") && !r.startsWith("//") && !r.startsWith("/cuenta/sesiones") ? r : "/inicio");
const cuando = (iso: string, t: T) => {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 2) return t("activa ahora", "active now");
  if (min < 60) return t(`activa hace ${min} min`, `active ${min} min ago`);
  if (min < 1440) return t(`activa hace ${Math.round(min / 60)} h`, `active ${Math.round(min / 60)} h ago`);
  return t(`activa hace ${Math.round(min / 1440)} días`, `active ${Math.round(min / 1440)} days ago`);
};

async function cerrar(datos: FormData) {
  "use server";
  const siguiente = interna(String(datos.get("siguiente") ?? ""));
  const sid = String(datos.get("sid") ?? "");
  const supabase = await supabaseServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/acceso");
  if (sid) await cerrarSesion(user.id, sid);
  // Si esta sesión estaba esperando lugar, ahora entra.
  const estado = await revisarSesion(supabase, user.id, (await headers()).get("user-agent"));
  redirect(estado === "ok" && datos.get("esperando") === "1" ? siguiente : `/cuenta/sesiones?siguiente=${encodeURIComponent(siguiente)}&ok=1`);
}

export default async function Sesiones({ searchParams }: { searchParams: Promise<{ siguiente?: string; ok?: string }> }) {
  const { t, idioma } = await textos();
  const q = await searchParams;
  const siguiente = interna(q.siguiente ?? "/inicio");
  const supabase = await supabaseServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/acceso?siguiente=${encodeURIComponent("/cuenta/sesiones")}`);
  const [actual, vivas] = await Promise.all([sesionActual(supabase), sesionesVivas(user.id)]);
  const lista = vivas ?? [];
  const dentro = await admitidas(user.id, lista);
  const esperando = !!actual && !dentro.includes(actual) && dentro.length >= MAX_SESIONES;
  const visibles = lista.filter((v) => dentro.includes(v.id) || v.id === actual);

  return (
    <main className={s.pagina}>
      <Marca />
      <div className={s.lado}>
        <div className={s.caja}>
          <h2 className={s.titulo}>
            {esperando ? (
              <>
                {t("Cierra una", "Close a")} <span style={{ color: "var(--gold)" }}>{t("sesión", "session")}</span>
              </>
            ) : (
              <>
                {t("Sesiones", "Active")} <span style={{ color: "var(--gold)" }}>{t("iniciadas", "sessions")}</span>
              </>
            )}
          </h2>
          <p className={s.sub}>
            {esperando
              ? t(`Tu cuenta ya tiene ${MAX_SESIONES} sesiones abiertas, que es el máximo. Cierra una para entrar desde aquí.`, `Your account already has ${MAX_SESIONES} open sessions, which is the maximum. Close one to sign in from here.`)
              : t(`Tu cuenta puede estar abierta en ${MAX_SESIONES} lugares a la vez. Si ves una sesión que no reconoces, ciérrala y cambia tu contraseña.`, `Your account can be open in ${MAX_SESIONES} places at once. If you see a session you don't recognize, close it and change your password.`)}
          </p>
          {q.ok && <p className={s.sub} style={{ color: "var(--gold)" }}>{t("Listo, la sesión se cerró.", "Done, the session was closed.")}</p>}
          {visibles.map((v) => {
            const esta = v.id === actual;
            return (
              <div key={v.id} style={{ border: "1px solid var(--line)", borderRadius: 12, padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                  <b>
                    {dispositivo(v.agente, idioma)}
                    {esta && <span style={{ color: "var(--gold)" }}> · {t("esta sesión", "this session")}</span>}
                  </b>
                  <span style={{ fontSize: 14, color: "var(--muted)" }}>
                    {esta && esperando ? t("esperando lugar", "waiting for a spot") : cuando(v.actividad, t)} · {t("inició el", "started on")}{" "}
                    {new Date(v.creada).toLocaleDateString(region(idioma), { day: "numeric", month: "short", timeZone: "America/Mexico_City" })}
                  </span>
                </div>
                {esta ? (
                  <form action="/salir" method="post">
                    <button type="submit" className="btn" style={{ padding: "9px 16px", fontSize: 14, background: "transparent", color: "var(--ink)", border: "1px solid var(--line)" }}>
                      {t("Cerrar esta", "Close this one")}
                    </button>
                  </form>
                ) : (
                  <form action={cerrar}>
                    <input type="hidden" name="sid" value={v.id} />
                    <input type="hidden" name="siguiente" value={siguiente} />
                    <input type="hidden" name="esperando" value={esperando ? "1" : "0"} />
                    <button type="submit" className="btn" style={{ padding: "9px 16px", fontSize: 14 }}>
                      {t("Cerrar", "Close")}
                    </button>
                  </form>
                )}
              </div>
            );
          })}
          {!esperando && (
            <a href={siguiente === "/inicio" ? "/cuenta" : siguiente} style={{ color: "var(--gold)", fontWeight: 600, fontSize: 15 }}>
              {t("← Volver", "← Back")}
            </a>
          )}
        </div>
      </div>
    </main>
  );
}
