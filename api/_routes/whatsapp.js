// WhatsApp Cloud API webhook. Point Meta's webhook at https://<your-domain>/api/whatsapp
import { createHmac, timingSafeEqual } from 'node:crypto';
import { handle } from '../_bot.js';
import * as store from '../_store.js';
import { sendText } from '../_wa.js';

export function GET(req) {
  const p = new URL(req.url).searchParams;
  const ok = p.get('hub.mode') === 'subscribe' && process.env.WHATSAPP_VERIFY_TOKEN && p.get('hub.verify_token') === process.env.WHATSAPP_VERIFY_TOKEN;
  return ok ? new Response(p.get('hub.challenge')) : new Response('Forbidden', { status: 403 });
}

function validSignature(raw, header) {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret) return true; // shortcut: set WHATSAPP_APP_SECRET in production so forged webhooks are rejected
  const expected = Buffer.from('sha256=' + createHmac('sha256', secret).update(raw).digest('hex'));
  const got = Buffer.from(header || '');
  return got.length === expected.length && timingSafeEqual(got, expected);
}

export async function POST(req) {
  const raw = await req.text();
  if (!validSignature(raw, req.headers.get('x-hub-signature-256'))) return new Response('Bad signature', { status: 401 });
  let body;
  try { body = JSON.parse(raw); } catch { return new Response('Bad JSON', { status: 400 }); }

  const messages = body.entry?.flatMap(e => e.changes?.flatMap(c => c.value?.messages || []) || []) || [];
  for (const msg of messages) {
    const from = msg.from;
    const text = msg.text?.body ?? msg.button?.text ?? msg.interactive?.button_reply?.title ?? '';
    const key = 'wa:' + from;
    const { session, replies } = await handle({ from, text }, (await store.get(key)) || {});
    await store.set(key, session);
    for (const r of replies) await sendText(from, r);
  }
  return new Response('OK'); // always 200 so Meta doesn't retry-storm
}
