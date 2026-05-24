function cleanText(value = "") {
  return String(value || "")
    .toLowerCase()
    .replace(/&amp;/g, "and")
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeListing(raw = {}) {
  const warmRent = Number(raw.warm_rent ?? raw.price ?? raw.rent ?? 0) || 0;
  const sizeM2 = Number(raw.size_m2 ?? raw.size ?? raw.area ?? 0) || 0;
  const rooms = Number(raw.rooms ?? raw.room_count ?? 0) || 0;
  const distance = Number(raw.distance_km ?? raw.distanceKm ?? raw.distance ?? 0) || 0;
  const ageDays = Number(raw.listing_age_days ?? raw.age_days ?? 0) || 0;
  const repostCount = Number(raw.repost_count ?? 0) || 0;

  return {
    ...raw,
    portal: raw.portal || raw.source || "unknown",
    title: raw.title || raw.name || "untitled",
    address: raw.address || raw.location || null,
    city: raw.city || null,

    warm_rent: warmRent,
    cold_rent: Number(raw.cold_rent ?? 0) || 0,
    size_m2: sizeM2,
    rooms,

    distance_km: distance,
    listing_age_days: ageDays,
    repost_count: repostCount,
    score: Number(raw.score ?? 0) || 0,

    title_normalized: cleanText(raw.title || raw.name),
    address_normalized: cleanText(raw.address || raw.location),
    portal_normalized: cleanText(raw.portal || raw.source),
    city_normalized: cleanText(raw.city),

    fingerprint_source: [
      cleanText(raw.title || raw.name),
      cleanText(raw.address || raw.location),
      warmRent,
      sizeM2,
      rooms,
    ].join("|"),

    url: raw.url || raw.expose_url || raw.link || null,
    expose_url: raw.expose_url || raw.url || raw.link || null,

    created_at: raw.created_at || new Date().toISOString(),
    first_seen_at: raw.first_seen_at || new Date().toISOString(),
  };
}

export function normalizeListings(listings = []) {
  return listings.map(normalizeListing);
}
