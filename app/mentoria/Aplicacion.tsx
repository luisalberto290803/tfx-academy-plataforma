"use client";

import { useState } from "react";
import s from "./mentoria.module.css";

type Dia = { fecha: string; dia: string; num: number; mes: string };
const CUENTAS = ["Solo demo", "Cuenta propia", "Prueba de fondeo en curso", "Cuenta fondeada"];
const HORAS = ["10:00", "11:00", "12:30", "16:00", "17:00", "18:30"];
const PASOS = ["Tú", "Tu trading", "Horario", "Listo"];

export default function Aplicacion({ dias }: { dias: Dia[] }) {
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
    if (!r || !r.ok) return setFalla("No pudimos enviar tu aplicación. Intenta de nuevo en un momento.");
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
      <ol className={s.pasos} aria-label="Pasos de la aplicación">
        {PASOS.map((t, i) => (
          <li key={t} className={i === paso ? s.actual : i < paso ? s.hecho : ""} aria-current={i === paso ? "step" : undefined}>
            {t}
          </li>
        ))}
      </ol>

      {paso === 0 && (
        <>
          <h2>Cuéntanos de ti</h2>
          {campo("nombre", "Nombre", "text", "name", "", "Escribe tu nombre.")}
          {campo("correo", "Correo", "email", "email", "tu@correo.com", "Escribe un correo válido.")}
          {campo("whatsapp", "WhatsApp", "tel", "tel", "+52 998 000 0000", "Escribe tu número con lada.")}
          <div className={s.trampa} aria-hidden="true">
            <label htmlFor="sitio">Sitio web</label>
            <input id="sitio" tabIndex={-1} autoComplete="off" value={f.sitio} onChange={set("sitio")} />
          </div>
        </>
      )}

      {paso === 1 && (
        <>
          <h2>Tu trading hoy</h2>
          <div className={s.campo}>
            <span>¿En qué cuenta operas?</span>
            <div className={s.opciones} role="group" aria-label="Cuenta">
              {CUENTAS.map((c) => (
                <button key={c} type="button" aria-pressed={f.cuenta === c} onClick={() => setF({ ...f, cuenta: c })}>
                  {c}
                </button>
              ))}
            </div>
            {err("cuenta") && <span className={s.error} role="alert">Elige una opción.</span>}
          </div>
          <div className={s.campo}>
            <label htmlFor="meta">¿Qué quieres lograr en estos tres meses?</label>
            <textarea id="meta" rows={3} value={f.meta} onChange={set("meta")} placeholder="Pasar la fase 1 de una prueba de fondeo con un plan que pueda repetir" aria-invalid={err("meta")} />
            {err("meta") && <span className={s.error} role="alert">Cuéntanos un poco más.</span>}
          </div>
          <div className={s.campo}>
            <label htmlFor="freno">
              ¿Qué te está frenando hoy? <span className={s.opcional}>(opcional)</span>
            </label>
            <textarea id="freno" rows={2} value={f.freno} onChange={set("freno")} />
          </div>
        </>
      )}

      {paso === 2 && (
        <>
          <h2>¿Cuándo te queda la llamada?</h2>
          <p className={s.ayuda}>30 minutos por videollamada, horario de Ciudad de México. Elige el que mejor te acomode y te confirmamos por WhatsApp.</p>
          <div className={s.dias} role="group" aria-label="Día">
            {dias.map((d, i) => (
              <button key={d.fecha} type="button" aria-pressed={dia === i} onClick={() => setDia(i)} aria-label={`${d.dia} ${d.num} de ${d.mes}`}>
                <span>{d.dia}</span>
                <span>{d.num}</span>
              </button>
            ))}
          </div>
          <div className={s.horas} role="group" aria-label="Hora">
            {HORAS.map((h) => (
              <button key={h} type="button" aria-pressed={hora === h} onClick={() => setHora(h)}>
                {h}
              </button>
            ))}
          </div>
          {err("agenda") && <span className={s.error} role="alert">Elige día y hora.</span>}
          {falla && <span className={s.error} role="alert">{falla}</span>}
        </>
      )}

      {paso === 3 && dia !== null && (
        <>
          <h2>
            Aplicación <span style={{ color: "var(--gold)" }}>recibida</span>
          </h2>
          <div className={s.resumen}>
            <span>
              Horario que pediste: <b>{`${dias[dia].dia} ${dias[dia].num} de ${dias[dia].mes}, ${hora} CDMX`}</b>
            </span>
            <span>
              Para: <b>{f.nombre}</b>
            </span>
          </div>
          <p className={s.ayuda}>
            Te escribimos por WhatsApp al {f.whatsapp} para confirmar la hora y mandarte el enlace de la videollamada. Si ese horario ya no está libre, te proponemos otro cercano.
          </p>
          <a className={s.seguir} style={{ textAlign: "center", textDecoration: "none" }} href="/">
            Regresar al inicio
          </a>
        </>
      )}

      {paso < 3 && (
        <div className={s.botonera}>
          <button type="button" className={s.atras} onClick={() => { setPaso(Math.max(0, paso - 1)); setIntento(false); }} style={{ visibility: paso === 0 ? "hidden" : "visible" }}>
            Atrás
          </button>
          <button type="button" className={s.seguir} onClick={siguiente} disabled={enviando}>
            {paso === 2 ? (enviando ? "Enviando…" : "Enviar aplicación") : "Continuar"}
          </button>
        </div>
      )}
    </section>
  );
}
