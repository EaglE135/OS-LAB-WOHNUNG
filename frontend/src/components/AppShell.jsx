import { useMemo, useState } from "react";
import { Header } from "./Header.jsx";
import { SearchParameters } from "./SearchParameters.jsx";
import { KpiBar } from "./KpiBar.jsx";
import { ListingGrid } from "./ListingGrid.jsx";
import { PipelineBoard } from "./PipelineBoard.jsx";
import { EmptyState } from "./EmptyState.jsx";
import { SetupStatusPanel } from "./setup/SetupStatusPanel.jsx";
import { SetupWizard } from "./setup/SetupWizard.jsx";
import { isCloudMode } from "../lib/supabase.js";

export function AppShell({
  user,
  onSignOut,
  preferences,
  setPreferences,
  prefsLoaded,
  listings,
  loading,
  syncing,
  error,
  onSeedDemo,
  onRun,
  onUpdateStatus,
  onUpdateNotes,
  onHideListing,
  onClearAll,
}) {
  const [wizardOpen, setWizardOpen] = useState(false);

  const visibleListings = useMemo(
    () => (listings || []).filter((l) => l.action_status !== "REJECTED"),
    [listings]
  );

  const rawCount = listings?.length || 0;
  const actionableCount = visibleListings.length;
  const handleRun = () => onRun(listings);

  return (
    <main className="app-shell">
      <Header
        user={user}
        onSignOut={onSignOut}
        syncing={syncing}
        onOpenWizard={() => setWizardOpen(true)}
      />

      {isCloudMode && (
        <SetupStatusPanel
          userId={user?.id}
          onOpenWizard={() => setWizardOpen(true)}
        />
      )}

      <SearchParameters
        preferences={preferences}
        onChange={setPreferences}
        onRun={handleRun}
        onSeedDemo={onSeedDemo}
        onClearAll={onClearAll}
        loading={syncing}
        disabled={!prefsLoaded}
        hasListings={rawCount > 0}
      />

      <KpiBar
        rawCount={rawCount}
        actionableCount={actionableCount}
        loading={loading || syncing}
        error={error}
      />

      {error && (
        <div className="banner error"><span>⚠ {error}</span></div>
      )}

      {loading ? (
        <div className="empty-card"><span className="spinner" /> &nbsp; cargando…</div>
      ) : !rawCount ? (
        <EmptyState
          title="Aún no hay ofertas"
          description={
            isCloudMode
              ? "Configura tu email y los portales para empezar a recibir alertas. O carga datos demo para probar."
              : "Carga datos demo para ver cómo funciona el pipeline."
          }
          action={
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
              {isCloudMode && (
                <button className="primary-button" onClick={() => setWizardOpen(true)}>
                  Abrir asistente
                </button>
              )}
              <button className="secondary-button" onClick={onSeedDemo}>
                Cargar datos demo
              </button>
            </div>
          }
        />
      ) : (
        <>
          <ListingGrid
            listings={visibleListings}
            onUpdateStatus={onUpdateStatus}
            onUpdateNotes={onUpdateNotes}
            onHideListing={onHideListing}
          />
          <PipelineBoard listings={visibleListings} />
        </>
      )}

      {wizardOpen && isCloudMode && (
        <SetupWizard
          user={user}
          preferences={preferences}
          onClose={() => setWizardOpen(false)}
          onConfigured={() => {}}
        />
      )}
    </main>
  );
}
