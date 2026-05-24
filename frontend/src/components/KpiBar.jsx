export function KpiBar({ rawCount, actionableCount, loading, error }) {
  const statusLabel = error ? "Error" : loading ? "Running" : "Ready";
  const statusClass = error ? "status-error" : loading ? "status-running" : "status-ready";

  return (
    <section className="kpi-bar">
      <div className="kpi-card">
        <span>Capturadas</span>
        <strong>{rawCount}</strong>
      </div>

      <div className="kpi-card">
        <span>Activas</span>
        <strong>{actionableCount}</strong>
      </div>

      <div className={`kpi-card ${statusClass}`}>
        <span>Estado</span>
        <strong>{statusLabel}</strong>
      </div>

      <div className="kpi-card">
        <span>Modo</span>
        <strong>V9</strong>
      </div>
    </section>
  );
}
