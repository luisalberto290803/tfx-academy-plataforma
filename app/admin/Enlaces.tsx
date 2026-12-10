"use client";

import { usePathname } from "next/navigation";
import s from "./admin.module.css";

const VISTAS = [
  ["/admin/resumen", "Resumen"],
  ["/admin/publicar", "Publicar"],
  ["/admin/academia", "Academia"],
  ["/admin/miembros", "Miembros"],
  ["/admin/mentoria", "Mentoría"],
] as const;

export default function Enlaces({ admin }: { admin: boolean }) {
  const ruta = usePathname();
  const vistas = admin ? VISTAS : VISTAS.filter(([href]) => href === "/admin/publicar" || href === "/admin/academia");
  return (
    <>
      {vistas.map(([href, t]) => (
        <a key={href} href={href} className={`${s.item} ${ruta.startsWith(href) ? s.itemOn : ""}`} aria-current={ruta.startsWith(href) ? "page" : undefined}>
          {t}
        </a>
      ))}
    </>
  );
}
