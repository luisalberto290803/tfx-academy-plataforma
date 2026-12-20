"use client";

import { useState, type FormEvent } from "react";
import { supabaseNavegador } from "@/lib/supabase/client";
import { supabaseListo } from "@/lib/supabase/config";
import { errorEnEspanol } from "@/lib/errores";
import { limpiarNombre, nombreValido } from "@/lib/nombre";
import s from "./acceso.module.css";

type Modo = "entrar" | "crear" | "recuperar" | "enviado";
type Envio = "enlace" | "recuperar" | "confirmar";

const correoValido = (c: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.trim());
const claveValida = (c: string) => c.length >= 8 && /\d/.test(c);

export default function Formulario({
  siguiente,
  errorInicial,
  modoInicial,
  correoInicial = "",
}: {
  siguiente: string;
  errorInicial: string;
  modoInicial: Modo;
  correoInicial?: string;
}) {
  const [modo, setModo] = useState<Modo>(modoInicial);
  const [envio, setEnvio] = useState<Envio>("enlace");
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState(correoInicial);
  const [clave, setClave] = useState("");
  const [intento, setIntento] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(errorInicial);
  const [reenviado, setReenviado] = useState(false);

  const origen = typeof window !== "undefined" ? window.location.origin : "";
  const vuelta = (next: string) => `${origen}/auth/confirm?next=${encodeURIComponent(next)}`;

  function cambiar(m: Modo) {
    setModo(m);
    setIntento(false);
    setError("");
    setReenviado(false);
  }

  async function entrar(e: FormEvent) {
    e.preventDefault();
    setIntento(true);
    if (!correoValido(correo) || !clave) return;
    setCargando(true);
    setError("");
    const { error } = await supabaseNavegador().auth.signInWithPassword({ email: correo.trim(), password: clave });
    setCargando(false);
    if (error) return setError(errorEnEspanol(error.message));
    window.location.assign(siguiente);
  }

  async function mandarEnlace() {
    setIntento(true);
    if (!correoValido(correo)) return;
    setCargando(true);
    setError("");
    const { error } = await supabaseNavegador().auth.signInWithOtp({
      email: correo.trim(),
      options: { shouldCreateUser: false, emailRedirectTo: vuelta(siguiente) },
    });
    setCargando(false);
    if (error) {
      // El enlace solo sirve con cuenta: si el correo aún no tiene, se le lleva a crearla con el mismo correo.
      const m = error.message.toLowerCase();
      if (m.includes("signups not allowed") || m.includes("signup is disabled") || m.includes("user not found")) {
        setModo("crear");
        setIntento(false);
        return setError("Ese correo todavía no tiene cuenta. Créala aquí con el mismo correo con el que pagaste o te dieron de alta.");
      }
      return setError(errorEnEspanol(error.message));
    }
    setEnvio("enlace");
    setModo("enviado");
  }

  async function crear(e: FormEvent) {
    e.preventDefault();
    setIntento(true);
    if (!nombreValido(nombre) || !correoValido(correo) || !claveValida(clave)) return;
    setCargando(true);
    setError("");
    const { data, error } = await supabaseNavegador().auth.signUp({
      email: correo.trim(),
      password: clave,
      options: { data: { nombre: limpiarNombre(nombre) }, emailRedirectTo: vuelta("/inicio") },
    });
    setCargando(false);
    if (error) return setError(errorEnEspanol(error.message));
    if (data.session) return window.location.assign("/inicio");
    setEnvio("confirmar");
    setModo("enviado");
  }

  async function recuperar(e: FormEvent) {
    e.preventDefault();
    setIntento(true);
    if (!correoValido(correo)) return;
    setCargando(true);
    setError("");
    const { error } = await supabaseNavegador().auth.resetPasswordForEmail(correo.trim(), {
      redirectTo: vuelta("/acceso/nueva"),
    });
    setCargando(false);
    if (error) return setError(errorEnEspanol(error.message));
    setEnvio("recuperar");
    setModo("enviado");
  }

  async function reenviar() {
    setCargando(true);
    const sb = supabaseNavegador().auth;
    const r =
      envio === "recuperar"
        ? await sb.resetPasswordForEmail(correo.trim(), { redirectTo: vuelta("/acceso/nueva") })
        : envio === "confirmar"
          ? await sb.resend({ type: "signup", email: correo.trim(), options: { emailRedirectTo: vuelta("/inicio") } })
          : await sb.signInWithOtp({ email: correo.trim(), options: { shouldCreateUser: false, emailRedirectTo: vuelta(siguiente) } });
    setCargando(false);
    if (r.error) return setError(errorEnEspanol(r.error.message));
    setReenviado(true);
  }

  const errCorreo = intento && !correoValido(correo);
  const campoCorreo = (
    <div className={s.campo}>
      <label htmlFor="correo" className={s.etiqueta}>
        Correo
      </label>
      <input
        id="correo"
        type="email"
        autoComplete="email"
        placeholder="tu@correo.com"
        value={correo}
        onChange={(e) => setCorreo(e.target.value)}
        className={`${s.input} ${errCorreo ? s.inputError : ""}`}
        aria-invalid={errCorreo}
      />
      {errCorreo && <span role="alert" className={s.errorCampo}>Escribe un correo válido.</span>}
    </div>
  );

  if (!supabaseListo) {
    return (
      <div className={s.caja}>
        <h2 className={s.titulo}>Acceso en preparación</h2>
        <p className={s.sub}>Estamos conectando las cuentas. Mientras tanto, entra a la sala actual.</p>
        <a className="btn" href="https://tfxmacrotrading.com" style={{ alignSelf: "flex-start" }}>
          Ir a la sala actual
        </a>
      </div>
    );
  }

  return (
    <div className={s.caja}>
      {error && (
        <div role="alert" className={s.alerta}>
          {error}
        </div>
      )}

      {modo === "entrar" && (
        <form onSubmit={entrar} noValidate style={{ display: "contents" }}>
          <h2 className={s.titulo}>
            Entra a tu <span style={{ color: "var(--gold)" }}>sala</span>
          </h2>
          <p className={s.sub}>Con el correo con el que pagaste.</p>
          {campoCorreo}
          <div className={s.campo}>
            <span className={s.etiqueta}>
              <label htmlFor="clave">Contraseña</label>
              <button type="button" className={s.enlace} onClick={() => cambiar("recuperar")}>
                ¿La olvidaste?
              </button>
            </span>
            <input
              id="clave"
              type="password"
              autoComplete="current-password"
              value={clave}
              onChange={(e) => setClave(e.target.value)}
              className={`${s.input} ${intento && !clave ? s.inputError : ""}`}
            />
            {intento && !clave && <span role="alert" className={s.errorCampo}>Escribe tu contraseña.</span>}
          </div>
          <button type="submit" className={s.boton} disabled={cargando}>
            {cargando ? "Entrando…" : "Entrar"}
          </button>
          <button type="button" className={s.secundario} onClick={mandarEnlace} disabled={cargando}>
            Mejor mándame un enlace al correo
          </button>
          <div className={s.pie}>
            <span>
              ¿Todavía no estás en la sala? <a href="/planes">Ver planes</a>
            </span>
            <span>
              ¿Pagaste y aún no tienes cuenta?{" "}
              <button type="button" className={s.enlace} onClick={() => cambiar("crear")}>
                Crea tu cuenta
              </button>
            </span>
          </div>
        </form>
      )}

      {modo === "crear" && (
        <form onSubmit={crear} noValidate style={{ display: "contents" }}>
          <h2 className={s.titulo}>
            Crea tu <span style={{ color: "var(--gold)" }}>cuenta</span>
          </h2>
          <p className={s.sub}>
            Usa el mismo correo con el que pagaste. ¿Aún no pagas? <a href="/planes">Elige tu plan</a>.
          </p>
          <div className={s.campo}>
            <label htmlFor="nombre" className={s.etiqueta}>
              Nombre y apellido
            </label>
            <input
              id="nombre"
              autoComplete="name"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className={`${s.input} ${intento && !nombreValido(nombre) ? s.inputError : ""}`}
            />
            {intento && !nombreValido(nombre) && <span role="alert" className={s.errorCampo}>Escribe tu nombre y tu apellido.</span>}
          </div>
          {campoCorreo}
          <div className={s.campo}>
            <label htmlFor="clave-nueva" className={s.etiqueta}>
              Contraseña
            </label>
            <input
              id="clave-nueva"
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
          <button type="submit" className={s.boton} disabled={cargando}>
            {cargando ? "Creando tu cuenta…" : "Crear cuenta y empezar"}
          </button>
          <button type="button" className={s.enlace} onClick={() => cambiar("entrar")}>
            Ya tengo cuenta, quiero entrar
          </button>
        </form>
      )}

      {modo === "recuperar" && (
        <form onSubmit={recuperar} noValidate style={{ display: "contents" }}>
          <h2 className={s.titulo}>
            Recupera tu <span style={{ color: "var(--gold)" }}>acceso</span>
          </h2>
          <p className={s.sub}>Te mandamos un enlace para poner una contraseña nueva.</p>
          {campoCorreo}
          <button type="submit" className={s.boton} disabled={cargando}>
            {cargando ? "Mandando…" : "Mandar enlace"}
          </button>
          <button type="button" className={s.enlace} onClick={() => cambiar("entrar")}>
            Regresar a entrar
          </button>
        </form>
      )}

      {modo === "enviado" && (
        <>
          <h2 className={s.titulo}>
            Revisa tu <span style={{ color: "var(--gold)" }}>correo</span>
          </h2>
          <p className={s.sub}>
            {envio === "confirmar"
              ? `Mandamos un enlace a ${correo.trim()} para confirmar tu cuenta. Ábrelo y entras directo.`
              : envio === "recuperar"
                ? `Mandamos a ${correo.trim()} un enlace para crear una contraseña nueva.`
                : `Mandamos a ${correo.trim()} un enlace para entrar sin contraseña.`}{" "}
            Si no llega en unos minutos, revisa spam o promociones.
          </p>
          {reenviado ? (
            <div role="status" className={s.aviso}>
              Listo, te lo volvimos a mandar.
            </div>
          ) : (
            <button type="button" className={s.secundario} onClick={reenviar} disabled={cargando}>
              {cargando ? "Mandando…" : "Mandarlo otra vez"}
            </button>
          )}
          <button type="button" className={s.enlace} onClick={() => cambiar("entrar")}>
            Regresar
          </button>
        </>
      )}

      <p className={s.legal}>
        Al entrar aceptas los términos y el aviso de privacidad de TFX Academy.
      </p>
    </div>
  );
}
