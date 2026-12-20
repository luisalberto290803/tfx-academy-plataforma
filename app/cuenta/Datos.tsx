"use client";

import { useState } from "react";
import { supabaseNavegador } from "@/lib/supabase/client";
import s from "./cuenta.module.css";
import { limpiarNombre, nombreValido } from "@/lib/nombre";

type Props = { nombre: string; correo: string; whatsapp: string; avisos: Record<string, boolean> };

const AVISOS = [
  ["ideas", "Correo con ideas nuevas y datos importantes"],
  ["vivo", "Correo cuando empieza una sesión en vivo"],
  ["comunidad", "Correo con los avisos del equipo en la comunidad"],
  ["anuncios", "Anuncios que manda el equipo por correo"],
] as const;

export default function Datos({ nombre, correo, whatsapp, avisos }: Props) {
  const [f, setF] = useState({ nombre, correo, whatsapp });
  const [av, setAv] = useState<Record<string, boolean>>(avisos);
  const [estado, setEstado] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const [guardando, setGuardando] = useState(false);

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombreValido(f.nombre)) return setEstado({ tipo: "error", texto: "Escribe tu nombre y tu apellido. Son obligatorios." });
    setGuardando(true);
    setEstado(null);
    const supabase = supabaseNavegador();
    const cambios: Parameters<typeof supabase.auth.updateUser>[0] = { data: { nombre: limpiarNombre(f.nombre), whatsapp: f.whatsapp.trim() } };
    const nuevoCorreo = f.correo.trim().toLowerCase() !== correo.toLowerCase();
    if (nuevoCorreo) cambios.email = f.correo.trim();
    const { error } = await supabase.auth.updateUser(cambios);
    setGuardando(false);
    if (error) setEstado({ tipo: "error", texto: "No se pudo guardar. Revisa el correo e intenta de nuevo." });
    else setEstado({ tipo: "ok", texto: nuevoCorreo ? "Listo. Te mandamos un enlace a tu correo nuevo para confirmarlo." : "Cambios guardados." });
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
        <h2>Tus datos</h2>
        <div className={s.campos}>
          <div className={s.campo}>
            <label htmlFor="nom">Nombre</label>
            <input id="nom" type="text" autoComplete="name" value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} />
          </div>
          <div className={s.campo}>
            <label htmlFor="mail">Correo</label>
            <input id="mail" type="email" autoComplete="email" required value={f.correo} onChange={(e) => setF({ ...f, correo: e.target.value })} />
          </div>
          <div className={s.campo}>
            <label htmlFor="wa">
              WhatsApp <small>Solo para que el equipo te pueda contactar. Los avisos llegan por correo.</small>
            </label>
            <input id="wa" type="tel" autoComplete="tel" placeholder="+52 998 000 0000" value={f.whatsapp} onChange={(e) => setF({ ...f, whatsapp: e.target.value })} />
          </div>
        </div>
        <div className={s.botones}>
          <button type="submit" className={s.boton} disabled={guardando}>
            {guardando ? "Guardando…" : "Guardar cambios"}
          </button>
          <a className={s.boton2} href="/acceso/nueva">
            Cambiar contraseña
          </a>
        </div>
        {estado && (
          <span className={estado.tipo === "ok" ? s.estado : s.error} role="status">
            {estado.texto}
          </span>
        )}
      </form>

      <section className={s.caja}>
        <h2>Avisos</h2>
        {AVISOS.map(([clave, texto]) => (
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
