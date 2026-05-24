import { HARDCORE_CONFIG } from "./config.js";

export function calculateAgeDays(createdAt) {
  if (!createdAt) return 999;
  const created = new Date(createdAt);
  if (Number.isNaN(created.getTime())) return 999;
  const diffMs = Date.now() - created.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

export function isFreshListing(listing) {
  const stored = Number(listing.listing_age_days);
  if (Number.isFinite(stored) && stored > 0) {
    return stored <= HARDCORE_CONFIG.MAX_AGE_DAYS;
  }
  const ageDays = calculateAgeDays(
    listing.first_seen_at || listing.created_at || listing.published_at
  );
  return ageDays <= HARDCORE_CONFIG.MAX_AGE_DAYS;
}
