// =============================================================
// Worker principal — corre desde GitHub Actions cada N minutos.
//
// Por cada usuario con email_accounts configurado:
//  1. Descifra su app password (xor + base64)
//  2. Conecta por IMAP a su Gmail
//  3. Lee emails NO LEÍDOS de los últimos 24h
//  4. Para cada email: busca parser → extrae listings → score → insert
//  5. Marca email como leído
//  6. Telegram para listings de score alto
// =============================================================

import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import { sb } from "./supabase.js";
import { xorDecrypt } from "./crypto.js";
import { findParser, PARSERS } from "./portals/index.js";
import { buildFingerprint, calculateScore, shouldHideListing } from "./engine.js";
import { notifyTelegram } from "./telegram.js";

async function main() {
  console.log(`[${new Date().toISOString()}] Worker starting…`);

  const { data: accounts, error } = await sb
    .from("email_accounts")
    .select("user_id,email,imap_host,imap_port,imap_password_enc");

  if (error) {
    console.error("Error fetching email_accounts:", error.message);
    process.exit(1);
  }

  if (!accounts || !accounts.length) {
    console.log("No email accounts configured. Done.");
    return;
  }

  console.log(`Processing ${accounts.length} account(s)`);

  for (const acc of accounts) {
    try {
      await processAccount(acc);
      await sb.from("email_accounts").update({
        status: "connected",
        last_check_at: new Date().toISOString(),
        last_error: null,
      }).eq("user_id", acc.user_id);
    } catch (err) {
      console.error(`[${acc.email}] FAILED:`, err.message);
      await sb.from("email_accounts").update({
        status: "error",
        last_check_at: new Date().toISOString(),
        last_error: err.message?.slice(0, 500) || "unknown error",
      }).eq("user_id", acc.user_id);
    }
  }

  console.log(`[${new Date().toISOString()}] Worker done`);
}

async function processAccount(acc) {
  const password = xorDecrypt(acc.imap_password_enc);
  if (!password) throw new Error("password decrypt failed");

  const client = new ImapFlow({
    host: acc.imap_host || "imap.gmail.com",
    port: acc.imap_port || 993,
    secure: true,
    auth: { user: acc.email, pass: password },
    logger: false,
  });

  await client.connect();
  console.log(`[${acc.email}] connected`);

  const lock = await client.getMailboxLock("INBOX");
  try {
    // Emails no leídos de los últimos 2 días
    const since = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
    const uids = await client.search({ seen: false, since });

    if (!uids || !uids.length) {
      console.log(`[${acc.email}] no unread emails`);
      return;
    }

    console.log(`[${acc.email}] ${uids.length} unread emails`);

    // Cargar preferencias del usuario para scoring
    const { data: prefs } = await sb
      .from("user_preferences")
      .select("*")
      .eq("user_id", acc.user_id)
      .maybeSingle();

    // Cargar telegram settings
    const { data: tg } = await sb
      .from("telegram_settings")
      .select("bot_token_enc,chat_id,min_score,enabled")
      .eq("user_id", acc.user_id)
      .maybeSingle();

    const tgEnabled = tg && tg.enabled && tg.bot_token_enc && tg.chat_id;
    const tgBotToken = tgEnabled ? xorDecrypt(tg.bot_token_enc) : null;
    const tgMinScore = tg?.min_score ?? 80;

    const processedUids = [];

    for (const uid of uids) {
      try {
        const msg = await client.fetchOne(uid, { source: true, envelope: true });
        if (!msg?.source) continue;

        const parsed = await simpleParser(msg.source);
        const from = parsed.from?.text || "";
        const subject = parsed.subject || "";

        const parser = findParser(from, subject);
        if (!parser) {
          // Email no es de un portal conocido — marcar como leído y seguir
          processedUids.push(uid);
          continue;
        }

        const html = parsed.html || "";
        const text = parsed.text || "";

        let extracted = [];
        try {
          extracted = parser.parse({ html, text }) || [];
        } catch (err) {
          await sb.from("email_parse_errors").insert({
            user_id: acc.user_id,
            portal_id: parser.id,
            email_subject: subject.slice(0, 500),
            email_from: from.slice(0, 200),
            raw_body: (text || html).slice(0, 5000),
            error_message: err.message.slice(0, 500),
          });
          processedUids.push(uid);
          continue;
        }

        console.log(`[${acc.email}] ${parser.id} → ${extracted.length} listing(s) from "${subject.slice(0, 50)}"`);

        for (const l of extracted) {
          const enriched = enrichListing(l, prefs || {});
          if (shouldHideListing(enriched, prefs || {})) continue;

          // Dedupe por fingerprint
          const { data: existing } = await sb
            .from("listings")
            .select("id")
            .eq("user_id", acc.user_id)
            .eq("fingerprint", enriched.fingerprint)
            .maybeSingle();

          if (existing) continue;

          const { error: insErr } = await sb.from("listings").insert({
            user_id: acc.user_id,
            ...enriched,
            source_email_id: String(uid),
          });

          if (insErr) {
            console.warn(`[${acc.email}] insert failed:`, insErr.message);
            continue;
          }

          // Telegram para listings de score alto
          if (tgEnabled && tgBotToken && enriched.score >= tgMinScore) {
            await notifyTelegram({
              botToken: tgBotToken,
              chatId: tg.chat_id,
              listing: enriched,
            });
          }
        }

        // Actualizar portal_configurations.last_listing_at
        if (extracted.length > 0) {
          await sb.from("portal_configurations").upsert({
            user_id: acc.user_id,
            portal_id: parser.id,
            last_listing_at: new Date().toISOString(),
            is_configured: true,
            configured_at: new Date().toISOString(),
          }, { onConflict: "user_id,portal_id" });
        }

        processedUids.push(uid);
      } catch (err) {
        console.warn(`[${acc.email}] uid ${uid}: ${err.message}`);
      }
    }

    // Marcar todos los procesados como leídos
    if (processedUids.length) {
      try {
        await client.messageFlagsAdd(processedUids, ["\\Seen"]);
        console.log(`[${acc.email}] marked ${processedUids.length} as read`);
      } catch (err) {
        console.warn(`[${acc.email}] flag fail: ${err.message}`);
      }
    }
  } finally {
    lock.release();
    await client.logout();
  }
}

function enrichListing(l, prefs) {
  const out = {
    external_id: l.external_id,
    portal: l.portal || "unknown",
    portal_id: l.portal_id,
    url: l.url,
    title: l.title || "Oferta sin título",
    address: l.address,
    city: l.city,
    warm_rent: l.warm_rent,
    cold_rent: l.cold_rent,
    size_m2: l.size_m2,
    rooms: l.rooms,
    distance_km: l.distance_km,
    listing_age_days: 0,
    repost_count: 0,
    action_status: "NEW",
    notes: "",
    priority: 0,
    hidden: false,
  };
  const { score, reasons } = calculateScore(out, prefs);
  out.score = score;
  out.fingerprint = buildFingerprint(out);
  return out;
}

main().catch((err) => {
  console.error("FATAL:", err);
  process.exit(1);
});
