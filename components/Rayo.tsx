// Rayo oficial de TFX (guía de identidad 2027). Uno por pantalla: dorado de noche, dorado oscuro de día.
export const RAYO_PATH = "M160 2 L24 82 L71 121 Q77 127 72 134 L4 223 L144 131 L97 92 Q91 86 96 79 Z";

export default function Rayo({ ancho = 22, color = "var(--gold)" }: { ancho?: number; color?: string }) {
  return (
    <svg width={ancho} height={Math.round(ancho * 1.4)} viewBox="-1.5 -3.5 167 233" aria-hidden="true">
      <path d={RAYO_PATH} fill={color} />
    </svg>
  );
}
