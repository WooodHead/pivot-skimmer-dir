export function MissingPage() {
  return (
    <main className="ps-main" style={{ textAlign: "center", paddingTop: 72 }}>
      <div className="ps-panel" style={{ maxWidth: 460, margin: "0 auto" }}>
        <h1 style={{ fontSize: 28, color: "var(--ps-navy)", marginBottom: 12 }}>Page not found</h1>
        <p style={{ color: "var(--ps-ink-muted)", marginBottom: 20 }}>The requested page does not exist on PivotSkimmer.</p>
        <a href="/" className="ps-btn ps-btn-vermilion">Return to directory</a>
      </div>
    </main>
  );
}
