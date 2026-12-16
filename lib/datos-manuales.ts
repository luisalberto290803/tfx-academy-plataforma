// Datos manuales de la terminal (ISM, Conference Board, UMich y decisiones de tasas): datos con licencia que no se
// descargan solos. El equipo baja una plantilla en Markdown con los valores actuales, cambia los números y la sube en
// Administración → Datos manuales. Aquí se arma la plantilla, se lee, se valida y se aplica sobre data/manual.json.

type Dato = { periodo: string; valor: number; previo?: number; preliminar?: boolean; fuente?: string };
export type Manual = Record<string, unknown> & {
  ism_componentes?: { periodo: string; manufactura: Record<string, number>; servicios: Record<string, number>; previo?: { periodo: string; manufactura: Record<string, number>; servicios: Record<string, number> } };
  tasas?: Record<string, { tasa: number; desde: string }>;
};

// Datos principales: clave en manual.json, nombre en la plantilla, rango válido y qué columnas usa.
export const PRINCIPALES = [
  { k: "pmi", nombre: "ISM manufactura (PMI)", min: 20, max: 80 },
  { k: "nmi", nombre: "ISM servicios (NMI)", min: 20, max: 80 },
  { k: "lei_6m", nombre: "LEI Conference Board, variación 6 meses (%)", min: -20, max: 20, previo: true },
  { k: "cei_6m", nombre: "CEI Conference Board, variación 6 meses (%)", min: -20, max: 20 },
  { k: "umcsi", nombre: "UMich sentimiento del consumidor", min: 20, max: 120, preliminar: true },
  { k: "mich", nombre: "UMich expectativa de inflación a 1 año (%)", min: -5, max: 20, preliminar: true },
] as const;

const COMP_MANU: [string, string][] = [
  ["nuevas_ordenes", "Nuevas órdenes"], ["produccion", "Producción"], ["empleo", "Empleo"], ["entregas", "Entregas de proveedores"],
  ["inventarios", "Inventarios"], ["inventarios_clientes", "Inventarios de clientes"], ["precios", "Precios"],
  ["pedidos_pendientes", "Pedidos pendientes"], ["exportaciones", "Exportaciones"], ["importaciones", "Importaciones"],
];
const COMP_SERV: [string, string][] = [
  ["actividad", "Actividad de negocios"], ["nuevas_ordenes", "Nuevas órdenes"], ["empleo", "Empleo"], ["entregas", "Entregas de proveedores"],
  ["inventarios", "Inventarios"], ["precios", "Precios"], ["pedidos_pendientes", "Pedidos pendientes"], ["exportaciones", "Exportaciones"],
  ["importaciones", "Importaciones"], ["sentimiento_inventarios", "Sentimiento de inventarios"],
];
const MONEDAS = ["EUR", "GBP", "JPY", "CHF", "CAD", "AUD", "NZD", "MXN"];

const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? String(v) : "");
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

export function plantilla(m: Manual): string {
  const dato = (k: string) => (m[k] as Dato | undefined) ?? ({} as Dato);
  const ic = m.ism_componentes;
  const fila = (nombre: string, a: unknown, b: unknown) => `| ${nombre} | ${n(a)} | ${n(b)} |`;
  return [
    "# Datos manuales · TFX Terminal",
    "",
    "Cambia solo los periodos (AAAA-MM, el mes al que corresponde el dato) y los números. No cambies la primera columna.",
    "Deja vacío lo que no vayas a actualizar. Usa punto para decimales (48.4) y signo menos para negativos (-0.6).",
    "",
    "## Datos principales",
    "",
    "| Dato | Periodo | Valor | Previo | Preliminar |",
    "|---|---|---|---|---|",
    ...PRINCIPALES.map((p) => {
      const d = dato(p.k);
      return `| ${p.nombre} | ${d.periodo ?? ""} | ${n(d.valor)} | ${"previo" in p ? n(d.previo) : "no aplica"} | ${"preliminar" in p ? (d.preliminar ? "sí" : "no") : "no aplica"} |`;
    }),
    "",
    "Previo (solo LEI): la lectura del mes anterior. Preliminar (solo UMich): escribe sí para la lectura preliminar y no para la final.",
    "",
    "## Componentes del ISM manufactura",
    "",
    `Periodo: ${ic?.periodo ?? ""}`,
    "",
    "| Componente | Este mes | Mes anterior |",
    "|---|---|---|",
    ...COMP_MANU.map(([k, t]) => fila(t, ic?.manufactura?.[k], ic?.previo?.manufactura?.[k])),
    "",
    "## Componentes del ISM servicios",
    "",
    "| Componente | Este mes | Mes anterior |",
    "|---|---|---|",
    ...COMP_SERV.map(([k, t]) => fila(t, ic?.servicios?.[k], ic?.previo?.servicios?.[k])),
    "",
    "Los componentes salen de la tabla AT A GLANCE de cada informe en ismworld.org (manufactura: 1.er día hábil del mes; servicios: 3.er día hábil).",
    "",
    "## Decisiones de tasas (opcional)",
    "",
    "Para reflejar una decisión de un banco central el mismo día (el BIS la publica días después). USD se toma siempre de FRED. Para quitar una decisión, deja vacía su fila.",
    "",
    "| Moneda | Nueva tasa (%) | Desde (AAAA-MM-DD) |",
    "|---|---|---|",
    ...MONEDAS.map((c) => `| ${c} | ${n(m.tasas?.[c]?.tasa)} | ${m.tasas?.[c]?.desde ?? ""} |`),
    "",
  ].join("\n");
}

