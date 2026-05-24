import { useEffect, useState } from "react";
import { PORTALS } from "../../portals/index.js";
import {
  fetchEmailAccount,
  fetchPortalConfigurations,
  fetchTelegramSettings,
} from "../../api/setupApi.js";

/**
 * Compact status panel. Shows email + portals + telegram state.
 * Click anywhere → opens wizard.
 */
export function SetupStatusPanel({ userId, onOpenWizard }) {
  const [emailAccount, setEmailAccount] = useState(null);
  const [portals, setPortals] = useState([]);
  const [telegram, setTelegram] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    Promise.all([
      fetchEmailAccount(userId),
      fetchPortalConfigurations(userId),
      fetchTelegramSettings(userId),
    ]).then(([e, p, t]) => {
      if (cancelled) return;
      setEmailAccount(e);
      setPortals(p || []);
      setTelegram(t);
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [userId]);

  if (loading) return null;

  const portalsDone = portals.filter((p) => p.is_configured).length;
  const totalPortals = PORTALS.length;

  const isFullySetUp = emailAccount?.email && portalsDone === totalPortals;
  const emailStatus = emailAccount?.status === "connected"
    ? "✓"
    : emailAccount?.email
      ? "⌛"
      : "✗";

  return (
    <section className="panel setup-panel" onClick={onOpenWizard} role="button" tabIndex={0}>
      <div className="setup-panel-row">
        <span className="eyebrow">Sistema</span>
        <span className={`setup-badge ${isFullySetUp ? "ok" : "pending"}`}>
          {isFullySetUp ? "✓ Activo" : "Configuración pendiente"}
        </span>
      </div>

      <div className="setup-chips">
        <span className="setup-chip">
          <span className={`chip-dot ${emailAccount?.email ? "ok" : "off"}`} />
          Email {emailStatus}
        </span>
        <span className="setup-chip">
          <span className={`chip-dot ${portalsDone === totalPortals ? "ok" : portalsDone > 0 ? "partial" : "off"}`} />
          Portales {portalsDone}/{totalPortals}
        </span>
        <span className="setup-chip">
          <span className={`chip-dot ${telegram?.enabled ? "ok" : "off"}`} />
          Telegram {telegram?.enabled ? "✓" : "—"}
        </span>
      </div>

      {emailAccount?.last_error && (
        <div className="banner error" style={{ marginTop: 10, marginBottom: 0 }}>
          ⚠ Error de email: {emailAccount.last_error}
        </div>
      )}

      <p className="setup-hint">Click para abrir el asistente</p>
    </section>
  );
}
