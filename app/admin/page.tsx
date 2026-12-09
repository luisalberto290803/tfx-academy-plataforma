import { redirect } from "next/navigation";
import { exigirEquipo } from "@/lib/admin";
import s from "./admin.module.css";

export default async function Admin() {
  const { rol } = await exigirEquipo();
  if (rol === "admin") redirect("/admin/miembros");
  return (
    <>
      <h1 className={s.titulo}>
        Hola, <span style={{ color: "var(--gold)" }}>equipo</span>
      </h1>
      <p className={s.sub}>Publicar ideas, reportes y lecciones aparece aquí en cuanto esté listo.</p>
    </>
  );
}
