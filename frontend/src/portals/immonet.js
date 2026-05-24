// Immonet — adapter (browser side)
//
// Hermana de Immowelt. Algunas ofertas son exclusivas.
// Email alerts: noreply@immonet.de
// Subject típico: "Neue Treffer für deine Suche"

export const immonet = {
  id: "immonet",
  name: "Immonet",
  color: "#005c9b",
  loginUrl: "https://login.immonet.de/login",
  setupHelp:
    "En la página de resultados, pulsa 'Suche speichern' y elige frecuencia de email.",

  buildSavedSearchUrl(prefs) {
    const city = encodeURIComponent(prefs.city || "Alzenau");

    const params = new URLSearchParams({
      "marketingtype": "RENT",
      "objecttype": "1", // apartment
      "pricemax": String(prefs.maxRent || 9999),
      "pricemin": String(prefs.minRent || 0),
      "areamin": String(prefs.minSize || 0),
      "areamax": String(prefs.maxSize || 999),
      "roomsmin": String(prefs.minRooms || 1),
      "roomsmax": String(prefs.maxRooms || 6),
      "radius": String(prefs.radiusKm || 25),
      "locationname": city,
      "sortby": "0",
    });

    return `https://www.immonet.de/immobiliensuche/sel.do?${params.toString()}`;
  },
};
