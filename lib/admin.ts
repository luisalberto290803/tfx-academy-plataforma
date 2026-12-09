import { redirect } from "next/navigation";
import { supabaseServidor } from "./supabase/server";
import { rolDe, type Rol } from "./roles";

// Revisa en el servidor que quien abre el panel sea del equipo (y, si se pide, administrador).
// Ocultar un enlace no protege nada: cada página del panel llama a esto.
export async function exigirEquipo(soloAdmin = false): Promise<{ email: string; rol: Rol }> {
  const supabase = await supabaseServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/acceso?siguiente=/admin");
  const rol = await rolDe(supabase);
  if (!rol || (soloAdmin && rol !== "admin")) redirect(rol ? "/admin" : "/inicio");
  return { email: user.email ?? "", rol };
}
