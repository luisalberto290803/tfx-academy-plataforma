import type { Metadata } from "next";
import { exigirEquipo } from "@/lib/admin";
import s from "./admin.module.css";

export const metadata: Metadata = { title: "Administración · TFX Academy", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function LayoutAdmin({ children }: { children: React.ReactNode }) {
  const { email, rol } = await exigirEquipo();
  return (
    <div className={s.marco}>
      <aside className={s.lado}>
        <a className={s.marca} href="/admin">
          <svg width="24" height="28" viewBox="0 0 30 34" aria-hidden="true">
            <path d="M24 2 6 18h9l-9 14 18-17h-9z" fill="none" stroke="var(--gold)" strokeWidth="2" strokeLinejoin="round" />
          </svg>
          <span>
            <b>TFX Academy</b>
            <small>Administración</small>
          </span>
        </a>
        <nav className={s.menu} aria-label="Administración">
          {rol === "admin" && (
            <a className={`${s.item} ${s.itemOn}`} href="/admin/miembros" aria-current="page">
              Miembros
            </a>
          )}
        </nav>
        <div className={s.pie}>
          <a href="/inicio">Ver la sala como miembro</a>
          <span>
            {email} · {rol === "admin" ? "Administrador" : "Editor"}
          </span>
        </div>
      </aside>
      <main className={s.contenido}>{children}</main>
    </div>
  );
}
