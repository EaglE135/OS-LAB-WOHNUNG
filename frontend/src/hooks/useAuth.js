import { useEffect, useState, useCallback } from "react";
import { supabase, isCloudMode } from "../lib/supabase.js";

/**
 * Hook de autenticación.
 * En modo cloud: usa Supabase magic link.
 * En modo local: simula un usuario único "local-user" sin auth.
 */
export function useAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isCloudMode) {
      setUser({ id: "local-user", email: "local@demo" });
      setLoading(false);
      return;
    }

    let cancelled = false;
    supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      setUser(data.session?.user ?? null);
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  const signInWithEmail = useCallback(async (email) => {
    if (!isCloudMode) return { ok: true };
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin },
    });
    if (error) throw error;
    return { ok: true };
  }, []);

  const signOut = useCallback(async () => {
    if (!isCloudMode) return;
    await supabase.auth.signOut();
  }, []);

  return { user, loading, signInWithEmail, signOut };
}
