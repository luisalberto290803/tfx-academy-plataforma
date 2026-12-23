// Bitácora: lee las operaciones cerradas de una cuenta y encuentra hábitos que se repiten.
// Todo se calcula aquí, con reglas fijas. La IA (lib/bitacora/ia.ts) solo redacta sobre estos números, nunca los calcula.
// Sin importaciones, para poder probarlo solo: node --test scripts/bitacora/analisis.test.mjs

export type Operacion = {
  id: string;
  simbolo: string;
  lado: "compra" | "venta";
  lotes: number;
  abre: string; // ISO en UTC. El conector convierte la hora del servidor del bróker.
  cierra: string;
  precioAbre: number;
  precioCierra: number;
  sl: number | null; // último stop loss que tuvo la operación
  neto: number; // ganancia + swap + comisión, en la moneda de la cuenta
};

export type ClaveHabito = "lote" | "revancha" | "horario" | "exceso" | "promediar" | "aguantar" | "sinStop";

export type Habito = {
  clave: ClaveHabito;
  veces: number; // operaciones (o días) donde aparece
  de: number; // sobre cuántas se midió
  neto: number; // resultado sumado de esas operaciones
  costo: number; // lo que restó, en positivo. 0 si no restó.
  dato: Record<string, number>; // cifras propias de cada hábito
  ids: string[]; // operaciones que lo prueban
};

export type Hora = { hora: number; n: number; neto: number };
// Resultado agrupado por algo: hora de entrada, día de la semana (0 = domingo), instrumento o dirección.
export type Grupo = { clave: string; n: number; ganadas: number; neto: number };
export type Dia = { dia: string; n: number; neto: number }; // por fecha de cierre, AAAA-MM-DD
// Las siete reglas, se señalen o no. `senalada` coincide con que el hábito aparezca en `habitos`.
export type Regla = { clave: ClaveHabito; senalada: boolean; veces: number; de: number };

export const ZONA = "America/Mexico_City";

export type Analisis = {
  n: number;
  desde: string;
  hasta: string;
  neto: number;
  acierto: number; // 0 a 1
  factor: number | null; // ganancia bruta / pérdida bruta. null si no hay pérdidas.
  ganaMedia: number;
  pierdeMedia: number; // en positivo
  caidaMax: number; // mayor caída del resultado acumulado, en positivo
  curva: { t: string; v: number }[];
  horas: Hora[];
  dias: Dia[];
  grupos: { hora: Grupo[]; semana: Grupo[]; simbolo: Grupo[]; lado: Grupo[] };
  reglas: Regla[]; // primero las señaladas
  habitos: Habito[]; // del que más resta al que menos
  suficiente: boolean;
};

// Umbrales. Están juntos para poder ajustarlos con Gustavo sin tocar las reglas.
export const REGLAS = {
  minOperaciones: 30, // con menos no se señalan hábitos
  minCasos: 5, // un hábito necesita repetirse
  loteVeces: 1.5, // lote al menos 1.5 veces el de la operación perdida
  revanchaMin: 30, // minutos después de cerrar en pérdida
  excesoVeces: 2, // día con al menos el doble de operaciones que un día normal
  minPorHora: 6,
  aguantarVeces: 1.5,
  sinStopParte: 0.1,
};

const ms = (iso: string) => Date.parse(iso);
const suma = (v: number[]) => v.reduce((a, b) => a + b, 0);
const media = (v: number[]) => (v.length ? suma(v) / v.length : 0);
const mediana = (v: number[]) => {
  if (!v.length) return 0;
  const o = [...v].sort((a, b) => a - b), m = o.length >> 1;
  return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2;
};
const r2 = (x: number) => Math.round(x * 100) / 100;

