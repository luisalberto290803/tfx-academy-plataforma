"use client";

import { useState } from "react";
import { useTextos } from "@/components/Idioma";
import s from "./mentoria.module.css";

type Dia = { fecha: string; dia: string; num: number; mes: string };
// Se guarda siempre el valor en español (es el que valida la API y lee el equipo); en inglés solo cambia lo que se ve.
const CUENTAS = [["Solo demo", "Demo only"], ["Cuenta propia", "My own account"], ["Prueba de fondeo en curso", "Prop firm challenge in progress"], ["Cuenta fondeada", "Funded account"]];
const HORAS = ["10:00", "11:00", "12:30", "16:00", "17:00", "18:30"];

export default function Aplicacion({ dias }: { dias: Dia[] }) {
  const { t } = useTextos();
  const PASOS = t(["Tú", "Tu trading", "Horario", "Listo"], ["You", "Your trading", "Schedule", "Done"]);
  const [paso, setPaso] = useState(0);
  const [intento, setIntento] = useState(false);
  const [f, setF] = useState({ nombre: "", correo: "", whatsapp: "", cuenta: "", meta: "", freno: "", sitio: "" });
  const [dia, setDia] = useState<number | null>(null);
  const [hora, setHora] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [falla, setFalla] = useState("");

  const ok = {
    nombre: f.nombre.trim().length > 1,
    correo: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.correo.trim()),
    whatsapp: f.whatsapp.replace(/\D/g, "").length >= 10,
    cuenta: Boolean(f.cuenta),
    meta: f.meta.trim().length > 5,
    agenda: dia !== null && Boolean(hora),
  };
  const err = (k: keyof typeof ok) => intento && !ok[k];
  const valido = [ok.nombre && ok.correo && ok.whatsapp, ok.cuenta && ok.meta, ok.agenda][paso];
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  const siguiente = async () => {
    if (!valido) return setIntento(true);
    setIntento(false);
    if (paso < 2) return setPaso(paso + 1);
    setEnviando(true);
    setFalla("");
    const preferencia = `${dias[dia!].fecha}T${hora}:00-06:00`;
    const r = await fetch("/api/mentoria", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, preferencia }) }).catch(() => null);
    setEnviando(false);
    if (!r || !r.ok) return setFalla(t("No pudimos enviar tu aplicación. Intenta de nuevo en un momento.", "We couldn't send your application. Try again in a moment."));
    setPaso(3);
  };

  const campo = (id: keyof typeof f, label: string, type: string, ac: string, ph: string, msg: string) => (
    <div className={s.campo}>
      <label htmlFor={id}>{label}</label>
      <input id={id} type={type} autoComplete={ac} placeholder={ph} value={f[id]} onChange={set(id)} aria-invalid={err(id as keyof typeof ok)} />
      {err(id as keyof typeof ok) && <span className={s.error} role="alert">{msg}</span>}
    </div>
  );

  return (
    <section className={s.caja} aria-live="polite">
      <ol className={s.pasos} aria-label={t("Pasos de la aplicación", "Application steps")}>
        {PASOS.map((p, i) => (
          <li key={p} className={i === paso ? s.actual : i < paso ? s.hecho : ""} aria-current={i === paso ? "step" : undefined}>
            {p}
          </li>
        ))}
      </ol>

      {paso === 0 && (
        <>
          <h2>{t("Cuéntanos de ti", "Tell us about you")}</h2>
          {campo("nombre", t("Nombre", "Name"), "text", "name", "", t("Escribe tu nombre.", "Enter your name."))}
          {campo("correo", t("Correo", "Email"), "email", "email", t("tu@correo.com", "you@email.com"), t("Escribe un correo válido.", "Enter a valid email."))}
          {campo("whatsapp", "WhatsApp", "tel", "tel", "+52 998 000 0000", t("Escribe tu número con lada.", "Enter your number with its area code."))}
          <div className={s.trampa} aria-hidden="true">
            <label htmlFor="sitio">{t("Sitio web", "Website")}</label>
            <input id="sitio" tabIndex={-1} autoComplete="off" value={f.sitio} onChange={set("sitio")} />
          </div>
        </>
      )}

      {paso === 1 && (
        <>
          <h2>{t("Tu trading hoy", "Your trading today")}</h2>
          <div className={s.campo}>
            <span>{t("¿En qué cuenta operas?", "What kind of account do you trade?")}</span>
            <div className={s.opciones} role="group" aria-label={t("Cuenta", "Account")}>
              {CUENTAS.map(([c, en]) => (
                <button key={c} type="button" aria-pressed={f.cuenta === c} onClick={() => setF({ ...f, cuenta: c })}>
                  {t(c, en)}
                </button>
              ))}
            </div>
            {err("cuenta") && <span className={s.error} role="alert">{t("Elige una opción.", "Choose an option.")}</span>}
          </div>
          <div className={s.campo}>
            <label htmlFor="meta">{t("¿Qué quieres lograr en estos tres meses?", "What do you want to achieve in these three months?")}</label>
            <textarea id="meta" rows={3} value={f.meta} onChange={set("meta")} placeholder={t("Pasar la fase 1 de una prueba de fondeo con un plan que pueda repetir", "Pass phase 1 of a prop firm challenge with a plan I can repeat")} aria-invalid={err("meta")} />
            {err("meta") && <span className={s.error} role="alert">{t("Cuéntanos un poco más.", "Tell us a bit more.")}</span>}
          </div>
          <div className={s.campo}>
            <label htmlFor="freno">
              {t("¿Qué te está frenando hoy?", "What's holding you back today?")} <span className={s.opcional}>{t("(opcional)", "(optional)")}</span>
            </label>
            <textarea id="freno" rows={2} value={f.freno} onChange={set("freno")} />
          </div>
        </>
      )}

      {paso === 2 && (
        <>
          <h2>{t("¿Cuándo te queda la llamada?", "When works for the call?")}</h2>
          <p className={s.ayuda}>{t("30 minutos por videollamada, horario de Ciudad de México. Elige el que mejor te acomode y te confirmamos por WhatsApp.", "30 minutes by video call, Mexico City time. Pick what suits you best and we'll confirm on WhatsApp.")}</p>
          <div className={s.dias} role="group" aria-label={t("Día", "Day")}>
            {dias.map((d, i) => (
              <button key={d.fecha} type="button" aria-pressed={dia === i} onClick={() => setDia(i)} aria-label={t(`${d.dia} ${d.num} de ${d.mes}`, `${d.dia}, ${d.mes} ${d.num}`)}>
                <span>{d.dia}</span>
                <span>{d.num}</span>
              </button>
            ))}
          </div>
          <div className={s.horas} role="group" aria-label={t("Hora", "Time")}>
            {HORAS.map((h) => (
              <button key={h} type="button" aria-pressed={hora === h} onClick={() => setHora(h)}>
                {h}
              </button>
            ))}
          </div>
          {err("agenda") && <span className={s.error} role="alert">{t("Elige día y hora.", "Choose a day and time.")}</span>}
          {falla && <span className={s.error} role="alert">{falla}</span>}
        </>
      )}

      {paso === 3 && dia !== null && (
        <>
          <h2>
            {t("Aplicación", "Application")} <span style={{ color: "var(--gold)" }}>{t("recibida", "received")}</span>
          </h2>
          <div className={s.resumen}>
            <span>
              {t("Horario que pediste", "Time you requested")}: <b>{t(`${dias[dia].dia} ${dias[dia].num} de ${dias[dia].mes}, ${hora} CDMX`, `${dias[dia].dia}, ${dias[dia].mes} ${dias[dia].num}, ${hora} Mexico City time`)}</b>
            </span>
            <span>
              {t("Para", "For")}: <b>{f.nombre}</b>
            </span>
          </div>
          <p className={s.ayuda}>
            {t(`Te escribimos por WhatsApp al ${f.whatsapp} para confirmar la hora y mandarte el enlace de la videollamada. Si ese horario ya no está libre, te proponemos otro cercano.`, `We'll message you on WhatsApp at ${f.whatsapp} to confirm the time and send you the video call link. If that slot is no longer free, we'll suggest another one close to it.`)}
          </p>
          <a className={s.seguir} style={{ textAlign: "center", textDecoration: "none" }} href="/">
            {t("Regresar al inicio", "Back to the main page")}
          </a>
        </>
      )}

      {paso < 3 && (
        <div className={s.botonera}>
          <button type="button" className={s.atras} onClick={() => { setPaso(Math.max(0, paso - 1)); setIntento(false); }} style={{ visibility: paso === 0 ? "hidden" : "visible" }}>
            {t("Atrás", "Back")}
          </button>
          <button type="button" className={s.seguir} onClick={siguiente} disabled={enviando}>
            {paso === 2 ? (enviando ? t("Enviando…", "Sending…") : t("Enviar aplicación", "Send application")) : t("Continuar", "Continue")}
          </button>
        </div>
      )}
    </section>
  );
}
