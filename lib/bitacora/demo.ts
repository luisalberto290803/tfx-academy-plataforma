import type { Operacion } from "./analisis";

// Cuenta inventada, siempre igual, para revisar la bitácora antes de conectar cuentas reales. Solo la ve el equipo.
export function operacionesDemo(): Operacion[] {
  let semilla = 7;
  const azar = () => ((semilla = (semilla * 16807) % 2147483647) - 1) / 2147483646;
  const entre = (a: number, b: number) => a + azar() * (b - a);
  const base: Record<string, { p: number; punto: number; valor: number; lote: number }> = {
    XAUUSD: { p: 2650, punto: 0.1, valor: 10, lote: 0.1 },
    EURUSD: { p: 1.085, punto: 0.0001, valor: 10, lote: 0.2 },
  };
  const ops: Operacion[] = [];
  let dia = Date.UTC(2026, 9, 26);
  for (let d = 0; d < 40; d++, dia += 86400000) {
    if ([0, 6].includes(new Date(dia).getUTCDay())) { d--; continue; }
    if (azar() < 0.2) continue;
    // Ciudad de México = UTC-6
    let t = dia + (6 + [7, 7, 8, 8, 9, 11][Math.floor(azar() * 6)] + azar() * 0.9) * 3600000;
    let simbolo = azar() < 0.6 ? "XAUUSD" : "EURUSD";
    let lote = base[simbolo].lote;
    const cargado = azar() < 0.2;
    const cuantas = cargado ? 5 + Math.floor(azar() * 3) : 1 + Math.floor(azar() * 3);
    for (let k = 0; k < cuantas; k++) {
      const b = base[simbolo];
      const mala = new Date(t).getUTCHours() - 6 === 7;
      const gana = azar() < (mala ? 0.28 : k > 0 && lote > b.lote ? 0.36 : 0.56);
      const dura = gana ? entre(12, 70) : entre(35, 190);
      const puntos = gana ? entre(12, 38) : -entre(10, 26);
      const lado = azar() < 0.5 ? "compra" : "venta";
      const precio = b.p * (1 + entre(-0.02, 0.02));
      const cierra = t + dura * 60000;
      const neto = Math.round((puntos * b.valor * lote - 7 * lote) * 100) / 100;
      ops.push({
        id: `demo-${ops.length + 1}`, simbolo, lado, lotes: Math.round(lote * 100) / 100,
        abre: new Date(t).toISOString(), cierra: new Date(cierra).toISOString(),
        precioAbre: precio, precioCierra: precio + (lado === "compra" ? 1 : -1) * puntos * b.punto,
        sl: azar() < 0.14 ? null : precio - (lado === "compra" ? 1 : -1) * 25 * b.punto, neto,
      });
      if (neto < 0) {
        t = cierra + entre(3, 45) * 60000;
        lote = azar() < 0.55 ? Math.min(lote * 2, b.lote * 4) : b.lote;
      } else {
        t = cierra + entre(40, 120) * 60000;
        simbolo = azar() < 0.6 ? "XAUUSD" : "EURUSD";
        lote = base[simbolo].lote;
      }
    }
  }
  return ops;
}
