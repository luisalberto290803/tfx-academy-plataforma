import type { Metadata } from "next";
import { stripe } from "@/lib/stripe";
import { supabaseServidor } from "@/lib/supabase/server";
import s from "../planes.module.css";
import { Rayo } from "../../acceso/Marca";

export const metadata: Metadata = { title: "Pago recibido · TFX Academy" };
export const dynamic = "force-dynamic";

export default async function Gracias({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const { session_id } = await searchParams;
  let correo: string | null = null;
  let pagado = false;
  if (session_id) {
    try {
      const sesion = await stripe().checkout.sessions.retrieve(session_id);
      correo = sesion.customer_details?.email ?? null;
      pagado = sesion.status === "complete";
    } catch {
      // sesión inválida: se muestra el mensaje genérico
    }
  }
  const supabase = await supabaseServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <main className={s.pagina} style={{ maxWidth: 640 }}>
      <a href="/" className={s.logo}>
        <Rayo size={22} />
        TFX Academy
      </a>
      <div style={{ display: "flex", flexDirection: "column", gap: 18, animation: "up .48s cubic-bezier(.16,1,.3,1) both" }}>
        <h1 className={s.titulo}>
          {pagado ? (
            <>
              Pago <span style={{ color: "var(--gold)" }}>recibido</span>
            </>
          ) : (
            <>
              Estamos confirmando <span style={{ color: "var(--gold)" }}>tu pago</span>
            </>
          )}
        </h1>
        {user ? (
          <>
            <p className={s.sub}>Tu sala ya está activa en la cuenta {user.email}. Puede tardar unos segundos en aparecer.</p>
            <a className="btn" href="/inicio" style={{ alignSelf: "flex-start" }}>
              Entrar a la sala
            </a>
          </>
        ) : (
          <>
            <p className={s.sub}>
              Último paso: crea tu cuenta con {correo ? <strong>{correo}</strong> : "el mismo correo con el que pagaste"}. Con ese
              correo la plataforma reconoce tu pago y te abre la sala.
            </p>
            <a className="btn" href="/acceso?modo=crear" style={{ alignSelf: "flex-start" }}>
              Crear mi cuenta
            </a>
            <p className={s.nota}>
              ¿Ya tenías cuenta? <a href="/acceso">Entra aquí</a>.
            </p>
          </>
        )}
        <p className={s.nota}>Te mandamos el recibo a tu correo. Si algo no cuadra, escríbenos.</p>
      </div>
    </main>
  );
}
