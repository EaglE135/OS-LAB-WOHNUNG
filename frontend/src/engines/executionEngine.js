import { normalizeListings } from "./normalizer.js";
import { applyHardFilters } from "./filters.js";
import { calculateScore } from "./scoring.js";
import { buildDecisionMetadata } from "./explainability.js";
import { detectDuplicateListings } from "./fingerprint.js";

/**
 * Pipeline completo de inteligencia: limpia, deduplica, filtra, scorea, enriquece y ordena.
 */
export function runExecutionEngine(rawListings = [], preferences = {}) {
  const normalized = normalizeListings(rawListings);
  const withDupFlags = detectDuplicateListings(normalized);
  const filtered = applyHardFilters(withDupFlags, preferences);

  return filtered
    .map((listing) => {
      const { score, reasons } = calculateScore(listing, preferences);
      const enriched = { ...listing, score, score_reasons: reasons };
      return { ...enriched, decision_metadata: buildDecisionMetadata(enriched) };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, preferences.maxResults || 50);
}
