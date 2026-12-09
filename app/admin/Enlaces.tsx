"use client";

import { usePathname } from "next/navigation";
import s from "./admin.module.css";

const VISTAS = [
  ["/admin/miembros", "Miembros"],
  ["/admin/mentoria", "Mentoría"],
] as const;

export default function Enlaces() {
  const ruta = usePathname();
  return (
    <>
      {VISTAS.map(([href, t]) => (
        <a key={href} href={href} className={`${s.item} ${ruta === href ? s.itemOn : ""}`} aria-current={ruta === href ? "page" : undefined}>
          {t}
        </a>
      ))}
    </>
  );
}