export type Lectura = { nuevo: Manual; cambios: { dato: string; antes: string; despues: string; aviso?: string }[]; errores: string[] };

const celdas = (linea: string) => linea.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
const numero = (s: string): number | null | "mal" => {
  if (!s || /^no aplica$/i.test(s)) return null;
  const v = Number(s.replace(",", ".").replace(/\s/g, "").replace(/^−/, "-"));
  return Number.isFinite(v) ? v : "mal";
};
const esPeriodo = (s: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(s);

// Lee la plantilla llena y devuelve el manual nuevo, la lista de cambios y los errores (si hay errores no se aplica nada).
export function leerPlantilla(texto: string, actual: Manual): Lectura {
  const nuevo: Manual = JSON.parse(JSON.stringify(actual));
  const cambios: Lectura["cambios"] = [];
  const errores: string[] = [];
  const lineas = texto.split(/\r?\n/);
  let seccion = "";
  let periodoComp = "";
  const comps: Record<"manufactura" | "servicios", Record<string, [number | null, number | null]>> = { manufactura: {}, servicios: {} };

  for (const l of lineas) {
    const h = l.match(/^##\s+(.*)/);
    if (h) { seccion = norm(h[1]); continue; }
    const per = l.match(/^periodo:\s*(\S*)/i);
    if (per && seccion.includes("componentes")) { periodoComp = per[1]; continue; }
    if (!l.trim().startsWith("|") || /^\|\s*-/.test(l.trim())) continue;
    const c = celdas(l);
    const nombre = norm(c[0] ?? "");
    if (["dato", "componente", "moneda"].includes(nombre)) continue;

    if (seccion.startsWith("datos principales")) {
      const p = PRINCIPALES.find((x) => norm(x.nombre) === nombre);
      if (!p) { errores.push(`No reconozco el dato "${c[0]}". No cambies la primera columna.`); continue; }
      const [periodo, val, prev, prel] = [c[1] ?? "", numero(c[2] ?? ""), numero(c[3] ?? ""), norm(c[4] ?? "")];
      if (!periodo && val === null) continue;
      if (!esPeriodo(periodo)) { errores.push(`${p.nombre}: el periodo "${periodo}" debe ser AAAA-MM.`); continue; }
      if (val === "mal" || val === null) { errores.push(`${p.nombre}: el valor "${c[2]}" no es un número.`); continue; }
      if (val < p.min || val > p.max) { errores.push(`${p.nombre}: ${val} está fuera del rango posible (${p.min} a ${p.max}).`); continue; }
      const antes = (actual[p.k] as Dato | undefined) ?? ({} as Dato);
      const d: Dato = { ...antes, periodo, valor: val };
      if ("previo" in p) { if (prev === "mal") { errores.push(`${p.nombre}: el previo "${c[3]}" no es un número.`); continue; } if (prev !== null) d.previo = prev; }
      if ("preliminar" in p) d.preliminar = prel.startsWith("s");
      const aviso = antes.periodo && periodo < antes.periodo ? "El periodo es más viejo que el que ya está" : undefined;
      if (antes.periodo !== d.periodo || antes.valor !== d.valor || antes.previo !== d.previo || !!antes.preliminar !== !!d.preliminar)
        cambios.push({ dato: p.nombre, antes: antes.periodo ? `${antes.valor} (${antes.periodo}${antes.preliminar ? ", preliminar" : ""})` : "vacío", despues: `${d.valor} (${d.periodo}${d.preliminar ? ", preliminar" : ""})`, aviso });
      nuevo[p.k] = d;
    } else if (seccion.includes("componentes del ism")) {
      const tipo = seccion.includes("manufactura") ? "manufactura" : "servicios";
      const lista = tipo === "manufactura" ? COMP_MANU : COMP_SERV;
      const comp = lista.find(([, t]) => norm(t) === nombre);
      if (!comp) { errores.push(`No reconozco el componente "${c[0]}" del ISM ${tipo}.`); continue; }
      const a = numero(c[1] ?? ""), b = numero(c[2] ?? "");
      if (a === "mal" || b === "mal") { errores.push(`ISM ${tipo}, ${comp[1]}: hay un valor que no es número.`); continue; }
      if ((a !== null && (a < 0 || a > 100)) || (b !== null && (b < 0 || b > 100))) { errores.push(`ISM ${tipo}, ${comp[1]}: los componentes van de 0 a 100.`); continue; }
      comps[tipo][comp[0]] = [a, b];
    } else if (seccion.startsWith("decisiones de tasas")) {
      const mon = (c[0] ?? "").toUpperCase();
      if (!MONEDAS.includes(mon)) continue;
      const t = numero(c[1] ?? ""), desde = c[2] ?? "";
      if (t === null && !desde) { if (nuevo.tasas?.[mon]) { delete nuevo.tasas[mon]; cambios.push({ dato: `Tasa ${mon}`, antes: "con decisión cargada", despues: "sin decisión manual" }); } continue; }
      if (t === "mal" || t === null || t < -1 || t > 30 || !/^\d{4}-\d{2}-\d{2}$/.test(desde)) { errores.push(`Tasa ${mon}: escribe la tasa (por ejemplo 2.75) y la fecha AAAA-MM-DD.`); continue; }
      const antes = actual.tasas?.[mon];
      nuevo.tasas = { ...(nuevo.tasas ?? {}), [mon]: { tasa: t, desde } };
      if (!antes || antes.tasa !== t || antes.desde !== desde) cambios.push({ dato: `Tasa ${mon}`, antes: antes ? `${antes.tasa}% desde ${antes.desde}` : "sin decisión manual", despues: `${t}% desde ${desde}` });
    }
  }

  // Componentes del ISM: se aplican juntos con su periodo; el "mes anterior" queda como previo.
  const hayComp = Object.values(comps.manufactura).some(([a]) => a !== null) || Object.values(comps.servicios).some(([a]) => a !== null);
  if (hayComp) {
    if (!esPeriodo(periodoComp)) errores.push(`Componentes del ISM: el periodo "${periodoComp}" debe ser AAAA-MM.`);
    else {
      const antes = actual.ism_componentes;
      const tomar = (t: "manufactura" | "servicios", i: 0 | 1) => Object.fromEntries(Object.entries(comps[t]).filter(([, v]) => v[i] !== null).map(([k, v]) => [k, v[i] as number]));
      const [y, mm] = periodoComp.split("-").map(Number);
      const periodoPrevio = `${mm === 1 ? y - 1 : y}-${String(mm === 1 ? 12 : mm - 1).padStart(2, "0")}`;
      nuevo.ism_componentes = {
        periodo: periodoComp,
        manufactura: { ...(antes?.periodo === periodoComp ? antes.manufactura : {}), ...tomar("manufactura", 0) },
        servicios: { ...(antes?.periodo === periodoComp ? antes.servicios : {}), ...tomar("servicios", 0) },
        previo: { periodo: periodoPrevio, manufactura: tomar("manufactura", 1), servicios: tomar("servicios", 1) },
      };
      if (JSON.stringify(antes) !== JSON.stringify(nuevo.ism_componentes))
        cambios.push({ dato: "Componentes del ISM", antes: antes?.periodo ?? "vacío", despues: periodoComp, aviso: antes?.periodo && periodoComp < antes.periodo ? "El periodo es más viejo que el que ya está" : undefined });
    }
  }
  return { nuevo, cambios, errores };
}
