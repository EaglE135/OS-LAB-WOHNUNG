/**
 * Calcula un score 0-100 con razones explicables.
 * Mejora vs versión anterior: usa preferencias del usuario para
 * scorear distancia y precio relativos, no solo penalizaciones absolutas.
 */
export function calculateScore(listing, preferences = {}) {
  let score = 100;
  const reasons = [];

  const ageDays = Number(listing.listing_age_days || 0);
  const repostCount = Number(listing.repost_count || 0);
  const rent = Number(listing.warm_rent || 0);
  const size = Number(listing.size_m2 || 0);
  const distance = Number(listing.distance_km || 0);

  const maxRent = preferences.maxRent ?? 1200;
  const minSize = preferences.minSize ?? 35;
  const maxRadius = preferences.radiusKm ?? 25;

  // Edad
  if (ageDays > 0) {
    const penalty = Math.min(20, Math.round(ageDays * 0.8));
    score -= penalty;
    if (penalty >= 5) reasons.push(`-${penalty} listing antiguo (${ageDays}d)`);
    if (ageDays <= 3) reasons.push("+ fresco");
  }

  // Repost
  if (repostCount > 0) {
    const penalty = Math.min(30, repostCount * 10);
    score -= penalty;
    reasons.push(`-${penalty} repost detectado (${repostCount}x)`);
  }

  // Precio relativo (cuanto más por debajo del max, mejor)
  if (rent > 0 && maxRent > 0) {
    const ratio = rent / maxRent;
    if (ratio < 0.75) {
      score += 5;
      reasons.push("+5 precio bajo el presupuesto");
    } else if (ratio > 0.95) {
      score -= 5;
      reasons.push("-5 cerca del techo de presupuesto");
    }
  }

  // Tamaño relativo
  if (size > 0 && minSize > 0) {
    if (size >= minSize * 1.3) {
      score += 5;
      reasons.push("+5 tamaño generoso");
    }
  }

  // Distancia
  if (distance > 0 && maxRadius > 0) {
    if (distance <= maxRadius * 0.3) {
      score += 5;
      reasons.push("+5 muy cerca");
    } else if (distance > maxRadius * 0.8) {
      score -= 5;
      reasons.push("-5 cerca del límite de radio");
    }
  }

  // Dirección verificada
  if (!listing.address || String(listing.address).toLowerCase().includes("prüfen")) {
    score -= 20;
    reasons.push("-20 dirección sin verificar");
  }

  return {
    score: Math.max(0, Math.min(100, Math.round(score))),
    reasons,
  };
}
