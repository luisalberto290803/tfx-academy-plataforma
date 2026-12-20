"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { exigirEquipo } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { invitarACrearCuenta } from "@/lib/correos/invitacion";

const CORREO = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;
const ORIGENES = ["Plataforma anterior", "Transferencia", "Cortesía"];

// La fecha de corte cuenta el día completo en Ciudad de México: el acceso termina a las 23:59 de ese día.
function finDelDia(fecha: string): string | null {
  let m = fecha.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}T23:59:59-06:00`;
  m = fecha.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); // 15/01/2027
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}T23:59:59-06:00`;
  return null;
}

function motivo(origen: string, plan: string): string {
  const o = ORIGENES.includes(origen) ? origen : "Plataforma anterior";
  const p = plan === "anual" ? "Anual" : plan === "mensual" ? "Mensual" : "";
  return p ? `${o} · ${p}` : o;
}

// Da de alta (o renueva) uno o varios miembros con su fecha de corte. Si el correo ya estaba, se actualiza.
export async function agregarMiembros(datos: FormData) {
  await exigirEquipo(true);
  const origen = String(datos.get("origen") ?? "");
  const lineas = [
    ...(datos.get("correo") ? [`${datos.get("correo")}, ${datos.get("fecha")}, ${datos.get("plan") ?? ""}`] : []),
    ...String(datos.get("lote") ?? "").split("\n"),
  ]
    .map((l) => l.trim())
    .filter(Boolean);

  const filas: { email: string; vence: string; motivo: string }[] = [];
  const malas: string[] = [];
  for (const l of lineas) {
    const [correo = "", fecha = "", plan = ""] = l.split(/[,;\t]/).map((x) => x.trim());
    const vence = finDelDia(fecha);
    if (!CORREO.test(correo) || !vence) {
      malas.push(correo || l.slice(0, 40));
      continue;
    }
    filas.push({ email: correo.toLowerCase(), vence, motivo: motivo(origen, plan.toLowerCase()) });
  }
  if (filas.length === 0) redirect(`/admin/miembros?error=${encodeURIComponent(malas.join(" · ") || "vacio")}`);

  const { error } = await supabaseAdmin().from("accesos_manuales").upsert(filas, { onConflict: "email" });
  if (error) redirect("/admin/miembros?error=guardar");
  // A quien todavía no tiene cuenta le llega el correo para crearla (una sola vez por correo).
  let invitados = 0;
  for (const f of filas) if ((await invitarACrearCuenta(f.email, { vence: f.vence }).catch(() => ({ enviado: false }))).enviado) invitados++;
  revalidatePath("/admin/miembros");
  const q = new URLSearchParams({ agregados: String(filas.length), invitados: String(invitados), ...(filas.length === 1 ? { correo: filas[0].email } : {}) });
  if (malas.length) q.set("error", malas.join(" · "));
  redirect(`/admin/miembros?${q}`);
}

// Cambia la fecha de corte de un alta manual, o la corta hoy.
export async function cambiarCorte(datos: FormData) {
  await exigirEquipo(true);
  const email = String(datos.get("email") ?? "").toLowerCase();
  const cortarHoy = datos.get("cortar") === "1";
  const vence = cortarHoy ? new Date().toISOString() : finDelDia(String(datos.get("fecha") ?? ""));
  if (!CORREO.test(email) || !vence) redirect("/admin/miembros?error=fecha");
  const { error } = await supabaseAdmin().from("accesos_manuales").update({ vence }).eq("email", email);
  if (error) redirect("/admin/miembros?error=guardar");
  revalidatePath("/admin/miembros");
  redirect(`/admin/miembros?actualizado=${encodeURIComponent(email)}`);
}

// Vuelve a mandar el correo para crear la cuenta: a uno (correo) o a todos los que tienen acceso y aún no tienen cuenta.
export async function reenviarInvitacion(datos: FormData) {
  await exigirEquipo(true);
  const uno = String(datos.get("email") ?? "").trim().toLowerCase();
  let lista: { email: string; vence: string | null }[] = [];
  if (uno) lista = [{ email: uno, vence: null }];
  else {
    const { miembros } = await import("@/lib/admin-datos");
    lista = (await miembros()).filter((f) => !f.cuenta && (f.estado === "activa" || f.estado === "cancela")).map((f) => ({ email: f.email, vence: f.manual ? f.fecha : null }));
  }
  let enviados = 0;
  for (const f of lista) if ((await invitarACrearCuenta(f.email, { vence: f.vence, repetir: true }).catch(() => ({ enviado: false }))).enviado) enviados++;
  redirect(`/admin/miembros?invitacion=${enviados}`);
}
