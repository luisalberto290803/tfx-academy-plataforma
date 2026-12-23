// node --test scripts/bitacora/analisis.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { analizar } from "../../lib/bitacora/analisis.ts";

const T0 = Date.UTC(2026, 10, 2, 15); // 9:00 en Ciudad de México
// n operaciones, una por día, a la misma hora; `cambia` ajusta cada una.
const serie = (n, cambia = () => ({})) =>
  Array.from({ length: n }, (_, i) => {
    const abre = T0 + i * 86400000;
    const o = { id: String(i), simbolo: "EURUSD", lado: "compra", lotes: 0.1, abre, cierra: abre + 3600000, precioAbre: 1, precioCierra: 1, sl: 0.9, neto: i % 2 ? -10 : 20, ...cambia(i, abre) };
    return { ...o, abre: new Date(o.abre).toISOString(), cierra: new Date(o.cierra).toISOString() };
  });
const ver = (a, clave) => a.habitos.find((h) => h.clave === clave);

test("cuenta vacía", () => {
  const a = analizar([]);
  assert.equal(a.n, 0); assert.equal(a.factor, null); assert.deepEqual(a.habitos, []);
});
test("métricas básicas", () => {
  const a = analizar(serie(40));
  assert.equal(a.neto, 200); assert.equal(a.acierto, 0.5); assert.equal(a.factor, 2); assert.equal(a.caidaMax, 10);
});
test("cuenta ordenada no señala nada", () => assert.deepEqual(analizar(serie(40)).habitos, []));
test("con pocas operaciones no señala hábitos", () => {
  const a = analizar(serie(20, () => ({ sl: null })));
  assert.equal(a.suficiente, false); assert.deepEqual(a.habitos, []);
});
test("lote doble tras perder: solo cuesta el lote de más", () => {
  // Pierde en impares; la siguiente (par) va al doble y pierde 40.
  const h = ver(analizar(serie(40, (i) => (i % 2 ? {} : { lotes: 0.2, neto: -40 }))), "lote");
  assert.equal(h.veces, 19); assert.equal(h.dato.veces, 2); assert.equal(h.costo, 19 * 20);
});
test("no compara lotes de instrumentos distintos", () =>
  assert.equal(ver(analizar(serie(40, (i) => (i % 2 ? {} : { lotes: 0.5, simbolo: "XAUUSD" }))), "lote"), undefined));
test("revancha: entra 10 minutos después de perder", () => {
  const h = ver(analizar(serie(40, (i, t) => (i % 2 ? { neto: -10 } : i ? { abre: t - 86400000 + 4200000, cierra: t - 86400000 + 7200000, neto: -5 } : {}))), "revancha");
  assert.equal(h.veces, 19); assert.equal(h.dato.minutos, 10); assert.equal(h.costo, 95);
});
test("horario: la hora sale en la zona del alumno", () => {
  const ops = serie(40, (i, t) => (i % 4 ? {} : { abre: t + 7200000, cierra: t + 9000000, neto: -50 }));
  assert.equal(ver(analizar(ops, "America/Mexico_City"), "horario").dato.hora, 11);
  assert.equal(ver(analizar(ops, "America/Cancun"), "horario").dato.hora, 12);
});
test("exceso: días con muchas operaciones", () => {
  const extra = [0, 1, 2].flatMap((d) => serie(6, (i) => ({ id: `x${d}-${i}`, abre: T0 + d * 86400000 + (i + 2) * 3600000, cierra: T0 + d * 86400000 + (i + 2.5) * 3600000, neto: -5 })));
  const h = ver(analizar([...serie(40), ...extra]), "exceso");
  assert.equal(h.veces, 3); assert.equal(h.dato.normal, 1);
});
test("promediar: segunda compra más abajo con la primera abierta", () => {
  const extra = serie(6, (i, t) => ({ id: `p${i}`, abre: t + 600000, precioAbre: 0.99, neto: -10 }));
  assert.equal(ver(analizar([...serie(40), ...extra]), "promediar").veces, 6);
  const mejor = extra.map((o) => ({ ...o, precioAbre: 1.01 }));
  assert.equal(ver(analizar([...serie(40), ...mejor]), "promediar"), undefined);
});
test("aguantar y sin stop", () => {
  const a = analizar(serie(40, (i, t) => ({ cierra: t + (i % 2 ? 7200000 : 1800000), sl: i % 4 ? 0.9 : null })));
  assert.deepEqual(ver(a, "aguantar").dato, { ganadoras: 30, perdedoras: 120 });
  assert.equal(ver(a, "sinStop").veces, 10);
});
test("las siete reglas salen siempre y las señaladas van primero", () => {
  const limpia = analizar(serie(40));
  assert.equal(limpia.reglas.length, 7);
  assert.ok(limpia.reglas.every((r) => !r.senalada));
  const a = analizar(serie(40, (i) => ({ sl: i % 4 ? 0.9 : null })));
  assert.deepEqual([a.reglas[0].clave, a.reglas[0].senalada, a.reglas[0].veces, a.reglas[0].de], ["sinStop", true, 10, 40]);
});
test("los grupos y los días suman lo mismo que la cuenta", () => {
  const a = analizar(serie(40, (i) => ({ simbolo: i % 3 ? "EURUSD" : "XAUUSD", lado: i % 5 ? "compra" : "venta" })));
  for (const g of [...Object.values(a.grupos), a.dias]) {
    assert.equal(g.reduce((x, y) => x + y.neto, 0), a.neto);
    assert.equal(g.reduce((x, y) => x + y.n, 0), a.n);
  }
  assert.equal(a.grupos.semana.find((g) => g.clave === "1").n, 6); // empieza en lunes: 40 días tienen 6 lunes
});
