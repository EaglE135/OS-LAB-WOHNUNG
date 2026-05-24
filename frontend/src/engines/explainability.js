export function buildDecisionMetadata(listing = {}) {
  const reasons = [];
  const warnings = [];
  const strengths = [];

  if (listing.isDuplicate) warnings.push("duplicate_detected");
  if ((listing.repost_count || 0) >= 2) warnings.push("repost_detected");
  if ((listing.listing_age_days || 0) > 14) warnings.push("aging_listing");
  if ((listing.listing_age_days || 0) <= 3) strengths.push("fresh_listing");
  if ((listing.score || 0) >= 85) strengths.push("high_score");
  if ((listing.distance_km || 0) <= 5) strengths.push("excellent_location_match");
  if ((listing.warm_rent || 0) <= (listing.max_budget || Infinity)) reasons.push("within_budget");

  return { reasons, warnings, strengths };
}
