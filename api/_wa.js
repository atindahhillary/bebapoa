// WhatsApp Cloud API sender. Without credentials it only logs, so the app still runs.
export const waReady = () => Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);

export async function sendText(to, body) {
  if (!waReady()) return console.log(`[wa disabled] -> ${to}: ${body.slice(0, 80)}`);
  const r = await fetch(`https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'text', text: { body } }),
  });
  if (!r.ok) console.error('wa send failed', r.status, await r.text());
}
