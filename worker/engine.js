// Versión Node de los motores. Lógica idéntica al frontend.
import crypto from "node:crypto";

export const HARDCORE_CONFIG = {
  MAX_AGE_DAYS: 30,
  HIDE_OUT_OF_BUDGET: true,
  HIDE_OUT_OF_RADIUS: true,
  HIDE_OLD_LISTINGS: false, // emails recién llegados, no aplicar
  MAX_REPOST_COUNT: 3,
};

export function buildFingerprint(listing) {
  const src = [
    String(listing.title || "").toLowerCase().replace(/[^\w\s]/g, "").trim(),
    String(listing.address || "").toLowerCase().replace(/[^\w\s]/g, "").trim(),
    listing.size_m2 || "",
    listing.rooms || "",
    listing.warm_rent || "",
  ].join("|");
  return crypto.createHash("sha256").update(src).digest("hex");
}

export function shouldHideListing(listing, prefs = {}) {
  const minRent = prefs.min_rent ?? 0;
  const maxRent = prefs.max_rent ?? Infinity;
  const minSize = prefs.min_size ?? 0;
  const maxSize = prefs.max_size ?? Infinity;
  const minRooms = prefs.min_rooms ?? 0;
  const maxRooms = prefs.max_rooms ?? Infinity;

  const rent = Number(listing.warm_rent || 0);
  const size = Number(listing.size_m2 || 0);
  const rooms = Number(listing.rooms || 0);

  // Solo filtramos si tenemos el dato. Si está null, lo dejamos pasar.
  if (rent > 0 && (rent < minRent || rent > maxRent)) return true;
  if (size > 0 && (size < minSize || size > maxSize)) return true;
  if (rooms > 0 && (rooms < minRooms || rooms > maxRooms)) return true;
  return false;
}

export function calculateScore(listing, prefs = {}) {
  let score = 100;
  const reasons = [];

  const rent = Number(listing.warm_rent || 0);
  const size = Number(listing.size_m2 || 0);
  const maxRent = prefs.max_rent ?? 1200;
  const minSize = prefs.min_size ?? 35;

  if (rent > 0 && maxRent > 0) {
    const r = rent / maxRent;
    if (r < 0.75) { score += 5; reasons.push("+5 precio bajo el presupuesto"); }
    else if (r > 0.95) { score -= 5; reasons.push("-5 cerca del techo de presupuesto"); }
  }
  if (size > 0 && minSize > 0 && size >= minSize * 1.3) {
    score += 5; reasons.push("+5 tamaño generoso");
  }

  // Falta de datos = penalización suave
  if (!listing.address) { score -= 5; reasons.push("-5 sin dirección"); }
  if (!listing.warm_rent) { score -= 10; reasons.push("-10 sin precio"); }
  if (!listing.size_m2) { score -= 5; reasons.push("-5 sin tamaño"); }

  return { score: Math.max(0, Math.min(100, Math.round(score))), reasons };
}
