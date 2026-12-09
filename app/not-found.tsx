import Tema from "@/components/Tema";

export default function NoExiste() {
  return (
    <main style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "48px 24px", boxSizing: "border-box", position: "relative" }}>
      <div style={{ position: "absolute", top: 20, right: 24 }}>
        <Tema />
      </div>
      <div style={{ maxWidth: 560, display: "flex", flexDirection: "column", gap: 18, animation: "up .48s cubic-bezier(.16,1,.3,1) both" }}>
        <span style={{ fontWeight: 700, fontSize: 96, lineHeight: 1, color: "var(--gold-mid)" }}>404</span>
        <h1 style={{ margin: 0, fontSize: "clamp(28px, 3.4vw, 42px)", lineHeight: 1.1 }}>
          Esta página <span style={{ color: "var(--gold)" }}>no existe</span>
        </h1>
        <p style={{ margin: 0, fontSize: 17, lineHeight: 1.6, color: "var(--text-2)" }}>
          Puede que el enlace esté mal escrito o que la página se haya movido. Desde aquí puedes volver a lo importante.
        </p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <a className="btn" href="/inicio">
            Ir a mi inicio
          </a>
          <a className="btn2" href="/">
            Página principal
          </a>
        </div>
      </div>
    </main>
  );
}
