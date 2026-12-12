import { ETIQUETA_TIPO, tamano, type MaterialVista } from "@/lib/material-comun";
import s from "@/app/academia/academia.module.css";

// Lista de archivos con su botón de descarga (y "Abrir" para los PDF).
export default function ListaMaterial({ lista }: { lista: MaterialVista[] }) {
  return (
    <ul className={s.matLista}>
      {lista.map((x) => (
        <li key={x.id} className={s.matItem}>
          <span className={s.matTipo} aria-hidden="true">
            {ETIQUETA_TIPO[x.tipo] ?? (x.tipo.toUpperCase() || "Archivo")}
          </span>
          <span className={s.matTxt}>
            <b>{x.nombre}</b>
            <small>
              {ETIQUETA_TIPO[x.tipo] ?? "Archivo"} · {tamano(x.bytes)}
            </small>
          </span>
          <span className={s.matAcc}>
            {x.tipo === "pdf" && (
              <a className={s.mini} href={`/academia/material/${x.id}?ver=1`} target="_blank" rel="noopener">
                Abrir
              </a>
            )}
            <a className={s.mini} href={`/academia/material/${x.id}`} download>
              Descargar
            </a>
          </span>
        </li>
      ))}
    </ul>
  );
}
