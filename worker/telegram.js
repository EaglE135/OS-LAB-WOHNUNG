// Envía notificaciones de Telegram cuando hay listings de score alto.

export async function notifyTelegram({ botToken, chatId, listing }) {
  if (!botToken || !chatId) return;
  const text = formatMessage(listing);
  const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: "HTML",
        disable_web_page_preview: false,
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      console.warn(`Telegram send failed (${res.status}):`, body);
    }
  } catch (err) {
    console.warn("Telegram send error:", err.message);
  }
}

function escape(t) {
  return String(t || "").replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c]));
}

function formatMessage(l) {
  const lines = [];
  lines.push(`🏠 <b>[${l.score || "?"}] ${escape(l.title)}</b>`);
  lines.push(`📍 ${escape(l.address || "?")}`);
  const facts = [];
  if (l.warm_rent) facts.push(`€${l.warm_rent}`);
  if (l.size_m2) facts.push(`${l.size_m2}m²`);
  if (l.rooms) facts.push(`${l.rooms} Zi`);
  if (facts.length) lines.push(facts.join(" · "));
  lines.push(`<i>${escape(l.portal)}</i>`);
  if (l.url) lines.push(`<a href="${escape(l.url)}">Ver oferta ↗</a>`);
  return lines.join("\n");
}
