import { HARDCORE_CONFIG } from "./config.js";

/**
 * Decide si un listing debe ocultarse según preferencias del usuario.
 * Distinto del antiguo: ahora respeta minRent, minSize, minRooms también.
 */
export function shouldHideListing(listing, preferences = {}) {
  const minRent = preferences.minRent ?? 0;
  const maxRent = preferences.maxRent ?? Infinity;
  const minSize = preferences.minSize ?? 0;
  const maxSize = preferences.maxSize ?? Infinity;
  const minRooms = preferences.minRooms ?? 0;
  const maxRooms = preferences.maxRooms ?? Infinity;
  const maxRadiusKm = preferences.radiusKm ?? HARDCORE_CONFIG.DEFAULT_RADIUS_KM;

  const rent = Number(listing.warm_rent || 0);
  const size = Number(listing.size_m2 || 0);
  const rooms = Number(listing.rooms || 0);
  const distance = Number(listing.distance_km || 0);
  const age = Number(listing.listing_age_days || 0);

  if (HARDCORE_CONFIG.HIDE_OUT_OF_BUDGET) {
    if (rent > 0 && (rent < minRent || rent > maxRent)) return true;
  }

  if (size > 0 && (size < minSize || size > maxSize)) return true;
  if (rooms > 0 && (rooms < minRooms || rooms > maxRooms)) return true;

  if (HARDCORE_CONFIG.HIDE_OUT_OF_RADIUS && distance > maxRadiusKm) {
    return true;
  }

  if (HARDCORE_CONFIG.HIDE_OLD_LISTINGS && age > HARDCORE_CONFIG.MAX_AGE_DAYS) {
    return true;
  }

  if (!listing.address || String(listing.address).toLowerCase().includes("prüfen")) {
    return true;
  }

  if (HARDCORE_CONFIG.ENABLE_REPOST_DETECTION && Number(listing.repost_count || 0) >= HARDCORE_CONFIG.MAX_REPOST_COUNT) {
    return true;
  }

  return false;
}

export function applyHardFilters(listings = [], preferences = {}) {
  return listings.filter((listing) => !shouldHideListing(listing, preferences));
}
