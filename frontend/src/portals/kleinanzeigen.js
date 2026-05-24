// Kleinanzeigen — adapter (browser side)
//
// Email alerts: kleinanzeigen@kleinanzeigen.de (o noreply)
// Subject típico: "Neue Anzeigen zu deiner Suche"

export const kleinanzeigen = {
  id: "kleinanzeigen",
  name: "Kleinanzeigen",
  color: "#1e8a3e",
  loginUrl: "https://www.kleinanzeigen.de/m-einloggen.html",
  setupHelp:
    "En los resultados, pulsa 'Suche speichern' (icono de campana). Activa las alertas por email.",

  buildSavedSearchUrl(prefs) {
    // Kleinanzeigen URLs son tipo: /s-wohnung-mieten/<city>/c203
    // Filtros se añaden con preisemin/preisemax/quadratmetermin/quadratmetermax/anzahlzimmer
    const city = (prefs.city || "Alzenau").toLowerCase().replace(/\s+/g, "-");

    const params = new URLSearchParams({
      "priceType": "FIXED",
      "minPrice": String(prefs.minRent || 0),
      "maxPrice": String(prefs.maxRent || 9999),
      "minSize": String(prefs.minSize || 0),
      "maxSize": String(prefs.maxSize || 999),
      "minRooms": String(prefs.minRooms || 1),
      "maxRooms": String(prefs.maxRooms || 6),
      "distance": String(prefs.radiusKm || 25),
    });

    return `https://www.kleinanzeigen.de/s-wohnung-mieten/${city}/c203?${params.toString()}`;
  },
};
