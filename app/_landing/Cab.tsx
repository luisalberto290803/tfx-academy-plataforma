import s from "./landing.module.css";

// Encabezado de cada sección: tema a la izquierda, tipo a la derecha y una línea debajo.
export default function Cab({ tema, sub, tipo }: { tema: string; sub: string; tipo: string }) {
  return (
    <div className={s.regla}>
      <span>
        <b>{tema}</b>
        <br />
        {sub}
      </span>
      <span>{tipo}</span>
    </div>
  );
}
