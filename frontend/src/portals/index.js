import { immoscout24 } from "./immoscout24.js";
import { immowelt } from "./immowelt.js";
import { kleinanzeigen } from "./kleinanzeigen.js";
import { wggesucht } from "./wggesucht.js";
import { immonet } from "./immonet.js";

// Lista canónica de portales. Para añadir uno nuevo, crea un archivo
// y agrégalo aquí. El UI lo recoge automáticamente.
export const PORTALS = [
  immoscout24,
  immowelt,
  kleinanzeigen,
  wggesucht,
  immonet,
];

export function getPortalById(id) {
  return PORTALS.find((p) => p.id === id);
}
