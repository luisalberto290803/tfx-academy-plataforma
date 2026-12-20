import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { supabaseServidor } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { autorCorto } from "@/lib/academia";
import { limpiarNombre, nombreValido } from "@/lib/nombre";
import Marca from "../../acceso/Marca";
import s from "../../acceso/acceso.module.css";

export const metadata: Metadata = { title: "Tu nombre · TFX Academy" };
export const dynamic = "force-dynamic";

const interna = (r: string) => (r.startsWith("/") && !r.startsWith("//") && !r.startsWith("/cuenta/nombre") ? r : "/inicio");

async function guardar(datos: FormData) {
  "use server";
  const siguiente = interna(String(datos.get("siguiente") ?? ""));
  const nombre = limpiarNombre(String(datos.get("nombre") ?? ""));
  if (!nombreValido(nombre)) redirect(`/cuenta/nombre?error=1&siguiente=${encodeURIComponent(siguiente)}`);
  const supabase = await supabaseServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/acceso?siguiente=${encodeURIComponent(siguiente)}`);
  const { error } = await supabase.auth.updateUser({ data: { nombre } });
  if (error) redirect(`/cuenta/nombre?error=2&siguiente=${encodeURIComponent(siguiente)}`);
  await supabase.auth.refreshSession();
  // Lo que ya escribió en la comunidad aparecía con las primeras letras de su correo: se pone su nombre.
  const autor = autorCorto(nombre, user.email ?? "");
  const db = supabaseAdmin();
  await Promise.all([
    db.from("mensajes").update({ autor }).eq("user_id", user.id).eq("es_equipo", false),
    db.from("hilos").update({ autor }).eq("user_id", user.id).eq("es_equipo", false),
  ]);
  redirect(siguiente);
}

export default async function Nombre({ searchParams }: { searchParams: Promise<{ siguiente?: string; error?: string }> }) {
  const { siguiente = "/inicio", error } = await searchParams;
  const supabase = await supabaseServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/acceso?siguiente=${encodeURIComponent(interna(siguiente))}`);
  const actual = (user.user_metadata?.nombre as string | undefined)?.trim() ?? "";

  return (
    <main className={s.pagina}>
      <Marca />
      <div className={s.lado}>
        <form action={guardar} className={s.caja}>
          <h2 className={s.titulo}>
            ¿Cómo te <span style={{ color: "var(--gold)" }}>llamas?</span>
          </h2>
          <p className={s.sub}>Tu nombre es lo que ven los demás en la comunidad y lo que usa el equipo para ubicarte. Solo se muestra tu nombre y la inicial de tu apellido.</p>
          <input type="hidden" name="siguiente" value={interna(siguiente)} />
          <div className={s.campo}>
            <label htmlFor="nombre" className={s.etiqueta}>
              Nombre y apellido
            </label>
            <input id="nombre" name="nombre" type="text" autoComplete="name" required minLength={2} maxLength={80} defaultValue={actual} placeholder="Ana Pérez" className={`${s.input} ${error ? s.inputError : ""}`} autoFocus />
            {error === "1" && <span role="alert" className={s.errorCampo}>Escribe tu nombre y tu apellido.</span>}
            {error === "2" && <span role="alert" className={s.errorCampo}>No se pudo guardar. Intenta de nuevo.</span>}
          </div>
          <button type="submit" className="btn" style={{ alignSelf: "flex-start" }}>
            Continuar
          </button>
        </form>
      </div>
    </main>
  );
}
