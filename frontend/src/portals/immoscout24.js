// ImmoScout24 — adapter (browser side)
//
// La URL es la página de búsqueda con filtros aplicados.
// El usuario llega ahí logueado, ajusta lo necesario y crea su "Suchauftrag".
//
// Email alerts: noreply@immobilienscout24.de
// Tema típico: "Neue Treffer für deinen Suchauftrag"

export const immoscout24 = {
  id: "immoscout24",
  name: "ImmoScout24",
  color: "#fb6900",
  loginUrl: "https://www.immobilienscout24.de/anmelden.html",
  setupHelp:
    "Una vez en la página de resultados, pulsa 'Suche speichern' y activa las alertas por email.",

  buildSavedSearchUrl(prefs) {
    // ImmoScout24 estructura URL: /Suche/de/<bundesland>/<city>/wohnung-mieten?<params>
    // Para portabilidad usamos la búsqueda libre con coordenadas/ciudad
    const city = encodeURIComponent(prefs.city || "Alzenau");
    const params = new URLSearchParams({
      enteredFrom: "result_list",
      sorting: "-firstactivation",
      pricetype: "rentpermonth",
      numberofrooms: `${prefs.minRooms || 1}-${prefs.maxRooms || 6}`,
      price: `${prefs.minRent || 0}-${prefs.maxRent || 9999}`,
      livingspace: `${prefs.minSize || 0}-${prefs.maxSize || 999}`,
      geocoordinates: "", // se calcularía con geocoder, lo dejamos vacío
    });

    return `https://www.immobilienscout24.de/Suche/de/wohnung-mieten?${params.toString()}&searchType=region&geocodes=${encodeURIComponent(city)}`;
  },
};
