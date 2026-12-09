export default function Home() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: 20,
        maxWidth: 760,
        margin: "0 auto",
        padding: "48px 24px",
        animation: "up .48s cubic-bezier(.16,1,.3,1) both",
      }}
    >
      <span style={{ fontWeight: 600, fontSize: 14, color: "var(--gold)" }}>TFX Academy</span>
      <h1 style={{ margin: 0, fontSize: "clamp(34px, 5vw, 56px)", lineHeight: 1.05 }}>
        La nueva sala está <span style={{ color: "var(--gold)" }}>en construcción</span>
      </h1>
      <p style={{ margin: 0, fontSize: 18, lineHeight: 1.6, color: "var(--text-2)" }}>
        Terminal macro, academia, ideas de trading y comunidad en un solo lugar.
      </p>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <a className="btn" href="/acceso">
          Entrar a mi cuenta
        </a>
        <a href="https://tfxmacrotrading.com" style={{ alignSelf: "center", fontWeight: 600 }}>
          Ir a la sala actual
        </a>
      </div>
      <p className="aviso-riesgo" style={{ margin: "24px 0 0" }}>
        El trading de divisas, materias primas e índices con CFDs implica alto riesgo y puede causar la
        pérdida de todo o parte del capital. Los resultados pasados no garantizan resultados futuros.
        Contenido educativo, no asesoría de inversión personalizada.
      </p>
    </main>
  );
}
