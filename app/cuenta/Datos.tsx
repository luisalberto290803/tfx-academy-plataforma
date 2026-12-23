"use client";

import { useState } from "react";
import { useTextos } from "@/components/Idioma";
import type { T } from "@/lib/idioma";
import { supabaseNavegador } from "@/lib/supabase/client";
import s from "./cuenta.module.css";
import { limpiarNombre, nombreValido } from "@/lib/nombre";

type Props = { nombre: string; correo: string; whatsapp: string; avisos: Record<string, boolean> };

const avisosDe = (t: T) => [
  ["ideas", t("Correo con ideas nuevas y datos importantes", "Email with new ideas and important releases")],
  ["vivo", t("Correo cuando empieza una sesión en vivo", "Email when a live session starts")],
  ["comunidad", t("Correo con los avisos del equipo en la comunidad", "Email with the team's notices in the community")],
  ["anuncios", t("Anuncios que manda el equipo por correo", "Announcements the team sends by email")],
];

export default function Datos({ nombre, correo, whatsapp, avisos }: Props) {
  const { t } = useTextos();
  const [f, setF] = useState({ nombre, correo, whatsapp });
  const [av, setAv] = useState<Record<string, boolean>>(avisos);
  const [estado, setEstado] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const [guardando, setGuardando] = useState(false);

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombreValido(f.nombre)) return setEstado({ tipo: "error", texto: t("Escribe tu nombre y tu apellido. Son obligatorios.", "Enter your first and last name. Both are required.") });
    setGuardando(true);
    setEstado(null);
    const supabase = supabaseNavegador();
    const cambios: Parameters<typeof supabase.auth.updateUser>[0] = { data: { nombre: limpiarNombre(f.nombre), whatsapp: f.whatsapp.trim() } };
    const nuevoCorreo = f.correo.trim().toLowerCase() !== correo.toLowerCase();
    if (nuevoCorreo) cambios.email = f.correo.trim();
    const { error } = await supabase.auth.updateUser(cambios);
    setGuardando(false);
    if (error) setEstado({ tipo: "error", texto: t("No se pudo guardar. Revisa el correo e intenta de nuevo.", "We couldn't save that. Check the email and try again.") });
    else setEstado({ tipo: "ok", texto: nuevoCorreo ? t("Listo. Te mandamos un enlace a tu correo nuevo para confirmarlo.", "Done. We sent a link to your new email to confirm it.") : t("Cambios guardados.", "Changes saved.") });
  };

  const cambiarAviso = async (clave: string) => {
    const nuevo = { ...av, [clave]: !av[clave] };
    setAv(nuevo);
    const { error } = await supabaseNavegador().auth.updateUser({ data: { avisos: nuevo } });
    if (error) setAv(av);
  };

  return (
    <>
      <form className={s.caja} onSubmit={guardar}>
        <h2>{t("Tus datos", "Your details")}</h2>
        <div className={s.campos}>
          <div className={s.campo}>
            <label htmlFor="nom">{t("Nombre", "Name")}</label>
            <input id="nom" type="text" autoComplete="name" value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} />
          </div>
          <div className={s.campo}>
            <label htmlFor="mail">{t("Correo", "Email")}</label>
            <input id="mail" type="email" autoComplete="email" required value={f.correo} onChange={(e) => setF({ ...f, correo: e.target.value })} />
          </div>
          <div className={s.campo}>
            <label htmlFor="wa">
              WhatsApp <small>{t("Solo para que el equipo te pueda contactar. Los avisos llegan por correo.", "Only so the team can contact you. Notices arrive by email.")}</small>
            </label>
            <input id="wa" type="tel" autoComplete="tel" placeholder="+52 998 000 0000" value={f.whatsapp} onChange={(e) => setF({ ...f, whatsapp: e.target.value })} />
          </div>
        </div>
        <div className={s.botones}>
          <button type="submit" className={s.boton} disabled={guardando}>
            {guardando ? t("Guardando…", "Saving…") : t("Guardar cambios", "Save changes")}
          </button>
          <a className={s.boton2} href="/acceso/nueva">
            {t("Cambiar contraseña", "Change password")}
          </a>
        </div>
        {estado && (
          <span className={estado.tipo === "ok" ? s.estado : s.error} role="status">
            {estado.texto}
          </span>
        )}
      </form>

      <section className={s.caja}>
        <h2>{t("Avisos", "Notices")}</h2>
        {avisosDe(t).map(([clave, texto]) => (
          <button key={clave} type="button" role="switch" aria-checked={Boolean(av[clave])} className={s.switch} onClick={() => cambiarAviso(clave)}>
            {texto}
            <span className={s.pista} aria-hidden="true">
              <i />
            </span>
          </button>
        ))}
      </section>
    </>
  );
}
