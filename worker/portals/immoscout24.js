// Parser de emails de ImmoScout24.
// Estrategia: extraer URLs de listings + intentar capturar precio/tamaño/habitaciones
// del texto. Defensivo: si algo falla, devuelve los listings con campos null.

const URL_REGEX = /https?:\/\/[^"\s<>)]*immobilienscout24\.de\/expose\/(\d+)[^"\s<>)]*/gi;

export const immoscout24Parser = {
  id: "immoscout24",
  name: "ImmoScout24",

  matches(from, subject) {
    const f = (from || "").toLowerCase();
    return f.includes("immobilienscout24") || f.includes("@is24");
  },

  parse({ html, text }) {
    const body = html || text || "";
    if (!body) return [];

    const exposeIds = new Set();
    const seenUrls = new Map();
    let m;
    while ((m = URL_REGEX.exec(body)) !== null) {
      const id = m[1];
      if (!exposeIds.has(id)) {
        exposeIds.add(id);
        seenUrls.set(id, m[0]);
      }
    }

    if (exposeIds.size === 0) return [];

    const results = [];
    const plain = stripHtml(body);

    for (const id of exposeIds) {
      const url = `https://www.immobilienscout24.de/expose/${id}`;
      const context = extractContextAround(plain, id, 600);

      results.push({
        external_id: id,
        portal_id: "immoscout24",
        portal: "ImmoScout24",
        url,
        title: extractTitle(context) || "Oferta ImmoScout24",
        address: extractAddress(context),
        warm_rent: extractPrice(context),
        size_m2: extractSize(context),
        rooms: extractRooms(context),
      });
    }

    return results;
  },
};

// ---------- helpers ----------
function stripHtml(s) {
  return s
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&euro;/g, "€")
    .replace(/&#8364;/g, "€")
    .replace(/\s+/g, " ");
}

function extractContextAround(plain, needle, span) {
  const idx = plain.indexOf(needle);
  if (idx < 0) return plain.slice(0, span);
  return plain.slice(Math.max(0, idx - span / 2), idx + span / 2);
}

function extractPrice(text) {
  const m = text.match(/(\d{1,3}(?:[.,]\d{3})*|\d+)\s*€/);
  if (!m) return null;
  return Number(m[1].replace(/[.,]/g, ""));
}

function extractSize(text) {
  const m = text.match(/(\d{1,4}(?:[.,]\d+)?)\s*m[²2]/i);
  return m ? Number(m[1].replace(",", ".")) : null;
}

function extractRooms(text) {
  const m = text.match(/(\d(?:[.,]\d)?)\s*(?:Zimmer|Zi|Räume)/i);
  return m ? Number(m[1].replace(",", ".")) : null;
}

function extractTitle(text) {
  // Heurística: primera frase capitalizada con > 12 caracteres
  const m = text.match(/([A-ZÄÖÜ][^.!\n]{12,90})/);
  return m ? m[1].trim() : null;
}

function extractAddress(text) {
  // Patrón típico alemán: "<calle>, <CP> <ciudad>" o "<ciudad>, <distrito>"
  const m = text.match(/([A-ZÄÖÜ][a-zäöüß-]+(?:\s+[A-ZÄÖÜ][a-zäöüß-]+)*),?\s*(\d{5})?\s*([A-ZÄÖÜ][a-zäöüß-]+)/);
  return m ? m[0].trim() : null;
}
