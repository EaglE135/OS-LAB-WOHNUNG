// WG-Gesucht — adapter (browser side)
//
// Email alerts: noreply@wg-gesucht.de
// Subject típico: "Neue Angebote bei WG-Gesucht"
//
// Aunque "WG" suena a piso compartido, también lista 1-Zimmer + Wohnungen completos.

export const wggesucht = {
  id: "wggesucht",
  name: "WG-Gesucht",
  color: "#0078b3",
  loginUrl: "https://www.wg-gesucht.de/index.php?action=login",
  setupHelp:
    "Filtra los resultados y luego pulsa 'Filter speichern' en la parte superior. Activa el email.",

  buildSavedSearchUrl(prefs) {
    // WG-Gesucht usa city IDs, no nombres. Sin geocoder usamos búsqueda por nombre.
    const city = encodeURIComponent(prefs.city || "Frankfurt");

    // categories: 0=WG, 1=1-Zimmer, 2=Wohnung, 3=Haus
    const categories = "1,2,3";

    const params = new URLSearchParams({
      "category": categories,
      "rent_type": "0", // 0 = monatlich
      "price_l": String(prefs.minRent || 0),
      "price_b": String(prefs.maxRent || 9999),
      "wohnflaeche_l": String(prefs.minSize || 0),
      "wohnflaeche_b": String(prefs.maxSize || 999),
      "zimmer_l": String(prefs.minRooms || 1),
      "zimmer_b": String(prefs.maxRooms || 6),
    });

    return `https://www.wg-gesucht.de/wohnungen-in-${city}.html?${params.toString()}`;
  },
};
