import { cache } from "react";
import { cookies } from "next/headers";
import type { Metadata } from "next";
import { COOKIE_IDIOMA, aIdioma, traductor, type Idioma, type T } from "./idioma";

// Idioma de quien hace la petición. El proxy ya dejó la cookie al día con lo que guarda la cuenta.
export const textos = cache(async (): Promise<{ idioma: Idioma; t: T }> => {
  const idioma = aIdioma((await cookies()).get(COOKIE_IDIOMA)?.value);
  return { idioma, t: traductor(idioma) };
});

// Título (y descripción) de una página en los dos idiomas.
export async function meta(titulo: [string, string], descripcion?: [string, string]): Promise<Metadata> {
  const { t } = await textos();
  return { title: t(...titulo), ...(descripcion ? { description: t(...descripcion) } : {}) };
}
