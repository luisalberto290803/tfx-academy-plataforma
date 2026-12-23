"use client";

import { useState, type FormEvent } from "react";
import { useTextos } from "@/components/Idioma";
import s from "./landing.module.css";

const correoValido = (c: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.trim());

// Formulario de preregistro, en lugar de los precios mientras la sala está cerrada.
export default function Preregistro({ dia, antes }: { dia: string | null; antes: string | null }) {
  const { t } = useTextos();
  const [f, setF] = useState({ nombre: "", correo: "", whatsapp: "", sitio: "" });
  const [intento, setIntento] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [falla, setFalla] = useState(false);
  const [listo, setListo] = useState<null | "ok" | "prueba" | "entra">(null);

  const digitos = f.whatsapp.replace(/\D/g, "").length;
  const ok = { nombre: f.nombre.trim().length > 1, correo: correoValido(f.correo), whatsapp: !f.whatsapp.trim() || digitos >= 10 };

  async function mandar(e: FormEvent) {
    e.preventDefault();
    setIntento(true);
    if (!ok.nombre || !ok.correo || !ok.whatsapp) return;
    setEnviando(true);
    setFalla(false);
    const origen = new URLSearchParams(window.location.search).get("utm_source") ?? "";
    const r = await fetch("/api/preregistro", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, origen }) }).catch(() => null);
    if (r?.status === 409) return window.location.assign("/planes");
    setEnviando(false);
    if (!r?.ok) return setFalla(true);
    const d = await r.json().catch(() => ({}));
    setListo(d.prueba ? "prueba" : d.entra ? "entra" : "ok");
  }

  const campo = (id: "nombre" | "correo" | "whatsapp", etiqueta: React.ReactNode, tipo: string, ac: string, ejemplo: string, error: string) => {
    const mal = intento && !ok[id];
    return (
      <div className={s.campo}>
        <label htmlFor={`pre-${id}`}>{etiqueta}</label>
        <input id={`pre-${id}`} type={tipo} autoComplete={ac} placeholder={ejemplo} value={f[id]} onChange={(e) => setF({ ...f, [id]: e.target.value })} aria-invalid={mal} aria-describedby={mal ? `pre-${id}-e` : undefined} />
        {mal && (
          <span id={`pre-${id}-e`} role="alert" className={s.errorCampo}>
            {error}
          </span>
        )}
      </div>
    );
  };

  if (listo)
    return (
      <div className={s.formaPre} role="status">
        <h3>{t("Ya estás en la lista", "You're on the list")}</h3>
        <p>
          {listo === "entra"
            ? t(`Ya puedes entrar. Te mandamos tu enlace a ${f.correo.trim()}.`, `You can join now. We've sent your link to ${f.correo.trim()}.`)
            : antes
            ? t(`Entras el ${antes}, antes que los demás. Ese día te escribimos a ${f.correo.trim()} con tu enlace.`, `You get in on ${antes}, before everyone else. That day we'll write to ${f.correo.trim()} with your link.`)
            : dia
            ? t(`Te escribimos a ${f.correo.trim()} el ${dia}, cuando abra la sala, con el enlace para entrar.`, `We'll write to ${f.correo.trim()} on ${dia}, when the room opens, with the link to join.`)
            : t(`Te escribimos a ${f.correo.trim()} en cuanto abra la sala, con el enlace para entrar.`, `We'll write to ${f.correo.trim()} as soon as the room opens, with the link to join.`)}
        </p>
        {listo === "prueba" && <p className={s.notaP}>{t("Vista previa: este registro no se guardó ni mandó correo.", "Preview: this registration wasn't saved and no email was sent.")}</p>}
      </div>
    );

  return (
    <form className={s.formaPre} onSubmit={mandar} noValidate>
      {campo("nombre", t("Nombre", "Name"), "text", "name", "", t("Escribe tu nombre.", "Enter your name."))}
      {campo("correo", t("Correo", "Email"), "email", "email", t("tu@correo.com", "you@email.com"), t("Escribe un correo válido.", "Enter a valid email."))}
      {campo("whatsapp", <>WhatsApp <small>{t("(opcional)", "(optional)")}</small></>, "tel", "tel", "+52 998 000 0000", t("Escribe tu número con lada o déjalo vacío.", "Enter your number with its area code, or leave it empty."))}
      <div className={s.trampa} aria-hidden="true">
        <label htmlFor="pre-sitio">{t("Sitio web", "Website")}</label>
        <input id="pre-sitio" tabIndex={-1} autoComplete="off" value={f.sitio} onChange={(e) => setF({ ...f, sitio: e.target.value })} />
      </div>
      {falla && (
        <span role="alert" className={s.errorCampo}>
          {t("No pudimos guardar tu registro. Intenta de nuevo en un momento.", "We couldn't save your registration. Try again in a moment.")}
        </span>
      )}
      <button type="submit" className={s.cta} disabled={enviando}>
        {enviando ? t("Guardando…", "Saving…") : t("Preregistrarme", "Pre-register")}
      </button>
      <p className={s.notaP}>
        {t("Sin pago ni tarjeta. Al registrarte aceptas que te escribamos sobre la apertura y nuestro", "No payment or card needed. By registering you agree to hear from us about the opening and accept our")} <a href="/privacidad">{t("aviso de privacidad", "privacy notice")}</a>.
      </p>
    </form>
  );
}
