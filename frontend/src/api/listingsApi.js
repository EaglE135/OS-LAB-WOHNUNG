import { supabase, isCloudMode } from "../lib/supabase.js";

const LOCAL_LISTINGS_KEY = "wohnung_listings_v9";
const LOCAL_PREFS_KEY = "wohnung_preferences_v9";

// =========================================================
//                   MODO LOCAL (localStorage)
// =========================================================

function readLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeLocal(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error("localStorage write failed", err);
  }
}

function genId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `loc_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

// =========================================================
//                       API PÚBLICA
// =========================================================

export async function fetchListings(userId) {
  if (!isCloudMode) {
    return readLocal(LOCAL_LISTINGS_KEY, []);
  }
  const { data, error } = await supabase
    .from("listings")
    .select("*")
    .eq("user_id", userId)
    .order("score", { ascending: false })
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function insertListings(userId, listings) {
  if (!isCloudMode) {
    const existing = readLocal(LOCAL_LISTINGS_KEY, []);
    const fpExisting = new Set(existing.map((l) => l.fingerprint).filter(Boolean));
    const toAdd = listings
      .filter((l) => !l.fingerprint || !fpExisting.has(l.fingerprint))
      .map((l) => ({
        id: l.id || genId(),
        action_status: l.action_status || "NEW",
        notes: l.notes || "",
        hidden: false,
        priority: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        ...l,
      }));
    const next = [...existing, ...toAdd];
    writeLocal(LOCAL_LISTINGS_KEY, next);
    return toAdd;
  }

  // Cloud: dedupe contra lo existente por fingerprint
  const fps = listings.map((l) => l.fingerprint).filter(Boolean);
  let existingFps = new Set();
  if (fps.length) {
    const { data: existing } = await supabase
      .from("listings")
      .select("fingerprint")
      .eq("user_id", userId)
      .in("fingerprint", fps);
    existingFps = new Set((existing || []).map((e) => e.fingerprint));
  }

  const rows = listings
    .filter((l) => !l.fingerprint || !existingFps.has(l.fingerprint))
    .map((l) => ({
      user_id: userId,
      external_id: l.external_id ?? null,
      portal: l.portal || "unknown",
      url: l.url ?? null,
      title: l.title || "untitled",
      address: l.address ?? null,
      city: l.city ?? null,
      warm_rent: l.warm_rent ?? null,
      cold_rent: l.cold_rent ?? null,
      size_m2: l.size_m2 ?? null,
      rooms: l.rooms ?? null,
      distance_km: l.distance_km ?? null,
      listing_age_days: l.listing_age_days ?? 0,
      repost_count: l.repost_count ?? 0,
      action_status: l.action_status || "NEW",
      notes: l.notes || "",
      priority: l.priority ?? 0,
      hidden: l.hidden ?? false,
      score: l.score ?? 0,
      fingerprint: l.fingerprint ?? null,
    }));

  if (!rows.length) return [];

  const { data, error } = await supabase
    .from("listings")
    .insert(rows)
    .select();
  if (error) throw error;
  return data || [];
}

export async function updateListing(userId, id, patch) {
  const updated_at = new Date().toISOString();
  if (!isCloudMode) {
    const all = readLocal(LOCAL_LISTINGS_KEY, []);
    const next = all.map((l) => (l.id === id ? { ...l, ...patch, updated_at } : l));
    writeLocal(LOCAL_LISTINGS_KEY, next);
    return next.find((l) => l.id === id) || null;
  }
  const { data, error } = await supabase
    .from("listings")
    .update(patch)
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteListing(userId, id) {
  if (!isCloudMode) {
    const all = readLocal(LOCAL_LISTINGS_KEY, []);
    writeLocal(LOCAL_LISTINGS_KEY, all.filter((l) => l.id !== id));
    return;
  }
  const { error } = await supabase
    .from("listings")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function clearAllListings(userId) {
  if (!isCloudMode) {
    writeLocal(LOCAL_LISTINGS_KEY, []);
    return;
  }
  const { error } = await supabase
    .from("listings")
    .delete()
    .eq("user_id", userId);
  if (error) throw error;
}

// ---------------------- Preferences ----------------------

export async function fetchPreferences(userId, fallback) {
  if (!isCloudMode) {
    return readLocal(LOCAL_PREFS_KEY, fallback);
  }
  const { data, error } = await supabase
    .from("user_preferences")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return fallback;
  // mapeamos snake_case → camelCase
  return {
    city: data.city,
    radiusKm: data.radius_km,
    minRent: data.min_rent,
    maxRent: data.max_rent,
    minSize: data.min_size,
    maxSize: data.max_size,
    minRooms: Number(data.min_rooms),
    maxRooms: Number(data.max_rooms),
    maxResults: data.max_results,
  };
}

export async function savePreferences(userId, prefs) {
  if (!isCloudMode) {
    writeLocal(LOCAL_PREFS_KEY, prefs);
    return prefs;
  }
  const row = {
    user_id: userId,
    city: prefs.city,
    radius_km: prefs.radiusKm,
    min_rent: prefs.minRent,
    max_rent: prefs.maxRent,
    min_size: prefs.minSize,
    max_size: prefs.maxSize,
    min_rooms: prefs.minRooms,
    max_rooms: prefs.maxRooms,
    max_results: prefs.maxResults,
  };
  const { error } = await supabase
    .from("user_preferences")
    .upsert(row, { onConflict: "user_id" });
  if (error) throw error;
  return prefs;
}

// ---------------------- Realtime ------------------------

export function subscribeToListings(userId, onChange) {
  if (!isCloudMode) return () => {};
  const channel = supabase
    .channel(`listings:${userId}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "listings", filter: `user_id=eq.${userId}` },
      (payload) => onChange(payload)
    )
    .subscribe();
  return () => { supabase.removeChannel(channel); };
}
