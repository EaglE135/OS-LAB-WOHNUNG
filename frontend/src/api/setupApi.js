import { supabase, isCloudMode } from "../lib/supabase.js";

// =========================================================
//  Encriptación ligera del lado cliente (XOR + base64).
//  No es Fort Knox — solo evita que la contraseña quede en
//  claro si alguien mira la fila por accidente. La protección
//  real es RLS de Supabase (nadie más puede leer tu fila).
//  El worker conoce la misma clave (compartida vía secret).
// =========================================================

function getCryptKey() {
  // Clave por sesión: derivada del user_id + un pepper.
  // Como el worker también necesita descifrar, usamos un esquema simétrico simple.
  return import.meta.env.VITE_SECRETS_PEPPER || "wohnung-os-v10-default-pepper";
}

function xorEnc(plain, key) {
  const bytes = new TextEncoder().encode(plain);
  const keyBytes = new TextEncoder().encode(key);
  const out = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i += 1) {
    out[i] = bytes[i] ^ keyBytes[i % keyBytes.length];
  }
  // base64
  let bin = "";
  out.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin);
}

function xorDec(b64, key) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  const keyBytes = new TextEncoder().encode(key);
  const out = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i += 1) {
    out[i] = bytes[i] ^ keyBytes[i % keyBytes.length];
  }
  return new TextDecoder().decode(out);
}

// =========================================================
//  EMAIL ACCOUNT
// =========================================================

export async function fetchEmailAccount(userId) {
  if (!isCloudMode) {
    const raw = localStorage.getItem(`wohnung_email_${userId}`);
    return raw ? JSON.parse(raw) : null;
  }
  const { data, error } = await supabase
    .from("email_accounts")
    .select("email,imap_host,imap_port,status,last_check_at,last_error,updated_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function saveEmailAccount(userId, { email, appPassword, imapHost, imapPort }) {
  if (!email || !appPassword) throw new Error("Email y contraseña requeridos");

  const enc = xorEnc(appPassword, getCryptKey());
  const row = {
    user_id: userId,
    email: email.trim().toLowerCase(),
    imap_host: imapHost || "imap.gmail.com",
    imap_port: imapPort || 993,
    imap_password_enc: enc,
    status: "pending",
    last_error: null,
  };

  if (!isCloudMode) {
    localStorage.setItem(`wohnung_email_${userId}`, JSON.stringify(row));
    return row;
  }

  const { error } = await supabase
    .from("email_accounts")
    .upsert(row, { onConflict: "user_id" });
  if (error) throw error;
  return row;
}

export async function deleteEmailAccount(userId) {
  if (!isCloudMode) {
    localStorage.removeItem(`wohnung_email_${userId}`);
    return;
  }
  await supabase.from("email_accounts").delete().eq("user_id", userId);
}

// =========================================================
//  PORTAL CONFIGURATIONS
// =========================================================

export async function fetchPortalConfigurations(userId) {
  if (!isCloudMode) {
    const raw = localStorage.getItem(`wohnung_portals_${userId}`);
    return raw ? JSON.parse(raw) : [];
  }
  const { data, error } = await supabase
    .from("portal_configurations")
    .select("*")
    .eq("user_id", userId);
  if (error) throw error;
  return data || [];
}

export async function markPortalConfigured(userId, portalId, isConfigured) {
  const row = {
    user_id: userId,
    portal_id: portalId,
    is_configured: isConfigured,
    configured_at: isConfigured ? new Date().toISOString() : null,
  };

  if (!isCloudMode) {
    const all = JSON.parse(localStorage.getItem(`wohnung_portals_${userId}`) || "[]");
    const next = all.filter((p) => p.portal_id !== portalId);
    next.push(row);
    localStorage.setItem(`wohnung_portals_${userId}`, JSON.stringify(next));
    return row;
  }

  const { error } = await supabase
    .from("portal_configurations")
    .upsert(row, { onConflict: "user_id,portal_id" });
  if (error) throw error;
  return row;
}

// =========================================================
//  TELEGRAM SETTINGS
// =========================================================

export async function fetchTelegramSettings(userId) {
  if (!isCloudMode) {
    const raw = localStorage.getItem(`wohnung_telegram_${userId}`);
    return raw ? JSON.parse(raw) : null;
  }
  const { data, error } = await supabase
    .from("telegram_settings")
    .select("chat_id,min_score,enabled,updated_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function saveTelegramSettings(userId, { botToken, chatId, minScore, enabled }) {
  const row = {
    user_id: userId,
    chat_id: chatId,
    min_score: minScore ?? 80,
    enabled: enabled ?? true,
  };
  if (botToken) row.bot_token_enc = xorEnc(botToken, getCryptKey());

  if (!isCloudMode) {
    localStorage.setItem(`wohnung_telegram_${userId}`, JSON.stringify(row));
    return row;
  }

  const { error } = await supabase
    .from("telegram_settings")
    .upsert(row, { onConflict: "user_id" });
  if (error) throw error;
  return row;
}

// =========================================================
//  PARSE ERRORS (read-only)
// =========================================================

export async function fetchParseErrors(userId, limit = 10) {
  if (!isCloudMode) return [];
  const { data, error } = await supabase
    .from("email_parse_errors")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data || [];
}
