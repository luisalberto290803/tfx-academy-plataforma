"use client";

import { useTextos } from "@/components/Idioma";
import { etiquetaTipo, tamano, type MaterialVista } from "@/lib/material-comun";
import s from "@/app/academia/academia.module.css";

// Lista de archivos con su botón de descarga (y "Abrir" para los PDF).
export default function ListaMaterial({ lista }: { lista: MaterialVista[] }) {
  const { t, idioma } = useTextos();
  return (
    <ul className={s.matLista}>
      {lista.map((x) => (
        <li key={x.id} className={s.matItem}>
          <span className={s.matTipo} aria-hidden="true">
            {etiquetaTipo(x.tipo, idioma)}
          </span>
          <span className={s.matTxt}>
            <b>{x.nombre}</b>
            <small>
              {etiquetaTipo(x.tipo, idioma)} · {tamano(x.bytes)}
            </small>
          </span>
          <span className={s.matAcc}>
            {x.tipo === "pdf" && (
              <a className={s.mini} href={`/academia/material/${x.id}?ver=1`} target="_blank" rel="noopener">
                {t("Abrir", "Open")}
              </a>
            )}
            <a className={s.mini} href={`/academia/material/${x.id}`} download>
              {t("Descargar", "Download")}
            </a>
          </span>
        </li>
      ))}
    </ul>
  );
}
