const FIELDS = [
  { key: "city",       label: "Ciudad",       type: "text",   width: "1.4fr" },
  { key: "radiusKm",   label: "Radio (km)",   type: "number" },
  { key: "minRent",    label: "Min €",        type: "number" },
  { key: "maxRent",    label: "Max €",        type: "number" },
  { key: "minSize",    label: "Min m²",       type: "number" },
  { key: "maxSize",    label: "Max m²",       type: "number" },
  { key: "minRooms",   label: "Min Zi",       type: "number", step: 0.5 },
  { key: "maxRooms",   label: "Max Zi",       type: "number", step: 0.5 },
  { key: "maxResults", label: "Resultados",   type: "number" },
];

export function SearchParameters({
  preferences,
  onChange,
  onRun,
  onSeedDemo,
  onClearAll,
  loading,
  disabled,
  hasListings,
}) {
  function update(key, value) {
    const parsed =
      FIELDS.find((f) => f.key === key)?.type === "number"
        ? value === "" ? "" : Number(value)
        : value;
    onChange({ ...preferences, [key]: parsed });
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <span className="eyebrow">Suchparameter</span>
          <p style={{ margin: "4px 0 0", color: "var(--muted)", fontSize: 13 }}>
            {preferences.city} · {preferences.radiusKm} km · €
            {preferences.minRent}–{preferences.maxRent} · {preferences.minSize}–
            {preferences.maxSize} m² · {preferences.minRooms}–{preferences.maxRooms} Zi
          </p>
        </div>
      </div>

      <div className="search-grid">
        {FIELDS.map((f) => (
          <label key={f.key}>
            <span className="field-label">{f.label}</span>
            <input
              type={f.type}
              inputMode={f.type === "number" ? "decimal" : "text"}
              step={f.step}
              value={preferences[f.key] ?? ""}
              onChange={(e) => update(f.key, e.target.value)}
              disabled={disabled}
            />
          </label>
        ))}
      </div>

      <div className="search-actions">
        <button className="primary-button" onClick={onRun} disabled={loading || disabled || !hasListings}>
          {loading && <span className="spinner" />}
          {loading ? "Procesando…" : "Re-ejecutar pipeline"}
        </button>

        <button className="secondary-button" onClick={onSeedDemo} disabled={loading || disabled}>
          + Cargar datos demo
        </button>

        {hasListings && (
          <button className="danger-button" onClick={() => {
            if (window.confirm("¿Borrar todas las ofertas? Esta acción no se puede deshacer.")) onClearAll();
          }} disabled={loading || disabled}>
            Borrar todo
          </button>
        )}
      </div>
    </section>
  );
}
