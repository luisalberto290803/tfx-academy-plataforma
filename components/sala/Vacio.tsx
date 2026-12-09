// Estado vacío de una sección que todavía no tiene contenido en la plataforma.
export default function Vacio({ titulo, children, accion }: { titulo: string; children: React.ReactNode; accion?: React.ReactNode }) {
  return (
    <div style={{ border: "1px dashed var(--line-strong)", borderRadius: 16, padding: 28, background: "var(--surface)", display: "flex", flexDirection: "column", gap: 10, maxWidth: 680 }}>
      <b style={{ fontSize: 18 }}>{titulo}</b>
      <p style={{ margin: 0, color: "var(--text-2)", lineHeight: 1.6 }}>{children}</p>
      {accion}
    </div>
  );
}
