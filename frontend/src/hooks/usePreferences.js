import { useCallback, useEffect, useRef, useState } from "react";
import { fetchPreferences, savePreferences } from "../api/listingsApi.js";
import { APP_CONFIG } from "../config/appConfig.js";

export function usePreferences(userId) {
  const [preferences, setPreferences] = useState(APP_CONFIG.defaultPreferences);
  const [loaded, setLoaded] = useState(false);
  const saveTimer = useRef(null);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    fetchPreferences(userId, APP_CONFIG.defaultPreferences)
      .then((p) => {
        if (cancelled) return;
        setPreferences(p);
        setLoaded(true);
      })
      .catch(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => { cancelled = true; };
  }, [userId]);

  // Debounce: guarda 600 ms después de la última edición.
  const update = useCallback(
    (next) => {
      setPreferences(next);
      if (!userId) return;
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        savePreferences(userId, next).catch((err) =>
          console.error("Pref save failed", err)
        );
      }, 600);
    },
    [userId]
  );

  return { preferences, setPreferences: update, loaded };
}
