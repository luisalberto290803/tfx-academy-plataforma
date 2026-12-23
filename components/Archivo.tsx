"use client";

import { useRef, useState } from "react";
import { useTextos } from "@/components/Idioma";
import s from "./archivo.module.css";

type Props = { name: string; accept: string; texto?: string; ayuda?: string; id?: string; multiple?: boolean };

// Botón propio para elegir archivo: el input nativo ("Choose File") va escondido detrás de un botón en español.
export default function Archivo({ name, accept, texto, ayuda, id, multiple }: Props) {
  const { t } = useTextos();
  const ref = useRef<HTMLInputElement>(null);
  const [nombre, setNombre] = useState("");

  const quitar = () => {
    if (ref.current) ref.current.value = "";
    setNombre("");
  };

  return (
    <span className={s.caja}>
      <label className={s.boton}>
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M21 11.5 12.5 20a5 5 0 0 1-7-7L14 4.5a3.3 3.3 0 0 1 4.7 4.7L10.2 17.7a1.7 1.7 0 0 1-2.4-2.4L15.5 7.6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {nombre ? (multiple ? t("Cambiar archivos", "Change files") : t("Cambiar archivo", "Change file")) : (texto ?? t("Agregar archivo", "Add file"))}
        <input
          ref={ref}
          id={id}
          name={name}
          type="file"
          accept={accept}
          multiple={multiple}
          className={s.oculto}
          onChange={(e) => {
            const fs = e.target.files;
            setNombre(!fs || fs.length === 0 ? "" : fs.length === 1 ? fs[0].name : t(`${fs.length} archivos`, `${fs.length} files`));
          }}
        />
      </label>
      {nombre ? (
        <span className={s.elegido}>
          <span title={nombre}>{nombre}</span>
          <button type="button" className={s.quitar} onClick={quitar} aria-label={`${t("Quitar", "Remove")} ${nombre}`}>
            {t("Quitar", "Remove")}
          </button>
        </span>
      ) : (
        ayuda && <span className={s.ayuda}>{ayuda}</span>
      )}
    </span>
  );
}
