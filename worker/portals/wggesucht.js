const URL_REGEX = /https?:\/\/[^"\s<>)]*wg-gesucht\.de\/[^"\s<>)]*?\.(\d+)\.\d+\.\d+\.\d+\.html/gi;

export const wggesuchtParser = {
  id: "wggesucht",
  name: "WG-Gesucht",

  matches(from) {
    return (from || "").toLowerCase().includes("wg-gesucht");
  },

  parse({ html, text }) {
    const body = html || text || "";
    if (!body) return [];
    const ids = new Set(); const urls = new Map();
    let m;
    while ((m = URL_REGEX.exec(body)) !== null) { ids.add(m[1]); urls.set(m[1], m[0]); }
    if (!ids.size) return [];

    const plain = stripHtml(body);
    const out = [];
    for (const id of ids) {
      const ctx = extractContext(plain, id, 600);
      out.push({
        external_id: id,
        portal_id: "wggesucht",
        portal: "WG-Gesucht",
        url: urls.get(id),
        title: extractTitle(ctx) || "Oferta WG-Gesucht",
        address: extractAddress(ctx),
        warm_rent: extractPrice(ctx),
        size_m2: extractSize(ctx),
        rooms: extractRooms(ctx),
      });
    }
    return out;
  },
};

function stripHtml(s) {
  return s
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&amp;|&euro;|&#8364;/g, (s) => ({ "&nbsp;": " ", "&amp;": "&", "&euro;": "€", "&#8364;": "€" }[s] || ""))
    .replace(/\s+/g, " ");
}
function extractContext(t, n, span) { const i = t.indexOf(n); if (i < 0) return t.slice(0, span); return t.slice(Math.max(0, i - span/2), i + span/2); }
function extractPrice(t) { const m = t.match(/(\d{1,3}(?:[.,]\d{3})*|\d+)\s*€/); return m ? Number(m[1].replace(/[.,]/g, "")) : null; }
function extractSize(t)  { const m = t.match(/(\d{1,4}(?:[.,]\d+)?)\s*m[²2]/i); return m ? Number(m[1].replace(",", ".")) : null; }
function extractRooms(t) { const m = t.match(/(\d(?:[.,]\d)?)\s*(?:Zimmer|Zi)/i); return m ? Number(m[1].replace(",", ".")) : null; }
function extractTitle(t) { const m = t.match(/([A-ZÄÖÜ][^.!\n]{12,90})/); return m ? m[1].trim() : null; }
function extractAddress(t) {
  const m = t.match(/([A-ZÄÖÜ][a-zäöüß-]+),?\s*(\d{5})?\s*([A-ZÄÖÜ][a-zäöüß-]+)/);
  return m ? m[0].trim() : null;
}
