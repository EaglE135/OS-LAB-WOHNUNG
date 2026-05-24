import { useAuth } from "./hooks/useAuth.js";
import { useListings } from "./hooks/useListings.js";
import { usePreferences } from "./hooks/usePreferences.js";
import { isCloudMode } from "./lib/supabase.js";
import { LoginScreen } from "./components/LoginScreen.jsx";
import { AppShell } from "./components/AppShell.jsx";

function App() {
  const { user, loading: authLoading, signInWithEmail, signOut } = useAuth();

  if (authLoading) {
    return (
      <div className="full-loader">
        <span className="spinner" /> &nbsp; cargando…
      </div>
    );
  }

  if (isCloudMode && !user) {
    return <LoginScreen onSignIn={signInWithEmail} />;
  }

  return <AppContent user={user} signOut={signOut} />;
}

function AppContent({ user, signOut }) {
  const { preferences, setPreferences, loaded: prefsLoaded } = usePreferences(user?.id);
  const {
    listings,
    loading,
    syncing,
    error,
    seedDemoData,
    runPipeline,
    updateStatus,
    updateNotes,
    removeListing,
    clearAll,
  } = useListings(user?.id, preferences);

  return (
    <AppShell
      user={user}
      onSignOut={signOut}
      preferences={preferences}
      setPreferences={setPreferences}
      prefsLoaded={prefsLoaded}
      listings={listings}
      loading={loading}
      syncing={syncing}
      error={error}
      onSeedDemo={seedDemoData}
      onRun={runPipeline}
      onUpdateStatus={updateStatus}
      onUpdateNotes={updateNotes}
      onHideListing={removeListing}
      onClearAll={clearAll}
    />
  );
}

export default App;
