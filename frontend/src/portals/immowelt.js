// Immowelt — adapter (browser side)
//
// Email alerts: service@immowelt.de
// Subject típico: "Neue Angebote für deinen Suchagenten"

export const immowelt = {
  id: "immowelt",
  name: "Immowelt",
  color: "#f87a16",
  loginUrl: "https://login.immowelt.de/login",
  setupHelp:
    "En la página de resultados, pulsa 'Suchagent erstellen' y activa el email diario.",

  buildSavedSearchUrl(prefs) {
    const city = encodeURIComponent(prefs.city || "Alzenau");

    const params = new URLSearchParams({
      "d": "true",
      "sd": "DESC",
      "sf": "TIMESTAMP",
      "sp": "1",
      "prmin": String(prefs.minRent || 0),
      "prmax": String(prefs.maxRent || 9999),
      "wflmin": String(prefs.minSize || 0),
      "wflmax": String(prefs.maxSize || 999),
      "zimin": String(prefs.minRooms || 1),
      "zimax": String(prefs.maxRooms || 6),
    });

    return `https://www.immowelt.de/liste/${city}/wohnungen/mieten?${params.toString()}`;
  },
};
