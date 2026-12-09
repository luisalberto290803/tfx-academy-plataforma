"use client";

import { useState, type FormEvent } from "react";
import { supabaseNavegador } from "@/lib/supabase/client";
import { errorEnEspanol } from "@/lib/errores";
import s from "../acceso.module.css";

const claveValida = (c: string) => c.length >= 8 && /\d/.test(c);

export default function NuevaClave() {
  const [clave, setClave] = useState("");
  const [repetir, setRepetir] = useState("");
  const [intento, setIntento] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setIntento(true);
    if (!claveValida(clave) || clave !== repetir) return;
    setCargando(true);
    setError("");
    const sb = supabaseNavegador();
    const { data } = await sb.auth.getUser();
    if (!data.user) {
      setCargando(false);
      return setError("El enlace ya venció. Pide uno nuevo desde “¿La olvidaste?”.");
    }
    const { error } = await sb.auth.updateUser({ password: clave });
    setCargando(false);
    if (error) return setError(errorEnEspanol(error.message));
    window.location.assign("/inicio");
  }

  return (
    <form className={s.caja} onSubmit={guardar} noValidate>
      {error && (
        <div role="alert" className={s.alerta}>
          {error} <a href="/acceso">Regresar a entrar</a>
        </div>
      )}
      <h2 className={s.titulo}>
        Pon tu contraseña <span style={{ color: "var(--gold)" }}>nueva</span>
      </h2>
      <div className={s.campo}>
        <label htmlFor="n1" className={s.etiqueta}>
          Contraseña nueva
        </label>
        <input
          id="n1"
          type="password"
          autoComplete="new-password"
          value={clave}
          onChange={(e) => setClave(e.target.value)}
          className={`${s.input} ${intento && !claveValida(clave) ? s.inputError : ""}`}
        />
        <span className={intento && !claveValida(clave) ? s.errorCampo : s.ayuda}>
          Mínimo 8 caracteres, con al menos un número.
        </span>
      </div>
      <div className={s.campo}>
        <label htmlFor="n2" className={s.etiqueta}>
          Escríbela otra vez
        </label>
        <input
          id="n2"
          type="password"
          autoComplete="new-password"
          value={repetir}
          onChange={(e) => setRepetir(e.target.value)}
          className={`${s.input} ${intento && clave !== repetir ? s.inputError : ""}`}
        />
        {intento && clave !== repetir && <span role="alert" className={s.errorCampo}>Las dos contraseñas no coinciden.</span>}
      </div>
      <button type="submit" className={s.boton} disabled={cargando}>
        {cargando ? "Guardando…" : "Guardar y entrar"}
      </button>
    </form>
  );
}
