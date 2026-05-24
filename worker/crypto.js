// Idéntico al esquema del frontend (XOR + base64).
// Misma pepper compartida via env var SECRETS_PEPPER.

const PEPPER = process.env.SECRETS_PEPPER || "wohnung-os-v10-default-pepper";

export function xorDecrypt(b64) {
  if (!b64) return null;
  const buf = Buffer.from(b64, "base64");
  const key = Buffer.from(PEPPER, "utf-8");
  const out = Buffer.alloc(buf.length);
  for (let i = 0; i < buf.length; i += 1) {
    out[i] = buf[i] ^ key[i % key.length];
  }
  return out.toString("utf-8");
}
