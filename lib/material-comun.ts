import type { Idioma } from "./idioma";

// Partes del material de estudio que sirven igual en el servidor y en el navegador (sin llaves ni bucket).

export const PREFIJO = "academia/material/";

export type Material = {
  id: number;
  nombre: string;
  archivo: string;
  tipo: string;
  bytes: number;
  lecciones: number[];
  grupo: string | null;
  orden: number;
  subido: boolean;
  drive_id: string | null;
  r2_key: string;
};

// Lo único que llega al navegador de cada archivo.
export type MaterialVista = Pick<Material, "id" | "nombre" | "tipo" | "bytes">;
export const vista = (x: Material): MaterialVista => ({ id: x.id, nombre: x.nombre, tipo: x.tipo, bytes: x.bytes });

export const TIPOS: Record<string, string> = {
  pdf: "application/pdf",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  xls: "application/vnd.ms-excel",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  doc: "application/msword",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  csv: "text/csv; charset=utf-8",
  txt: "text/plain; charset=utf-8",
  zip: "application/zip",
  png: "image/png",
  jpg: "image/jpeg",
};

export const ETIQUETA_TIPO: Record<string, string> = { pdf: "PDF", xlsx: "Excel", xls: "Excel", csv: "CSV", docx: "Word", doc: "Word", pptx: "PowerPoint", txt: "Texto", zip: "ZIP" };

// "Excel", "Texto"… o la extensión tal cual si no está en la lista.
export const etiquetaTipo = (tipo: string, idioma: Idioma = "es") => (idioma === "en" && tipo === "txt" ? "Text" : (ETIQUETA_TIPO[tipo] ?? tipo.toUpperCase()) || (idioma === "en" ? "File" : "Archivo"));

export const extension = (archivo: string) => (archivo.match(/\.([a-z0-9]{1,5})$/i)?.[1] ?? "").toLowerCase();

export function tamano(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(bytes >= 10 * 1024 * 1024 ? 0 : 1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

// "V11 - Money Supply M2.pdf" → "Money Supply M2"
export function nombreDe(archivo: string): string {
  return (
    archivo
      .replace(/\.[a-z0-9]{1,5}$/i, "")
      .replace(/^V\d+(\s*(,|y)\s*V?\d+)*\s*-\s*/i, "")
      .replace(/_/g, " ")
      .trim() || archivo
  );
}

// Clave en R2 con un nombre seguro.
export const claveDe = (id: string, archivo: string) =>
  PREFIJO +
  id +
  "/" +
  archivo
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\w.-]+/g, "-")
    .slice(0, 120);
