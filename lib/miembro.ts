import { redirect } from "next/navigation";
import { headers } from "next/headers";
import type { User } from "@supabase/supabase-js";
import { supabaseServidor } from "./supabase/server";
import { estadoDeSala, fechaLarga, type EstadoSala } from "./sala";
import { rolDe, type Rol } from "./roles";
import { nombreValido, rutaNombre } from "./nombre";
import { revisarSesion } from "./sesiones";

export type Miembro = { user: User; sala: EstadoSala; rol: Rol | null; nombre: string };

// Carga la sesión, la sala y el rol. Sin sesión manda a entrar; con exigirSala y sin sala activa,
// manda a la pantalla de sin acceso diciendo qué intentó abrir.
export async function miembro(ruta: string, exigirSala: false | "terminal" | "academia" | "ideas" | "comunidad" = false): Promise<Miembro> {
  const supabase = await supabaseServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/acceso?siguiente=${encodeURIComponent(ruta)}`);
  const [sala, rol] = await Promise.all([estadoDeSala(supabase, user), rolDe(supabase)]);
  if (exigirSala && sala.tipo !== "activa") redirect(`/sin-acceso?lugar=${exigirSala}`);
  const nombre = (user.user_metadata?.nombre as string | undefined)?.trim() || "";
  // Sin nombre no se entra: primero lo completa y luego vuelve a donde iba.
  if (!nombreValido(nombre)) redirect(rutaNombre(ruta));
  // Máximo 2 sesiones: si esta ya se cerró desde otro lado, sale; si no hay lugar, elige cuál cerrar.
  const sesion = await revisarSesion(supabase, user.id, (await headers()).get("user-agent"));
  if (sesion === "cerrada") redirect("/sesion-cerrada");
  if (sesion === "limite") redirect(`/cuenta/sesiones?siguiente=${encodeURIComponent(ruta)}`);
  return { user, sala, rol, nombre };
}

export function nombrePlan(sala: EstadoSala): string {
  if (sala.tipo !== "activa") return "Sin plan activo";
  if (sala.plan === "anual") return "Sala · Anual";
  if (sala.plan === "manual") return "Sala · Acceso directo";
  if (sala.plan === "equipo") return "Equipo TFX";
  return "Sala · Mensual";
}

export function estadoPlan(sala: EstadoSala): { corto: string; nota: string } {
  if (sala.tipo === "activa")
    return {
      corto: "activo",
      nota: sala.periodoFin ? `${sala.cancelaAlFinal ? "Termina el" : "Se renueva el"} ${fechaLarga(sala.periodoFin)}` : "",
    };
  if (sala.tipo === "rechazado") return { corto: "pago pendiente", nota: "No pudimos cobrar la renovación" };
  if (sala.tipo === "vencida") return { corto: "vencido", nota: sala.periodoFin ? `Venció el ${fechaLarga(sala.periodoFin)}` : "" };
  return { corto: "sin plan", nota: "" };
}
