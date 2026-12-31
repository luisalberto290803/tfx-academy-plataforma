import { region, type Idioma } from "@/lib/idioma";

// Velas diarias en el estilo de la guía: llena si cierra arriba, hueca si cierra abajo.
function Dibujo({ filas, w, h, alt, idioma, clase, nivel }: { filas: number[][]; w: number; h: number; alt: string; idioma: Idioma; clase: string; nivel?: boolean }) {
  const lo = Math.min(...filas.map((f) => f[3]));
  const hi = Math.max(...filas.map((f) => f[2]));
  const bruto = (hi - lo) / 4;
  const base = 10 ** Math.floor(Math.log10(bruto));
  const paso = ([1, 2, 5].find((k) => k * base >= bruto) ?? 10) * base;
  const dec = Math.max(0, -Math.floor(Math.log10(paso)));
  const q = (w - 76) / filas.length;
  const Y = (v: number) => 10 + (h - 42) * (1 - (v - lo) / (hi - lo || 1));
  const marcas: number[] = [];
  for (let v = Math.ceil(lo / paso) * paso; v < hi; v += paso) marcas.push(v);
  const fecha = (d: number) => new Date(Date.UTC(Math.floor(d / 1e4), (Math.floor(d / 100) % 100) - 1, d % 100)).toLocaleDateString(region(idioma), { day: "numeric", month: "short", timeZone: "UTC" });
  const cada = Math.ceil(70 / q);
  const cierre = filas[filas.length - 1][4];
  const yc = Y(cierre);
  const cifra = (v: number, d: number) => v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={alt} className={clase} style={{ display: "block", width: "100%", height: "auto" }}>
      {marcas.filter((v) => !nivel || Math.abs(Y(v) - yc) > 20).map((v) => (
        <g key={v}>
          <path d={`M4 ${Y(v).toFixed(1)}H${w - 68}`} stroke="var(--line)" />
          <text x={w - 60} y={Y(v) + 5} fontSize="14" fill="var(--muted)">
            {cifra(v, dec)}
          </text>
        </g>
      ))}
      {filas.map(([d, a, b, c, e], i) => {
        const x = 8 + q * i + q / 2;
        const sube = e >= a;
        const y1 = Y(Math.max(a, e));
        const borde = sube ? "var(--vela)" : "var(--hueca-b)";
        return (
          <g key={d}>
            <path d={`M${x.toFixed(1)} ${Y(b).toFixed(1)}V${Y(c).toFixed(1)}`} stroke={borde} strokeWidth="1.5" />
            <rect x={(x - q * 0.33).toFixed(1)} y={y1.toFixed(1)} width={(q * 0.66).toFixed(1)} height={Math.max(2, Y(Math.min(a, e)) - y1).toFixed(1)} fill={sube ? "var(--vela)" : "var(--hueca)"} stroke={borde} strokeWidth="1.5" />
            {i % cada === 1 && x < w - 90 && (
              <text x={x} y={h - 6} textAnchor="middle" fontSize="14" fill="var(--muted)">
                {fecha(d)}
              </text>
            )}
          </g>
        );
      })}
      {nivel && (
        <g>
          <path d={`M4 ${yc.toFixed(1)}H${w - 66}`} stroke="var(--gold)" strokeDasharray="3 5" />
          <rect x={w - 66} y={yc - 13} width="64" height="26" rx="13" fill="var(--sel)" />
          <text x={w - 34} y={yc + 5} textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--on-sel)">
            {cifra(cierre, dec)}
          </text>
        </g>
      )}
    </svg>
  );
}

export default function Velas({ filas, w = 640, h = 230, alt, idioma, nivel }: { filas: number[][]; w?: number; h?: number; alt: string; idioma: Idioma; nivel?: boolean }) {
  if (filas.length < 6) return null;
  return (
    <>
      <Dibujo filas={filas} w={w} h={h} alt={alt} idioma={idioma} clase="solo-ancho" nivel={nivel} />
      <Dibujo filas={filas.slice(-16)} w={350} h={240} alt={alt} idioma={idioma} clase="solo-cel" nivel={nivel} />
    </>
  );
}
