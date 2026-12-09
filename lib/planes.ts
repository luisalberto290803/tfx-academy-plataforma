import { secreto } from "./entorno";

export type Plan = "mensual" | "anual";

// IDs de precios de Stripe. Por defecto los del entorno de prueba; en producción
// se reemplazan con las variables PRECIO_MENSUAL y PRECIO_ANUAL del Worker.
export function precioDe(plan: Plan): string {
  if (plan === "anual") return secreto("PRECIO_ANUAL") || "price_1UkcaUBdBjKxOZLWHTRLo9mb";
  return secreto("PRECIO_MENSUAL") || "price_1UkcaUBdBjKxOZLWWJuDsAiu";
}

export function planDePrecio(precioId: string | null | undefined): Plan | null {
  if (!precioId) return null;
  if (precioId === precioDe("anual")) return "anual";
  if (precioId === precioDe("mensual")) return "mensual";
  return null;
}
