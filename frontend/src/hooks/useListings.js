import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchListings,
  insertListings,
  updateListing,
  deleteListing,
  clearAllListings,
  subscribeToListings,
} from "../api/listingsApi.js";
import { runExecutionEngine } from "../engines/executionEngine.js";
import { buildFingerprintSync } from "../engines/fingerprint.js";
import { SAMPLE_LISTINGS } from "../data/sampleListings.js";

/**
 * Hook principal: gestiona el estado de listings + sincronización.
 */
export function useListings(userId, preferences) {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState(null);
  const userIdRef = useRef(userId);
  userIdRef.current = userId;

  // -------- Carga inicial --------
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    setLoading(true);
    fetchListings(userId)
      .then((data) => {
        if (cancelled) return;
        setListings(data);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || "Error cargando listings");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [userId]);

  // -------- Realtime sync (solo cloud) --------
  useEffect(() => {
    if (!userId) return;
    const unsub = subscribeToListings(userId, (payload) => {
      setListings((current) => {
        switch (payload.eventType) {
          case "INSERT": {
            if (current.some((l) => l.id === payload.new.id)) return current;
            return [payload.new, ...current];
          }
          case "UPDATE":
            return current.map((l) => (l.id === payload.new.id ? payload.new : l));
          case "DELETE":
            return current.filter((l) => l.id !== payload.old.id);
          default:
            return current;
        }
      });
    });
    return unsub;
  }, [userId]);

  // -------- Ejecutar pipeline sobre datos crudos --------
  const runPipeline = useCallback(
    async (rawListings) => {
      if (!userId) return;
      setSyncing(true);
      setError(null);
      try {
        const enriched = runExecutionEngine(rawListings, preferences).map((l) => ({
          ...l,
          fingerprint: l.fingerprint || buildFingerprintSync(l),
        }));

        if (enriched.length) {
          await insertListings(userId, enriched);
        }
        const fresh = await fetchListings(userId);
        setListings(fresh);
      } catch (err) {
        setError(err.message || "Error ejecutando pipeline");
      } finally {
        setSyncing(false);
      }
    },
    [userId, preferences]
  );

  // -------- Cargar datos demo --------
  const seedDemoData = useCallback(async () => {
    await runPipeline(SAMPLE_LISTINGS);
  }, [runPipeline]);

  // -------- Mutaciones individuales --------
  const updateStatus = useCallback(
    async (id, action_status) => {
      // optimista
      setListings((cur) =>
        cur.map((l) => (l.id === id ? { ...l, action_status, hidden: action_status === "REJECTED" } : l))
      );
      try {
        await updateListing(userId, id, {
          action_status,
          hidden: action_status === "REJECTED",
        });
      } catch (err) {
        setError(err.message);
        // rollback: refetch
        const fresh = await fetchListings(userId);
        setListings(fresh);
      }
    },
    [userId]
  );

  const updateNotes = useCallback(
    async (id, notes) => {
      setListings((cur) => cur.map((l) => (l.id === id ? { ...l, notes } : l)));
      try {
        await updateListing(userId, id, { notes });
      } catch (err) {
        setError(err.message);
      }
    },
    [userId]
  );

  const removeListing = useCallback(
    async (id) => {
      setListings((cur) => cur.filter((l) => l.id !== id));
      try {
        await deleteListing(userId, id);
      } catch (err) {
        setError(err.message);
      }
    },
    [userId]
  );

  const clearAll = useCallback(async () => {
    if (!userId) return;
    setListings([]);
    try {
      await clearAllListings(userId);
    } catch (err) {
      setError(err.message);
    }
  }, [userId]);

  return {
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
  };
}
