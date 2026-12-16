"use client";

import { useState } from "react";
import { correoAnuncio, type Anuncio } from "@/lib/correos/plantillas";
import s from "../admin.module.css";

type Props = { base: string; total: number; probar: (d: FormData) => Promise<void>; enviar: (d: FormData) => Promise<void> };

// Formulario con vista previa en vivo: lo que se ve a la derecha es exactamente el correo que llega.
export default function Formulario({ base, total, probar, enviar }: Props) {
  const [a, setA] = useState<Anuncio>({ asunto: "", titulo: "", texto: "", botonTexto: "", botonUrl: "", riesgo: true });
  const [ok, setOk] = useState(false);
  const cambia = (k: keyof Anuncio) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setA({ ...a, [k]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value });
  const vista = correoAnuncio({ ...a, asunto: a.asunto || "Asunto del correo", titulo: a.titulo || "Título con una *frase en dorado*", texto: a.texto || "Aquí va el texto. Deja una línea en blanco entre párrafos." }, base);
  const listo = a.asunto.trim().length >= 3 && a.titulo.trim().length >= 3 && a.texto.trim().length >= 10;

  return (
    <div className={s.dos}>
      <form className={s.forma}>
        <div className={s.campo}>
          <label htmlFor="asunto">Asunto <small>(lo que se ve en la bandeja de entrada)</small></label>
          <input id="asunto" name="asunto" type="text" required maxLength={120} value={a.asunto} onChange={cambia("asunto")} placeholder="Nueva sesión en vivo este jueves" />
        </div>
        <div className={s.campo}>
          <label htmlFor="titulo">Título <small>(lo que pongas entre *asteriscos* sale en dorado)</small></label>
          <input id="titulo" name="titulo" type="text" required maxLength={120} value={a.titulo} onChange={cambia("titulo")} placeholder="Te esperamos el *jueves a las 7 pm*" />
        </div>
        <div className={s.campo}>
          <label htmlFor="texto">Texto <small>(deja una línea en blanco entre párrafos)</small></label>
          <textarea id="texto" name="texto" rows={9} required maxLength={6000} value={a.texto} onChange={cambia("texto")} />
        </div>
        <div className={s.trio}>
          <div className={s.campo}>
            <label htmlFor="botonTexto">Botón <small>(opcional)</small></label>
            <input id="botonTexto" name="botonTexto" type="text" maxLength={40} value={a.botonTexto} onChange={cambia("botonTexto")} placeholder="Entrar a la sala" />
          </div>
          <div className={s.campo}>
            <label htmlFor="botonUrl">Enlace del botón</label>
            <input id="botonUrl" name="botonUrl" type="url" maxLength={400} value={a.botonUrl} onChange={cambia("botonUrl")} placeholder="https://tfxmacrotrading.com/inicio" />
          </div>
        </div>
        <div className={s.chips}>
          <label>
            <input type="checkbox" name="riesgo" value="si" checked={a.riesgo} onChange={cambia("riesgo")} />
            <span>Agregar el aviso de riesgo al final</span>
          </label>
        </div>
        <p className={s.notaForma}>Primero mándatelo de prueba y revísalo en tu correo. Se manda a cada miembro por separado: nadie ve los correos de los demás.</p>
        <div className={s.acciones2}>
          <button type="submit" formAction={probar} className={s.btnLinea} disabled={!listo}>
            Mandarme una prueba
          </button>
        </div>
        <div className={s.caja2}>
          <label className={s.quitarImg}>
            <input type="checkbox" name="confirmo" value="si" checked={ok} onChange={(e) => setOk(e.target.checked)} /> Revisé la prueba y quiero mandarlo a {total} {total === 1 ? "miembro" : "miembros"}
          </label>
          <button type="submit" formAction={enviar} className={s.btnOro} disabled={!listo || !ok} style={{ alignSelf: "flex-start" }}>
            Mandar a {total} {total === 1 ? "miembro" : "miembros"}
          </button>
        </div>
      </form>
      <div className={s.lado2}>
        <p className={s.notaForma}>Asunto: {a.asunto || "(sin asunto)"}</p>
        <iframe title="Vista previa del correo" srcDoc={vista.html} style={{ width: "100%", height: 640, border: "1px solid var(--line)", borderRadius: 12, background: "#111" }} />
      </div>
    </div>
  );
}
