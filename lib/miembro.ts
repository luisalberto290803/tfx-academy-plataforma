import { redirect } from "next/navigation";
import { headers } from "next/headers";
import type { User } from "@supabase/supabase-js";
import { supabaseServidor } from "./supabase/server";
import { estadoDeSala, fechaLarga, type EstadoSala } from "./sala";
import { rolDe, type Rol } from "./roles";
import { nombreValido, rutaNombre } from "./nombre";
import { revisarSesion } from "./sesiones";
import { traductor, type Idioma } from "./idioma";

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

export function nombrePlan(sala: EstadoSala, idioma: Idioma = "es"): string {
  const t = traductor(idioma);
  if (sala.tipo !== "activa") return t("Sin plan activo", "No active plan");
  if (sala.plan === "anual") return t("Sala · Anual", "Room · Annual");
  if (sala.plan === "manual") return t("Sala · Acceso directo", "Room · Direct access");
  if (sala.plan === "equipo") return t("Equipo TFX", "TFX team");
  return t("Sala · Mensual", "Room · Monthly");
}

export function estadoPlan(sala: EstadoSala, idioma: Idioma = "es"): { corto: string; nota: string } {
  const t = traductor(idioma);
  if (sala.tipo === "activa")
    return {
      corto: t("activo", "active"),
      nota: sala.periodoFin ? `${sala.cancelaAlFinal ? t("Termina el", "Ends on") : t("Se renueva el", "Renews on")} ${fechaLarga(sala.periodoFin, idioma)}` : "",
    };
  if (sala.tipo === "rechazado") return { corto: t("pago pendiente", "payment due"), nota: t("No pudimos cobrar la renovación", "We couldn't charge your renewal") };
  if (sala.tipo === "vencida") return { corto: t("vencido", "expired"), nota: sala.periodoFin ? `${t("Venció el", "Expired on")} ${fechaLarga(sala.periodoFin, idioma)}` : "" };
  return { corto: t("sin plan", "no plan"), nota: "" };
}
