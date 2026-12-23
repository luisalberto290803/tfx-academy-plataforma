"use client";

import { useState, type FormEvent } from "react";
import { useTextos } from "@/components/Idioma";
import { supabaseNavegador } from "@/lib/supabase/client";
import { errorClaro } from "@/lib/errores";
import s from "../acceso.module.css";

const claveValida = (c: string) => c.length >= 8 && /\d/.test(c);

export default function NuevaClave() {
  const { t, idioma } = useTextos();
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
      return setError(t("El enlace ya venció. Pide uno nuevo desde “¿La olvidaste?”.", "That link has expired. Request a new one from “Forgot it?”."));
    }
    const { error } = await sb.auth.updateUser({ password: clave });
    setCargando(false);
    if (error) return setError(errorClaro(error.message, idioma));
    window.location.assign("/inicio");
  }

  return (
    <form className={s.caja} onSubmit={guardar} noValidate>
      {error && (
        <div role="alert" className={s.alerta}>
          {error} <a href="/acceso">{t("Regresar a entrar", "Back to sign in")}</a>
        </div>
      )}
      <h2 className={s.titulo}>
        {t("Pon tu contraseña", "Set your")} <span style={{ color: "var(--gold)" }}>{t("nueva", "new password")}</span>
      </h2>
      <div className={s.campo}>
        <label htmlFor="n1" className={s.etiqueta}>
          {t("Contraseña nueva", "New password")}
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
          {t("Mínimo 8 caracteres, con al menos un número.", "At least 8 characters, including a number.")}
        </span>
      </div>
      <div className={s.campo}>
        <label htmlFor="n2" className={s.etiqueta}>
          {t("Escríbela otra vez", "Type it again")}
        </label>
        <input
          id="n2"
          type="password"
          autoComplete="new-password"
          value={repetir}
          onChange={(e) => setRepetir(e.target.value)}
          className={`${s.input} ${intento && clave !== repetir ? s.inputError : ""}`}
        />
        {intento && clave !== repetir && <span role="alert" className={s.errorCampo}>{t("Las dos contraseñas no coinciden.", "The two passwords don't match.")}</span>}
      </div>
      <button type="submit" className={s.boton} disabled={cargando}>
        {cargando ? t("Guardando…", "Saving…") : t("Guardar y entrar", "Save and sign in")}
      </button>
    </form>
  );
}
