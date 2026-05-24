export const APP_CONFIG = {
  system: {
    name: "Wohnung Admin OS",
    subtitle: "V9 · multi-device sync",
    version: "9.0.0",
  },

  defaultPreferences: {
    city: "Alzenau",
    radiusKm: 25,
    minRent: 600,
    maxRent: 1200,
    minSize: 35,
    maxSize: 75,
    minRooms: 2,
    maxRooms: 4,
    maxResults: 10,
  },

  pipelineColumns: [
    "NEW",
    "REVIEW",
    "SHORTLIST",
    "CONTACTED",
    "VIEWING",
    "NEGOTIATION",
  ],

  statusOptions: [
    "NEW",
    "REVIEW",
    "SHORTLIST",
    "CONTACTED",
    "VIEWING",
    "NEGOTIATION",
    "REJECTED",
  ],
};
