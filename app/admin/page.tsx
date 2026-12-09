import { redirect } from "next/navigation";
import { exigirEquipo } from "@/lib/admin";

export default async function Admin() {
  const { rol } = await exigirEquipo();
  redirect(rol === "admin" ? "/admin/resumen" : "/admin/publicar");
}
