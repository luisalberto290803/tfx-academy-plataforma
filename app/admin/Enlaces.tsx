"use client";

import { usePathname } from "next/navigation";
import s from "./admin.module.css";

const VISTAS = [
  ["/admin/resumen", "Resumen"],
  ["/admin/publicar", "Publicar"],
  ["/admin/academia", "Academia"],
  ["/admin/material", "Material"],
  ["/admin/en-vivo", "En vivo"],
  ["/admin/comunidad", "Comunidad"],
  ["/admin/canales", "Canales"],
  ["/admin/testimonios", "Testimonios"],
  ["/admin/sentimiento", "Sentimiento"],
  ["/admin/datos", "Datos manuales"],
  ["/admin/correo", "Mandar correo"],
  ["/admin/miembros", "Miembros"],
  ["/admin/mentoria", "Mentoría"],
  ["/admin/preregistro", "Preregistro"],
] as const;

export default function Enlaces({ admin }: { admin: boolean }) {
  const ruta = usePathname();
  const vistas = admin ? VISTAS : VISTAS.filter(([href]) => href === "/admin/publicar" || href === "/admin/academia" || href === "/admin/material" || href === "/admin/en-vivo" || href === "/admin/comunidad" || href === "/admin/canales" || href === "/admin/testimonios" || href === "/admin/sentimiento" || href === "/admin/datos");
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
