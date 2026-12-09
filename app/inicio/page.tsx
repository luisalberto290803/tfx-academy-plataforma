import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { supabaseServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Inicio · TFX Academy" };
export const dynamic = "force-dynamic";

export default async function Inicio() {
  const supabase = await supabaseServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/acceso?siguiente=/inicio");

  const nombre = (user.user_metadata?.nombre as string | undefined)?.split(" ")[0] || "de nuevo";

  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: "48px 24px", display: "flex", flexDirection: "column", gap: 24 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
        <span style={{ fontWeight: 700, fontSize: 17 }}>TFX Academy</span>
        <form action="/salir" method="post">
          <button
            type="submit"
            style={{ background: "transparent", color: "var(--ink)", border: "1px solid var(--line-strong)", borderRadius: 999, padding: "10px 16px", font: "600 14px var(--font-schibsted), Arial, sans-serif", cursor: "pointer" }}
          >
            Cerrar sesión
          </button>
        </form>
      </div>
      <h1 style={{ margin: 0, fontSize: "clamp(28px, 3vw, 40px)" }}>
        Hola, <span style={{ color: "var(--gold)" }}>{nombre}</span>
      </h1>
      <p style={{ margin: 0, fontSize: 18, lineHeight: 1.6, color: "var(--text-2)" }}>
        Tu cuenta ya funciona. La terminal, la academia y las ideas se van sumando aquí en los próximos días.
      </p>
      <p style={{ margin: 0, color: "var(--muted)" }}>Entraste como {user.email}</p>
    </main>
  );
}
