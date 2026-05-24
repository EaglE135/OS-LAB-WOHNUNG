/**
 * Fingerprint para detectar duplicados.
 * Hash SHA-256 vía Web Crypto (compatible con navegador).
 * Si Web Crypto no está disponible, fallback a string join.
 */

function normalizeText(text = "") {
  return String(text || "")
    .toLowerCase()
    .replace(/[^\w\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function fingerprintSource(listing) {
  return [
    normalizeText(listing.title),
    normalizeText(listing.address),
    listing.size_m2 || "",
    listing.rooms || "",
    listing.warm_rent || "",
  ].join("|");
}

async function sha256Hex(input) {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const data = new TextEncoder().encode(input);
    const hash = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(hash))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  // fallback no criptográfico (sirve solo para deduplicar dentro de la misma sesión)
  let h = 0;
  for (let i = 0; i < input.length; i += 1) {
    h = (h << 5) - h + input.charCodeAt(i);
    h |= 0;
  }
  return `fb_${h.toString(16)}`;
}

export async function buildFingerprint(listing) {
  return sha256Hex(fingerprintSource(listing));
}

/**
 * Versión síncrona: usa el source crudo como fingerprint.
 * Suficiente para dedup en memoria sin async.
 */
export function buildFingerprintSync(listing) {
  return fingerprintSource(listing);
}

export function detectDuplicateListings(listings = []) {
  const seen = new Map();
  return listings.map((listing) => {
    const fp = buildFingerprintSync(listing);
    if (seen.has(fp)) {
      return { ...listing, isDuplicate: true, duplicateOf: seen.get(fp), fingerprint: fp };
    }
    seen.set(fp, listing.id);
    return { ...listing, isDuplicate: false, fingerprint: fp };
  });
}
