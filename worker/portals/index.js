import { immoscout24Parser } from "./immoscout24.js";
import { immoweltParser } from "./immowelt.js";
import { kleinanzeigenParser } from "./kleinanzeigen.js";
import { wggesuchtParser } from "./wggesucht.js";
import { immonetParser } from "./immonet.js";

export const PARSERS = [
  immoscout24Parser,
  immoweltParser,
  kleinanzeigenParser,
  wggesuchtParser,
  immonetParser,
];

export function findParser(from, subject) {
  return PARSERS.find((p) => p.matches(from, subject)) || null;
}
