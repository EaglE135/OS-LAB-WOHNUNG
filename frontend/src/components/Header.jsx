import { isCloudMode } from "../lib/supabase.js";

export function Header({ user, onSignOut, syncing, onOpenWizard }) {
  const modeLabel = isCloudMode ? "cloud" : "demo";
  const modeText = isCloudMode ? "SYNC" : "DEMO";

  return (
    <header className="header">
      <div className="brand-mark">W</div>

      <div className="header-title">
        <h1>Wohnung Admin OS</h1>
        <p>V10 · auto · multi-device</p>
      </div>

      <div className="header-actions">
        <span className={`mode-pill ${modeLabel}`}>
          {syncing && <span className="spinner" style={{ width: 9, height: 9, marginRight: 4 }} />}
          {modeText}
        </span>

        {isCloudMode && onOpenWizard && (
          <button className="ghost-button" onClick={onOpenWizard} title="Configuración">
            ⚙
          </button>
        )}

        {isCloudMode && user?.email && (
          <>
            <span className="user-pill" title={user.email}>{user.email}</span>
            <button className="ghost-button" onClick={onSignOut} title="Cerrar sesión">
              Salir
            </button>
          </>
        )}
      </div>
    </header>
  );
}
