"use client";

import { useState, type FormEvent } from "react";
import { useTextos } from "@/components/Idioma";
import { supabaseNavegador } from "@/lib/supabase/client";
import { supabaseListo } from "@/lib/supabase/config";
import { COOKIE_IDIOMA } from "@/lib/idioma";
import { errorClaro } from "@/lib/errores";
import { limpiarNombre, nombreValido } from "@/lib/nombre";
import s from "./acceso.module.css";

type Modo = "entrar" | "crear" | "recuperar" | "enviado";
type Envio = "recuperar" | "confirmar";

const correoValido = (c: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.trim());
const claveValida = (c: string) => c.length >= 8 && /\d/.test(c);

export default function Formulario({
  siguiente,
  errorInicial,
  modoInicial,
  correoInicial = "",
  preregistro,
}: {
  siguiente: string;
  errorInicial: string;
  modoInicial: Modo;
  correoInicial?: string;
  preregistro: boolean;
}) {
  const { t, idioma } = useTextos();
  const [modo, setModo] = useState<Modo>(modoInicial);
  const [envio, setEnvio] = useState<Envio>("confirmar");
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
    const auth = supabaseNavegador().auth;
    const { data, error } = await auth.signInWithPassword({ email: correo.trim(), password: clave });
    if (error) {
      setCargando(false);
      return setError(errorClaro(error.message, idioma));
    }
    // Si eligió idioma antes de entrar, su cuenta lo recuerda. Si no eligió, el proxy aplica el de la cuenta.
    const eligio = document.cookie.split("; ").some((c) => c.startsWith(`${COOKIE_IDIOMA}=`));
    if (eligio && data.user?.user_metadata?.idioma !== idioma) await auth.updateUser({ data: { idioma } });
    setCargando(false);
    window.location.assign(siguiente);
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
      options: { data: { nombre: limpiarNombre(nombre), idioma }, emailRedirectTo: vuelta("/inicio") },
    });
    setCargando(false);
    if (error) return setError(errorClaro(error.message, idioma));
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
    if (error) return setError(errorClaro(error.message, idioma));
    setEnvio("recuperar");
    setModo("enviado");
  }

  async function reenviar() {
    setCargando(true);
    const sb = supabaseNavegador().auth;
    const r =
      envio === "recuperar"
        ? await sb.resetPasswordForEmail(correo.trim(), { redirectTo: vuelta("/acceso/nueva") })
        : await sb.resend({ type: "signup", email: correo.trim(), options: { emailRedirectTo: vuelta("/inicio") } });
    setCargando(false);
    if (r.error) return setError(errorClaro(r.error.message, idioma));
    setReenviado(true);
  }

  const errCorreo = intento && !correoValido(correo);
  const campoCorreo = (
    <div className={s.campo}>
      <label htmlFor={t("correo", "email")} className={s.etiqueta}>
        {t("Correo", "Email")}
      </label>
      <input
        id={t("correo", "email")}
        type="email"
        autoComplete="email"
        placeholder={t("tu@correo.com", "you@email.com")}
        value={correo}
        onChange={(e) => setCorreo(e.target.value)}
        className={`${s.input} ${errCorreo ? s.inputError : ""}`}
        aria-invalid={errCorreo}
      />
      {errCorreo && <span role="alert" className={s.errorCampo}>{t("Escribe un correo válido.", "Enter a valid email.")}</span>}
    </div>
  );

  if (!supabaseListo) {
    return (
      <div className={s.caja}>
        <h2 className={s.titulo}>{t("Acceso en preparación", "Access is being set up")}</h2>
        <p className={s.sub}>{t("Estamos conectando las cuentas. Mientras tanto, entra a la sala actual.", "We're connecting the accounts. In the meantime, use the current room.")}</p>
        <a className="btn" href="https://tfxmacrotrading.com" style={{ alignSelf: "flex-start" }}>
          {t("Ir a la sala actual", "Go to the current room")}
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
            {t("Entra a tu", "Enter your")} <span style={{ color: "var(--gold)" }}>{t("sala", "room")}</span>
          </h2>
          <p className={s.sub}>{t("Con el correo con el que pagaste.", "Use the email you paid with.")}</p>
          {campoCorreo}
          <div className={s.campo}>
            <span className={s.etiqueta}>
              <label htmlFor="clave">{t("Contraseña", "Password")}</label>
              <button type="button" className={s.enlace} onClick={() => cambiar("recuperar")}>
                {t("¿La olvidaste?", "Forgot it?")}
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
            {intento && !clave && <span role="alert" className={s.errorCampo}>{t("Escribe tu contraseña.", "Enter your password.")}</span>}
          </div>
          <button type="submit" className={s.boton} disabled={cargando}>
            {cargando ? t("Entrando…", "Signing in…") : t("Entrar", "Sign in")}
          </button>
          <div className={s.pie}>
            <span>
              {t("¿Todavía no estás en la sala?", "Not in the room yet?")} {preregistro ? <a href="/#preregistro">{t("Preregístrate", "Pre-register")}</a> : <a href="/planes">{t("Ver planes", "See plans")}</a>}
            </span>
            <span>
              {t("¿Pagaste y aún no tienes cuenta?", "Paid but don't have an account yet?")}{" "}
              <button type="button" className={s.enlace} onClick={() => cambiar("crear")}>
                {t("Crea tu cuenta", "Create your account")}
              </button>
            </span>
          </div>
        </form>
      )}

      {modo === "crear" && (
        <form onSubmit={crear} noValidate style={{ display: "contents" }}>
          <h2 className={s.titulo}>
            {t("Crea tu", "Create your")} <span style={{ color: "var(--gold)" }}>{t("cuenta", "account")}</span>
          </h2>
          <p className={s.sub}>
            {preregistro ? t("Usa el mismo correo con el que pagaste. ¿Aún no eres miembro?", "Use the same email you paid with. Not a member yet?") : t("Usa el mismo correo con el que pagaste. ¿Aún no pagas?", "Use the same email you paid with. Haven't paid yet?")}{" "}
            {preregistro ? <a href="/#preregistro">{t("Preregístrate", "Pre-register")}</a> : <a href="/planes">{t("Elige tu plan", "Choose your plan")}</a>}.
          </p>
          <div className={s.campo}>
            <label htmlFor="nombre" className={s.etiqueta}>
              {t("Nombre y apellido", "First and last name")}
            </label>
            <input
              id="nombre"
              autoComplete="name"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className={`${s.input} ${intento && !nombreValido(nombre) ? s.inputError : ""}`}
            />
            {intento && !nombreValido(nombre) && <span role="alert" className={s.errorCampo}>{t("Escribe tu nombre y tu apellido.", "Enter your first and last name.")}</span>}
          </div>
          {campoCorreo}
          <div className={s.campo}>
            <label htmlFor="clave-nueva" className={s.etiqueta}>
              {t("Contraseña", "Password")}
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
              {t("Mínimo 8 caracteres, con al menos un número.", "At least 8 characters, including a number.")}
            </span>
          </div>
          <button type="submit" className={s.boton} disabled={cargando}>
            {cargando ? t("Creando tu cuenta…", "Creating your account…") : t("Crear cuenta y empezar", "Create account and start")}
          </button>
          <button type="button" className={s.enlace} onClick={() => cambiar("entrar")}>
            {t("Ya tengo cuenta, quiero entrar", "I already have an account, sign me in")}
          </button>
        </form>
      )}

      {modo === "recuperar" && (
        <form onSubmit={recuperar} noValidate style={{ display: "contents" }}>
          <h2 className={s.titulo}>
            {t("Recupera tu", "Recover your")} <span style={{ color: "var(--gold)" }}>{t("acceso", "access")}</span>
          </h2>
          <p className={s.sub}>{t("Te mandamos un enlace para poner una contraseña nueva.", "We'll send you a link to set a new password.")}</p>
          {campoCorreo}
          <button type="submit" className={s.boton} disabled={cargando}>
            {cargando ? t("Mandando…", "Sending…") : t("Mandar enlace", "Send link")}
          </button>
          <button type="button" className={s.enlace} onClick={() => cambiar("entrar")}>
            {t("Regresar a entrar", "Back to sign in")}
          </button>
        </form>
      )}

      {modo === "enviado" && (
        <>
          <h2 className={s.titulo}>
            {t("Revisa tu", "Check your")} <span style={{ color: "var(--gold)" }}>{t("correo", "email")}</span>
          </h2>
          <p className={s.sub}>
            {envio === "confirmar"
              ? t(`Mandamos un enlace a ${correo.trim()} para confirmar tu cuenta. Ábrelo y entras directo.`, `We sent a link to ${correo.trim()} to confirm your account. Open it and you're in.`)
              : t(`Mandamos a ${correo.trim()} un enlace para crear una contraseña nueva.`, `We sent ${correo.trim()} a link to create a new password.`)}{" "}
            {t("Si no llega en unos minutos, revisa spam o promociones.", "If it doesn't arrive in a few minutes, check your spam or promotions folder.")}
          </p>
          {reenviado ? (
            <div role="status" className={s.aviso}>
              {t("Listo, te lo volvimos a mandar.", "Done, we've sent it again.")}
            </div>
          ) : (
            <button type="button" className={s.secundario} onClick={reenviar} disabled={cargando}>
              {cargando ? t("Mandando…", "Sending…") : t("Mandarlo otra vez", "Send it again")}
            </button>
          )}
          <button type="button" className={s.enlace} onClick={() => cambiar("entrar")}>
            {t("Regresar", "Back")}
          </button>
        </>
      )}

      <p className={s.legal}>
        {t("Al entrar aceptas los términos y el aviso de privacidad de TFX Academy.", "By signing in you accept TFX Academy's terms and privacy notice.")}
      </p>
    </div>
  );
}