export function analizar(entrada: Operacion[], zona = ZONA): Analisis {
  const ops = [...entrada].sort((a, b) => ms(a.abre) - ms(b.abre));
  const cierres = [...entrada].sort((a, b) => ms(a.cierra) - ms(b.cierra));
  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: zona, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" });
  const local = (iso: string) => {
    const p = Object.fromEntries(fmt.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
    return { dia: `${p.year}-${p.month}-${p.day}`, hora: Number(p.hour) };
  };

  // Resultado acumulado y mayor caída, por orden de cierre.
  let v = 0, pico = 0, caidaMax = 0;
  const curva = cierres.map((o) => {
    v += o.neto;
    pico = Math.max(pico, v);
    caidaMax = Math.max(caidaMax, pico - v);
    return { t: o.cierra, v: r2(v) };
  });

  const ganadas = ops.filter((o) => o.neto > 0), perdidas = ops.filter((o) => o.neto < 0);
  const bruta = suma(ganadas.map((o) => o.neto)), perdida = -suma(perdidas.map((o) => o.neto));

  const horas: Hora[] = [];
  for (const o of ops) {
    const h = local(o.abre).hora;
    const x = horas.find((y) => y.hora === h) ?? (horas.push({ hora: h, n: 0, neto: 0 }), horas[horas.length - 1]);
    x.n++;
    x.neto = r2(x.neto + o.neto);
  }
  horas.sort((a, b) => a.hora - b.hora);

  const agrupa = (clave: (o: Operacion) => string) => {
    const g = new Map<string, Grupo>();
    for (const o of ops) {
      const k = clave(o), x = g.get(k) ?? { clave: k, n: 0, ganadas: 0, neto: 0 };
      g.set(k, { clave: k, n: x.n + 1, ganadas: x.ganadas + (o.neto > 0 ? 1 : 0), neto: r2(x.neto + o.neto) });
    }
    return [...g.values()];
  };
  const grupos = {
    hora: agrupa((o) => String(local(o.abre).hora)).sort((a, b) => Number(a.clave) - Number(b.clave)),
    semana: agrupa((o) => String(new Date(`${local(o.abre).dia}T12:00:00Z`).getUTCDay())).sort((a, b) => Number(a.clave) - Number(b.clave)),
    simbolo: agrupa((o) => o.simbolo).sort((a, b) => b.neto - a.neto),
    lado: agrupa((o) => o.lado).sort((a, b) => a.clave.localeCompare(b.clave)),
  };
  const porDia = new Map<string, Dia>();
  for (const o of cierres) {
    const k = local(o.cierra).dia, x = porDia.get(k) ?? { dia: k, n: 0, neto: 0 };
    porDia.set(k, { dia: k, n: x.n + 1, neto: r2(x.neto + o.neto) });
  }

  const reglas: Regla[] = [];
  const revisa = (clave: ClaveHabito, veces: number, de: number) => reglas.push({ clave, veces, de, senalada: false });
  const habitos: Habito[] = [];
  const agrega = (clave: ClaveHabito, lista: Operacion[], de: number, costo: number, dato: Record<string, number> = {}, veces = lista.length) =>
    habitos.push({ clave, veces, de, neto: r2(suma(lista.map((o) => o.neto))), costo: r2(Math.max(0, costo)), dato, ids: lista.map((o) => o.id) });

  const suficiente = ops.length >= REGLAS.minOperaciones;
  if (suficiente) {
    // La última operación cerrada antes de abrir cada una.
    const previa = new Map<string, Operacion>();
    let i = 0;
    let ultima: Operacion | undefined;
    for (const o of ops) {
      while (i < cierres.length && ms(cierres[i].cierra) <= ms(o.abre)) ultima = cierres[i++];
      if (ultima) previa.set(o.id, ultima);
    }
    const trasPerder = ops.filter((o) => (previa.get(o.id)?.neto ?? 0) < 0);

    // Subir el lote después de perder. Se compara contra la operación perdida del mismo instrumento,
    // porque el tamaño de un lote no significa lo mismo en oro que en divisas.
    const comparables = trasPerder.filter((o) => previa.get(o.id)!.simbolo === o.simbolo);
    const subidas = comparables.filter((o) => o.lotes >= previa.get(o.id)!.lotes * REGLAS.loteVeces);
    revisa("lote", subidas.length, comparables.length);
    if (subidas.length >= REGLAS.minCasos) {
      // Solo cuenta lo que restó el lote de más, no toda la operación.
      const extra = -suma(subidas.map((o) => o.neto * (1 - previa.get(o.id)!.lotes / o.lotes)));
      agrega("lote", subidas, comparables.length, extra, { veces: r2(media(subidas.map((o) => o.lotes / previa.get(o.id)!.lotes))) });
    }

    // Volver a entrar pocos minutos después de perder.
    const rapidas = trasPerder.filter((o) => ms(o.abre) - ms(previa.get(o.id)!.cierra) <= REGLAS.revanchaMin * 60000);
    revisa("revancha", rapidas.length, trasPerder.length);
    if (rapidas.length >= REGLAS.minCasos) {
      const resto = ops.filter((o) => !rapidas.includes(o));
      agrega("revancha", rapidas, trasPerder.length, -suma(rapidas.map((o) => o.neto)), {
        minutos: Math.round(mediana(rapidas.map((o) => (ms(o.abre) - ms(previa.get(o.id)!.cierra)) / 60000))),
        acierto: r2(rapidas.filter((o) => o.neto > 0).length / rapidas.length),
        aciertoResto: r2(resto.filter((o) => o.neto > 0).length / Math.max(1, resto.length)),
      });
    }

    // La hora de entrada que más resta, si pierde y tiene suficientes operaciones.
    const peor = horas.filter((h) => h.n >= REGLAS.minPorHora && h.neto < 0).sort((a, b) => a.neto - b.neto)[0];
    revisa("horario", peor?.n ?? 0, ops.length);
    if (peor) {
      const lista = ops.filter((o) => local(o.abre).hora === peor.hora);
      agrega("horario", lista, ops.length, -peor.neto, { hora: peor.hora, acierto: r2(lista.filter((o) => o.neto > 0).length / lista.length), aciertoTotal: r2(ganadas.length / ops.length) });
    }

    // Días con muchas más operaciones que un día normal.
    const dias = new Map<string, Operacion[]>();
    for (const o of ops) dias.set(local(o.abre).dia, [...(dias.get(local(o.abre).dia) ?? []), o]);
    const normal = mediana([...dias.values()].map((d) => d.length));
    const cargados = [...dias.values()].filter((d) => d.length >= Math.max(4, normal * REGLAS.excesoVeces));
    revisa("exceso", cargados.length, dias.size);
    if (cargados.length >= 3) {
      const lista = cargados.flat();
      agrega("exceso", lista, dias.size, -suma(lista.map((o) => o.neto)), { normal, enEsosDias: Math.round(media(cargados.map((d) => d.length)) * 10) / 10 }, cargados.length);
    }

    // Abrir otra en la misma dirección, con una abierta del mismo instrumento y a peor precio.
    const encimadas = ops.filter((o) =>
      ops.some(
        (a) =>
          a.id !== o.id && a.simbolo === o.simbolo && a.lado === o.lado && ms(a.abre) < ms(o.abre) && ms(a.cierra) > ms(o.abre) &&
          (o.lado === "compra" ? o.precioAbre < a.precioAbre : o.precioAbre > a.precioAbre),
      ),
    );
    revisa("promediar", encimadas.length, ops.length);
    if (encimadas.length >= REGLAS.minCasos) agrega("promediar", encimadas, ops.length, -suma(encimadas.map((o) => o.neto)));

    // Aguantar las que pierden más tiempo que las que ganan.
    const dura = (l: Operacion[]) => mediana(l.map((o) => (ms(o.cierra) - ms(o.abre)) / 60000));
    const dG = dura(ganadas), dP = dura(perdidas);
    revisa("aguantar", perdidas.filter((o) => (ms(o.cierra) - ms(o.abre)) / 60000 > dG).length, perdidas.length);
    if (ganadas.length >= REGLAS.minCasos && perdidas.length >= REGLAS.minCasos && dG > 0 && dP / dG >= REGLAS.aguantarVeces) {
      const largas = perdidas.filter((o) => (ms(o.cierra) - ms(o.abre)) / 60000 > dG);
      agrega("aguantar", largas, perdidas.length, 0, { ganadoras: Math.round(dG), perdedoras: Math.round(dP) });
    }

    const sinStop = ops.filter((o) => !o.sl);
    revisa("sinStop", sinStop.length, ops.length);
    if (sinStop.length >= REGLAS.minCasos && sinStop.length / ops.length >= REGLAS.sinStopParte)
      agrega("sinStop", sinStop, ops.length, -suma(sinStop.map((o) => o.neto)));
  }
  habitos.sort((a, b) => b.costo - a.costo);
  const lugar = (k: ClaveHabito) => { const i = habitos.findIndex((h) => h.clave === k); return i < 0 ? 99 : i; };
  for (const x of reglas) x.senalada = lugar(x.clave) < 99;
  reglas.sort((a, b) => lugar(a.clave) - lugar(b.clave));

  return {
    n: ops.length,
    desde: ops[0]?.abre ?? "",
    hasta: cierres.at(-1)?.cierra ?? "",
    neto: r2(v),
    acierto: ops.length ? ganadas.length / ops.length : 0,
    factor: perdida ? r2(bruta / perdida) : null,
    ganaMedia: r2(media(ganadas.map((o) => o.neto))),
    pierdeMedia: r2(-media(perdidas.map((o) => o.neto))),
    caidaMax: r2(caidaMax),
    curva,
    horas,
    dias: [...porDia.values()],
    grupos,
    reglas,
    habitos,
    suficiente,
  };
}
